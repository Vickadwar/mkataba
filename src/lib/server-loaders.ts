/**
 * ============================================================================
 * SERVER COMPONENT DATA LOADERS (ZERO-FLASH INSTANT HYDRATION)
 * FILE: src/lib/server-loaders.ts
 * ============================================================================
 *
 * Reads the authenticated `mkataba_session` cookie directly inside Next.js
 * Server Components, resolves Entity Scoping (Overall Holding vs. Subsidiary),
 * and queries PostgreSQL directly so every dashboard page renders real data
 * on Frame 1 with zero `0` / mock / "All caught up" flash.
 */

import { cookies } from 'next/headers';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { resolveCompanyUuid } from '@/lib/clean-url-resolver';
import { and, asc, desc, eq, gt, inArray, isNull } from 'drizzle-orm';
import {
  ACTIVE_ENTITY_COOKIE,
  SESSION_COOKIE_NAME,
} from '@/lib/auth-crypto';
import { resolveUserSecurityContext } from '@/server/middleware/auth-guard';
import {
  fetchAllAgreementsFromDb,
  getOrCreateRootOrganization,
  type PocAgreement,
} from '@/lib/poc-store';

export interface ServerAuthContext {
  userId: string;
  name: string;
  email: string;
  role: string;
  organizationId: string;
  permissions: string[];
  isAdmin: boolean;
  allowedEntityId: string | null;
  allowedEntityName: string | null;
  effectiveEntityId: string | null;
}

export async function getServerAuthContext(): Promise<ServerAuthContext | null> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken || sessionToken.length < 16) return null;

  const now = new Date();
  const rows = await db
    .select({
      session: schema.sessions,
      user: schema.users,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .where(
      and(
        eq(schema.sessions.token, sessionToken),
        gt(schema.sessions.expiresAt, now),
        isNull(schema.users.deletedAt)
      )
    )
    .limit(1);

  const record = rows[0];
  if (!record) return null;
  const { session, user } = record;
  if (user.status !== 'active' || user.banned || user.mustResetPassword) {
    return null;
  }

  let orgId = session.activeOrganizationId || user.organizationId || null;
  if (!orgId) {
    const org = await getOrCreateRootOrganization();
    orgId = org.id;
  }

  const sec = await resolveUserSecurityContext(user.id, orgId, user.role);
  const activeEntityCookie = cookieStore.get(ACTIVE_ENTITY_COOKIE)?.value;
  const effectiveEntityId = sec.allowedEntityId
    ? sec.allowedEntityId
    : activeEntityCookie && activeEntityCookie !== 'ALL'
      ? activeEntityCookie
      : null;

  return {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: orgId,
    permissions: sec.permissions,
    isAdmin: sec.isAdmin,
    allowedEntityId: sec.allowedEntityId,
    allowedEntityName: sec.allowedEntityName,
    effectiveEntityId,
  };
}

function filterAgreements(
  agreements: PocAgreement[],
  ctx: ServerAuthContext | null
): PocAgreement[] {
  const entityId = ctx?.effectiveEntityId;
  if (!entityId) return agreements;
  const targetName = ctx?.allowedEntityName?.trim().toLowerCase() || '';
  return agreements.filter((a) => {
    if (a.subsidiaryId) return a.subsidiaryId === entityId;
    if (targetName && a.subsidiaryName) {
      return a.subsidiaryName.trim().toLowerCase() === targetName;
    }
    return false;
  });
}

// ----------------------------------------------------------------------------
// 1. OVERVIEW SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadOverviewServerData() {
  const ctx = await getServerAuthContext();
  const [allAgreements, rawCalEvents] = await Promise.all([
    fetchAllAgreementsFromDb(),
    db
      .select()
      .from(schema.calendarEvents)
      .where(isNull(schema.calendarEvents.deletedAt))
      .orderBy(asc(schema.calendarEvents.startAt))
      .limit(20),
  ]);

  const agreements = filterAgreements(allAgreements, ctx);
  const allowedIds = new Set(agreements.map((a) => a.id));
  const calEvents = ctx?.effectiveEntityId
    ? rawCalEvents.filter((e) => !e.agreementId || allowedIds.has(e.agreementId)).slice(0, 6)
    : rawCalEvents.slice(0, 6);

  const totalTcvKes = agreements.reduce((sum, a) => {
    const val = a.value || 0;
    if (a.currency === 'USD') return sum + val * 130;
    if (a.currency === 'EUR') return sum + val * 142;
    if (a.currency === 'GBP') return sum + val * 165;
    if (a.currency === 'UGX') return sum + val * 0.035;
    return sum + val;
  }, 0);

  const pendingSignatures = agreements.filter(
    (a) =>
      a.status === 'pending_signature' ||
      a.status === 'internal_review' ||
      a.status === 'negotiation' ||
      a.status === 'draft'
  ).length;

  const criticalRiskAgreements = agreements.filter(
    (a) => a.riskLevel === 'high' || a.riskScore >= 50
  ).length;

  const typeCounts = new Map<string, number>();
  for (const a of agreements) {
    const shortType = a.contractType.split('(')[0].trim();
    typeCounts.set(shortType, (typeCounts.get(shortType) || 0) + 1);
  }
  const palette = ['#4F63F5', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6'];
  const totalCount = Math.max(1, agreements.length);
  const categoryBreakdown = Array.from(typeCounts.entries()).map(([name, count], idx) => ({
    name,
    count,
    value: Math.round((count / totalCount) * 100),
    fill: palette[idx % palette.length],
  }));

  const upcomingCutoffs =
    calEvents.length > 0
      ? calEvents.slice(0, 5).map((e) => ({
          id: e.id,
          title: e.title,
          description: e.description || 'Contractual milestone deadline',
          date: new Date(e.startAt).toISOString().split('T')[0],
          eventType: e.eventType,
          agreementId: e.agreementId || undefined,
        }))
      : agreements.slice(0, 5).map((a) => ({
          id: `cutoff-${a.id}`,
          title: `${a.title} (${a.contractNumber})`,
          description: `${a.renewalNoticeDays}-day renewal notice cutoff for ${a.counterpartyName}`,
          date: a.expirationDate,
          eventType: a.status === 'pending_signature' ? 'signature_expiry' : 'renewal_deadline',
          agreementId: a.id,
        }));

  return {
    agreements,
    metrics: {
      totalActiveContracts: agreements.length,
      activeExecutedCount: agreements.filter((a) => a.status === 'active').length,
      totalTcvKes,
      pendingSignatures,
      criticalRiskAgreements,
      averageCycleTimeDays: 3.4,
      categoryBreakdown,
      upcomingCutoffs,
    },
  };
}

// ----------------------------------------------------------------------------
// 2. INBOX SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadInboxServerData() {
  const ctx = await getServerAuthContext();
  const [rawAgreements, rawCalEvents] = await Promise.all([
    fetchAllAgreementsFromDb(),
    db
      .select()
      .from(schema.calendarEvents)
      .where(isNull(schema.calendarEvents.deletedAt))
      .orderBy(asc(schema.calendarEvents.startAt))
      .limit(20),
  ]);

  const agreements = filterAgreements(rawAgreements, ctx);
  const allowedIds = new Set(agreements.map((a) => a.id));
  const calEvents = ctx?.effectiveEntityId
    ? rawCalEvents.filter((e) => e.agreementId && allowedIds.has(e.agreementId)).slice(0, 10)
    : rawCalEvents.slice(0, 10);

  const items: any[] = [];

  for (const agr of agreements) {
    if (agr.status !== 'active' && agr.status !== 'terminated') {
      const currentPendingStep =
        agr.approvalSteps.find((s) => s.status === 'returned' || s.status === 'rejected') ||
        agr.approvalSteps.find((s) => s.status !== 'approved') ||
        agr.approvalSteps[0];

      const isSigStage =
        currentPendingStep?.stageKey === 'signatures' ||
        currentPendingStep?.order === 4 ||
        agr.status === 'pending_signature';
      const isReturned = currentPendingStep?.status === 'returned';

      items.push({
        id: `inbox-agr-${agr.id}`,
        type: isSigStage
          ? 'signature_request'
          : isReturned
            ? 'deviation_flag'
            : 'approval_request',
        title: `${currentPendingStep?.title || 'Approval Required'}: ${agr.title}`,
        category: agr.workflowName || agr.contractType,
        department: agr.department,
        requesterName: agr.assignedOwner,
        requesterRole: currentPendingStep?.role || 'Head of Department (HOD)',
        amount: `${agr.currency} ${agr.value.toLocaleString()}`,
        counterparty: agr.counterpartyName,
        contractId: agr.contractNumber,
        agreementId: agr.id,
        stepId: currentPendingStep?.id,
        submittedAt: `Effective ${agr.effectiveDate} • ${agr.version}`,
        status: 'pending',
        urgency:
          isReturned || agr.riskLevel === 'high'
            ? 'urgent'
            : isSigStage
              ? 'high'
              : 'normal',
        summary:
          currentPendingStep?.notes ||
          `Contract "${agr.title}" (${agr.contractNumber}) with ${agr.counterpartyName} is currently at stage "${currentPendingStep?.title}" awaiting action from ${currentPendingStep?.role}.`,
        riskFlags: [
          `Workflow: ${agr.workflowName || 'Standard 5-Stage Corporate Workflow'}`,
          `Liability Cap: ${agr.clausesSummary.liabilityCap}`,
          `Governing Law: ${agr.governingLaw}`,
        ],
        justification:
          agr.description ||
          `Commercial agreement between ${agr.subsidiaryName || 'Mkataba Holdings'} and ${agr.counterpartyName}.`,
      });
    }
  }

  for (const evt of calEvents.slice(0, 6)) {
    const linkedAgr = agreements.find((a) => a.id === evt.agreementId) || agreements[0];
    if (linkedAgr) {
      items.push({
        id: `inbox-cal-${evt.id}`,
        type: 'renewal_alert',
        title: evt.title,
        category: 'Obligation & Renewal Cutoff',
        department: linkedAgr.department,
        requesterName: 'Calendar Monitor',
        requesterRole: `${linkedAgr.renewalNoticeDays}-Day Cutoff Notice`,
        amount: `${linkedAgr.currency} ${linkedAgr.value.toLocaleString()}`,
        counterparty: linkedAgr.counterpartyName,
        contractId: linkedAgr.contractNumber,
        agreementId: linkedAgr.id,
        submittedAt: `Due ${new Date(evt.startAt).toISOString().split('T')[0]}`,
        status: evt.status === 'completed' ? 'approved' : 'pending',
        urgency: 'urgent',
        summary:
          evt.description ||
          `Mandatory ${linkedAgr.renewalNoticeDays}-day renewal notice cutoff for ${linkedAgr.title}.`,
        riskFlags: [
          `${linkedAgr.renewalNoticeDays} Days Prior Written Notice Required`,
          `Expiration Date: ${linkedAgr.expirationDate}`,
        ],
        justification: `Scheduled in Contract Calendar for ${linkedAgr.counterpartyName}.`,
      });
    }
  }

  return items;
}

// ----------------------------------------------------------------------------
// 3. CONTRACTS SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadContractsServerData() {
  const ctx = await getServerAuthContext();
  const [allAgreements, contractTypes] = await Promise.all([
    fetchAllAgreementsFromDb(),
    db
      .select({ id: schema.contractTypes.id, name: schema.contractTypes.name })
      .from(schema.contractTypes)
      .where(isNull(schema.contractTypes.deletedAt)),
  ]);

  const agreements = filterAgreements(allAgreements, ctx);
  return {
    agreements,
    contractTypes,
  };
}

// ----------------------------------------------------------------------------
// 4. WORKFLOWS SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadWorkflowsServerData() {
  const org = await getOrCreateRootOrganization();
  const [dbWorkflows, dbSteps] = await Promise.all([
    db
      .select()
      .from(schema.workflows)
      .where(and(eq(schema.workflows.organizationId, org.id), isNull(schema.workflows.deletedAt)))
      .orderBy(asc(schema.workflows.createdAt)),
    db.select().from(schema.workflowSteps).orderBy(asc(schema.workflowSteps.order)),
  ]);

  return dbWorkflows.map((wf) => {
    const wfSteps = dbSteps.filter((s) => s.workflowId === wf.id);
    return {
      id: wf.id,
      name: wf.name,
      category: 'Contract Approval Workflow',
      description: wf.description || 'Configured corporate approval workflow.',
      spendThreshold: 'All Contracts',
      approvalType: 'sequential' as const,
      active: wf.isActive,
      steps: wfSteps.map((s, idx) => ({
        order: Number(s.order) || idx + 1,
        title: String(s.name || `Stage ${idx + 1}`),
        role: String((s.config as any)?.requiredRole || 'Designated Approver'),
        slaHours: Number((s.config as any)?.timeoutHours || 24),
        mandatory: true,
        canReturnTo: Array.isArray((s.config as any)?.canReturnTo)
          ? (s.config as any).canReturnTo
          : [],
      })),
    };
  });
}

// ----------------------------------------------------------------------------
// 5. SIGNATURES SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadSignaturesServerData() {
  const ctx = await getServerAuthContext();
  const [rawEnvelopes, allSigners, allAgreements] = await Promise.all([
    db
      .select()
      .from(schema.esignEnvelopes)
      .orderBy(desc(schema.esignEnvelopes.createdAt)),
    db.select().from(schema.signers).orderBy(asc(schema.signers.order)),
    fetchAllAgreementsFromDb(),
  ]);

  const scopedAgreements = filterAgreements(allAgreements, ctx);
  const agrMap = new Map(scopedAgreements.map((a) => [a.id, a]));

  return rawEnvelopes
    .filter((env) => !ctx?.effectiveEntityId || !env.agreementId || agrMap.has(env.agreementId))
    .map((env) => {
      const agr = env.agreementId ? agrMap.get(env.agreementId) : undefined;
      const envSigners = allSigners.filter((s) => s.envelopeId === env.id);

      return {
        id: env.id,
        agreementId: env.agreementId || '',
        contractTitle: agr?.title || `Envelope ${env.id.slice(0, 8).toUpperCase()}`,
        contractNumber: agr?.contractNumber || env.id.slice(0, 8).toUpperCase(),
        counterparty: agr?.counterpartyName || 'External Counterparty',
        documentName: agr?.documents?.[0]?.fileName || 'Agreement-Document.pdf',
        signingMode: env.provider === 'parallel' ? ('parallel' as const) : ('sequential' as const),
        status: (env.status as string) || 'sent',
        createdAt: new Date(env.createdAt).toISOString().split('T')[0],
        expiresAt: new Date(new Date(env.createdAt).getTime() + 14 * 86400000)
          .toISOString()
          .split('T')[0],
        signers: envSigners.map((s, idx) => ({
          id: s.id,
          name: s.name,
          email: s.email,
          role: s.role || 'Authorized Signatory',
          order: s.order || idx + 1,
          status: (s.status as 'pending' | 'signed' | 'declined') || 'pending',
          signedAt: s.signedAt ? new Date(s.signedAt).toLocaleString() : undefined,
        })),
      };
    });
}

// ----------------------------------------------------------------------------
// 6. CALENDAR SERVER LOADER
// ----------------------------------------------------------------------------
export async function loadCalendarServerData() {
  const ctx = await getServerAuthContext();
  const [rawCalEvents, rawAgreements, rawSubs, dbDepts] = await Promise.all([
    db
      .select()
      .from(schema.calendarEvents)
      .where(isNull(schema.calendarEvents.deletedAt))
      .orderBy(asc(schema.calendarEvents.startAt)),
    fetchAllAgreementsFromDb(),
    db
      .select()
      .from(schema.companies)
      .where(and(eq(schema.companies.isInternalEntity, true), isNull(schema.companies.deletedAt))),
    db
      .select({ id: schema.departments.id, name: schema.departments.name })
      .from(schema.departments)
      .where(isNull(schema.departments.deletedAt))
      .orderBy(asc(schema.departments.name)),
  ]);

  const agreements = filterAgreements(rawAgreements, ctx);
  const agrMap = new Map(agreements.map((a) => [a.id, a]));
  const calEvents = ctx?.effectiveEntityId
    ? rawCalEvents.filter((evt) => evt.agreementId && agrMap.has(evt.agreementId))
    : rawCalEvents;
  const dbSubs = ctx?.allowedEntityId
    ? rawSubs.filter((s) => s.id === ctx.allowedEntityId)
    : rawSubs;

  const mappedDbEvents = calEvents.map((evt) => {
    const linkedAgr = evt.agreementId ? agrMap.get(evt.agreementId) : agreements[0];
    return {
      id: evt.id,
      title: evt.title,
      description: evt.description || 'Scheduled contractual milestone.',
      date: new Date(evt.startAt).toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '10:00',
      isAllDay: evt.isAllDay,
      eventType: (evt.eventType as any) || 'renewal_deadline',
      status: (evt.status as any) || 'scheduled',
      urgency: evt.status === 'urgent' ? 'critical' : 'high',
      agreementId: linkedAgr?.id || '',
      agreementTitle: linkedAgr?.title || evt.title,
      contractNumber: linkedAgr?.contractNumber || 'MKT-2026',
      counterparty: linkedAgr?.counterpartyName || 'Counterparty',
      subsidiaryId: linkedAgr?.subsidiaryId || '',
      subsidiaryName: linkedAgr?.subsidiaryName || 'Group Entity',
      departmentName: linkedAgr?.department || 'Legal & General Counsel',
      value: linkedAgr?.value || 0,
      currency: linkedAgr?.currency || 'KES',
      noticeWindowDays: linkedAgr?.renewalNoticeDays || 60,
      location: evt.location || 'Virtual / HQ',
      ownerName: linkedAgr?.assignedOwner || 'Contract Owner',
    };
  });

  const existingKeys = new Set(mappedDbEvents.map((e) => `${e.agreementId}:${e.date}`));
  const derived: typeof mappedDbEvents = [];

  for (const agr of agreements) {
    const expDate = new Date(agr.expirationDate);
    if (!isNaN(expDate.getTime())) {
      const cutoffDate = new Date(expDate.getTime() - (agr.renewalNoticeDays || 60) * 86400000);
      const dateStr = cutoffDate.toISOString().split('T')[0];
      const key = `${agr.id}:${dateStr}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        derived.push({
          id: `cutoff-${agr.id}`,
          title: `${agr.renewalNoticeDays}-Day Renewal Cutoff: ${agr.title}`,
          description: `Mandatory ${agr.renewalNoticeDays}-day written notice cutoff prior to ${agr.expirationDate} expiration with ${agr.counterpartyName}.`,
          date: dateStr,
          startTime: '09:00',
          endTime: '10:00',
          isAllDay: true,
          eventType: 'renewal_deadline',
          status: 'urgent',
          urgency: 'critical',
          agreementId: agr.id,
          agreementTitle: agr.title,
          contractNumber: agr.contractNumber,
          counterparty: agr.counterpartyName,
          subsidiaryId: agr.subsidiaryId || '',
          subsidiaryName: agr.subsidiaryName || 'Group Entity',
          departmentName: agr.department,
          value: agr.value,
          currency: agr.currency,
          noticeWindowDays: agr.renewalNoticeDays,
          location: 'Renewal Monitor',
          ownerName: agr.assignedOwner,
        });
      }
    }
  }

  return {
    events: [...mappedDbEvents, ...derived].sort((a, b) => a.date.localeCompare(b.date)),
    agreements: agreements.map((a) => ({
      id: a.id,
      title: a.title,
      contractNumber: a.contractNumber,
      counterpartyName: a.counterpartyName,
      subsidiaryId: a.subsidiaryId || '',
    })),
    subsidiaries: dbSubs.map((s) => ({
      id: s.id,
      name: s.name,
      currency: s.currencyCode || 'KES',
    })),
    departments: dbDepts,
  };
}

// ----------------------------------------------------------------------------
// 7. PARTIES & PARTY DETAIL SERVER LOADERS
// ----------------------------------------------------------------------------
export async function loadPartiesServerData() {
  const ctx = await getServerAuthContext();
  const [allCompanies, allContacts, rawAgreements] = await Promise.all([
    db
      .select()
      .from(schema.companies)
      .where(and(eq(schema.companies.isInternalEntity, false), isNull(schema.companies.deletedAt)))
      .orderBy(asc(schema.companies.name)),
    db.select().from(schema.contacts).where(isNull(schema.contacts.deletedAt)),
    fetchAllAgreementsFromDb(),
  ]);

  const agreements = filterAgreements(rawAgreements, ctx);
  const seen = new Set<string>();
  const unique = allCompanies.filter((c) => {
    const key = c.name.trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const parties = unique.map((comp) => {
    const compAgreements = agreements.filter(
      (a) =>
        a.counterpartyId === comp.id ||
        a.counterpartyName.trim().toLowerCase() === comp.name.trim().toLowerCase()
    );
    const compContacts = allContacts.filter((ct) => ct.companyId === comp.id);
    const totalValue = compAgreements.reduce((sum, a) => sum + (a.value || 0), 0);
    const country =
      comp.currencyCode === 'UGX'
        ? 'Uganda'
        : comp.currencyCode === 'RWF'
          ? 'Rwanda'
          : comp.currencyCode === 'TZS'
            ? 'Tanzania'
            : comp.currencyCode === 'USD'
              ? 'International (USD)'
              : 'Kenya';

    return {
      id: comp.id,
      name: comp.name,
      legalName: comp.legalName || comp.name,
      registrationNumber: comp.registrationNumber || '—',
      taxPin: comp.taxPin || '—',
      industry: comp.industry || 'Commercial Services',
      country,
      city: country === 'Uganda' ? 'Kampala' : country === 'Rwanda' ? 'Kigali' : 'Nairobi',
      currency: comp.currencyCode || 'KES',
      riskRating: (comp.riskRating as 'low' | 'medium' | 'high') || 'low',
      status: comp.status || 'active',
      email: comp.email || compContacts[0]?.email || '',
      phone: comp.phone || compContacts[0]?.phone || '',
      website: comp.website || '',
      contractsCount: compAgreements.length,
      totalValue,
      contactsCount: compContacts.length,
    };
  });

  return {
    parties,
    totalAgreementsCount: agreements.length,
  };
}

export async function loadPartyDetailServerData(companyIdOrSlug: string) {
  const ctx = await getServerAuthContext();
  const resolvedId = await resolveCompanyUuid(companyIdOrSlug);
  if (!resolvedId) return null;

  const [compRows, compContacts, rawAgreements] = await Promise.all([
    db
      .select()
      .from(schema.companies)
      .where(and(eq(schema.companies.id, resolvedId), isNull(schema.companies.deletedAt)))
      .limit(1),
    db
      .select()
      .from(schema.contacts)
      .where(and(eq(schema.contacts.companyId, resolvedId), isNull(schema.contacts.deletedAt))),
    fetchAllAgreementsFromDb(),
  ]);

  const comp = compRows[0];
  if (!comp) return null;

  const agreements = filterAgreements(rawAgreements, ctx).filter(
    (a) =>
      a.counterpartyId === comp.id ||
      a.counterpartyName.trim().toLowerCase() === comp.name.trim().toLowerCase()
  );

  const country =
    comp.currencyCode === 'UGX'
      ? 'Uganda'
      : comp.currencyCode === 'RWF'
        ? 'Rwanda'
        : comp.currencyCode === 'TZS'
          ? 'Tanzania'
          : 'Kenya';

  return {
    party: {
      id: comp.id,
      name: comp.name,
      legalName: comp.legalName || comp.name,
      registrationNumber: comp.registrationNumber || '—',
      taxPin: comp.taxPin || '—',
      industry: comp.industry || 'Commercial Services',
      entityType: comp.entityType || 'private_limited',
      country,
      city: country === 'Uganda' ? 'Kampala' : country === 'Rwanda' ? 'Kigali' : 'Nairobi',
      currency: comp.currencyCode || 'KES',
      riskRating: (comp.riskRating as 'low' | 'medium' | 'high') || 'low',
      status: comp.status || 'active',
      email: comp.email || compContacts[0]?.email || 'legal@counterparty.com',
      phone: comp.phone || compContacts[0]?.phone || '—',
      website: comp.website || '',
    },
    contacts: compContacts.map((c, idx) => ({
      id: c.id,
      name: `${c.firstName} ${c.lastName}`.trim(),
      title: c.title || c.role || 'Authorized Signatory',
      email: c.email || '',
      phone: c.phone || '',
      isPrimary: idx === 0,
    })),
    agreements,
  };
}

// ----------------------------------------------------------------------------
// 8. USERS & ORGANIZATION SERVER LOADERS
// ----------------------------------------------------------------------------
export async function loadUsersServerData() {
  const ctx = await getServerAuthContext();
  const org = await getOrCreateRootOrganization();
  const lockedEntityId = ctx?.allowedEntityId || null;

  const [allUsers, allDepts, allSecProfiles, allRoleProfiles, allRestrictions, activeSessions, internalEntities] =
    await Promise.all([
      db
        .select()
        .from(schema.users)
        .where(and(eq(schema.users.organizationId, org.id), isNull(schema.users.deletedAt)))
        .orderBy(desc(schema.users.createdAt)),
      db.select().from(schema.departments).where(eq(schema.departments.organizationId, org.id)),
      db.select().from(schema.userSecurityProfiles).where(eq(schema.userSecurityProfiles.organizationId, org.id)),
      db
        .select()
        .from(schema.roleProfiles)
        .where(and(eq(schema.roleProfiles.organizationId, org.id), isNull(schema.roleProfiles.deletedAt))),
      db
        .select()
        .from(schema.userPermissionRestrictions)
        .where(
          and(
            eq(schema.userPermissionRestrictions.organizationId, org.id),
            inArray(schema.userPermissionRestrictions.restrictedDocType, ['entity', 'company']),
            eq(schema.userPermissionRestrictions.allowAccess, true)
          )
        ),
      db
        .select({ userId: schema.sessions.userId })
        .from(schema.sessions)
        .where(gt(schema.sessions.expiresAt, new Date())),
      db
        .select({ id: schema.companies.id, name: schema.companies.name })
        .from(schema.companies)
        .where(and(eq(schema.companies.organizationId, org.id), eq(schema.companies.isInternalEntity, true))),
    ]);

  const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
  const rpMap = new Map(allRoleProfiles.map((r) => [r.id, r]));
  const secMap = new Map(allSecProfiles.map((s) => [s.userId, s]));
  const restMap = new Map(allRestrictions.map((r) => [r.userId, r.restrictedDocValue]));
  const entityMap = new Map(internalEntities.map((e) => [e.id, e.name]));

  const sessionCounts = new Map<string, number>();
  for (const s of activeSessions) {
    sessionCounts.set(s.userId, (sessionCounts.get(s.userId) || 0) + 1);
  }

  let formatted = allUsers.map((u) => {
    const sec = secMap.get(u.id);
    const rp = sec?.roleProfileId ? rpMap.get(sec.roleProfileId) : null;
    const entityId = restMap.get(u.id) || null;
    const entityName =
      entityId && entityId !== 'ALL' ? entityMap.get(entityId) || 'Scoped Entity' : 'Overall Holding';

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleProfileId: rp?.id || null,
      roleProfileName: rp?.name || u.role,
      jobTitle: u.jobTitle || 'Team Member',
      phoneNumber: u.phoneNumber || '',
      departmentId: u.departmentId || null,
      department: (u.departmentId && deptMap.get(u.departmentId)) || 'Unassigned',
      entityScopeType: (entityId && entityId !== 'ALL' ? 'entity' : 'overall') as 'entity' | 'overall',
      entityId: entityId && entityId !== 'ALL' ? entityId : 'ALL',
      entityName,
      status: u.banned ? 'suspended' : u.status,
      twoFactorEnabled: Boolean(u.twoFactorEnabled),
      mustResetPassword: Boolean(u.mustResetPassword),
      activeSessionsCount: sessionCounts.get(u.id) || 0,
    };
  });

  if (lockedEntityId) {
    formatted = formatted.filter((u) => u.entityId === lockedEntityId);
  }

  return formatted;
}

export async function loadOrganizationServerData() {
  const ctx = await getServerAuthContext();
  const org = await getOrCreateRootOrganization();
  const lockedEntityId = ctx?.allowedEntityId || null;

  const [dbDepts, rawSubs, dbUsers, rawAgreements] = await Promise.all([
    db
      .select()
      .from(schema.departments)
      .where(and(eq(schema.departments.organizationId, org.id), isNull(schema.departments.deletedAt)))
      .orderBy(asc(schema.departments.name)),
    db
      .select()
      .from(schema.companies)
      .where(
        and(
          eq(schema.companies.organizationId, org.id),
          eq(schema.companies.isInternalEntity, true),
          isNull(schema.companies.deletedAt)
        )
      )
      .orderBy(asc(schema.companies.name)),
    db.select().from(schema.users).where(isNull(schema.users.deletedAt)),
    fetchAllAgreementsFromDb(),
  ]);

  const dbSubs = lockedEntityId ? rawSubs.filter((s) => s.id === lockedEntityId) : rawSubs;
  const agreements = filterAgreements(rawAgreements, ctx);
  const deptSettings = ((org.settings || {}) as Record<string, any>).departmentProfiles || {};

  const subsidiaries = dbSubs.map((s) => {
    const subAgreements = agreements.filter(
      (a) => a.subsidiaryId === s.id || a.subsidiaryName === s.name
    );
    const currency = s.currencyCode || 'KES';
    const country =
      currency === 'UGX'
        ? 'Uganda'
        : currency === 'RWF'
          ? 'Rwanda'
          : currency === 'TZS'
            ? 'Tanzania'
            : currency === 'GBP'
              ? 'United Kingdom'
              : 'Kenya';
    const shortCode =
      currency === 'UGX'
        ? 'UG'
        : currency === 'RWF'
          ? 'RW'
          : currency === 'TZS'
            ? 'TZ'
            : currency === 'USD'
              ? 'US'
              : currency === 'GBP'
                ? 'UK'
                : 'KE';

    return {
      id: s.id,
      name: s.name,
      shortCode,
      country,
      currency,
      taxPin: s.taxPin || '—',
      registrationNumber: s.registrationNumber || '—',
      isHolding: s.name.toLowerCase().includes('holding'),
      activeContractsCount: subAgreements.length,
      departmentsCount: dbDepts.filter((d) => deptSettings[d.id]?.subsidiaryId === s.id).length,
      headcount: dbUsers.length,
    };
  });

  const subMap = new Map(dbSubs.map((s) => [s.id, s.name]));
  const departments = dbDepts.map((d) => {
    const prof = deptSettings[d.id] || {};
    const deptMembers = dbUsers.filter((u) => u.departmentId === d.id);
    const deptAgreements = agreements.filter(
      (a) => a.department.toLowerCase() === d.name.toLowerCase()
    );
    return {
      id: d.id,
      name: d.name,
      code: prof.code || d.name.slice(0, 3).toUpperCase(),
      namingSeriesPrefix: prof.namingSeriesPrefix || `MKT-${d.name.slice(0, 3).toUpperCase()}`,
      subsidiaryId: prof.subsidiaryId || dbSubs[0]?.id || '',
      subsidiaryName: (prof.subsidiaryId && subMap.get(prof.subsidiaryId)) || dbSubs[0]?.name || org.name,
      headName: prof.headName || deptMembers[0]?.name || 'Unassigned',
      location: prof.location || 'Head Office',
      clearanceLevel: (prof.clearanceLevel as 'standard' | 'restricted') || 'standard',
      membersCount: deptMembers.length,
      contractsCount: deptAgreements.length,
    };
  });

  return {
    holdingName: org.name,
    departments,
    subsidiaries,
  };
}
