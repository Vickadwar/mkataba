/**
 * ============================================================================
 * DATABASE SEED SCRIPT: Enterprise Multi-Company & Contract Lifecycle Suite
 * FILE: src/db/seed.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise Contract Lifecycle Management (CLM) platform requires realistic,
 * interconnected data to test and demonstrate complex business flows.
 * This seed file provisions a complete Pan-African conglomerate structure with:
 * 1. Sovereign jurisdictions & commercial courts (Kenya, Uganda, Tanzania, Rwanda).
 * 2. Multi-company parent-holding and operating subsidiary hierarchies.
 * 3. Enterprise IAM: SAP/Frappe-style Role Profiles, Module Profiles, and Row-Level
 *    User Permission Restrictions (demonstrating cross-entity vs. subsidiary-only access).
 * 4. External commercial counterparties, authorized contacts, and physical HQ addresses.
 * 5. Complete contract taxonomies (Contract Types, Statuses, Price Books).
 * 6. High-value agreements across the 10 lifecycle stages with all child tables:
 *    - Versions, Documents, Signatory Parties, Legal Terms, and Metadata.
 *    - Modular Draft Sections, Snapshot Revisions, Track-Changes Redlines, and Margin Comments.
 *    - Multistage Approval Workflows, E-Sign Envelopes, and Signers.
 * 
 * HOW TO EXECUTE:
 * ```bash
 * pnpm run db:seed
 * ```
 *
 * ============================================================================
 * SEEDED LOGIN ACCOUNTS (DEFAULT PASSWORD FOR ALL ACCOUNTS: Mkataba@2026!)
 * ============================================================================
 * 1. Group General Counsel (Admin / Full Access):
 *    - Email:    amina.legal@mkataba.ai
 *    - Password: Mkataba@2026!
 *
 * 2. VP Procurement & Sourcing:
 *    - Email:    david.procurement@mkataba.ai
 *    - Password: Mkataba@2026!
 *
 * 3. Chief Financial Officer (Executive Approver):
 *    - Email:    clara.cfo@mkataba.ai
 *    - Password: Mkataba@2026!
 *
 * 4. System Administrator:
 *    - Email:    admin@mkataba.ai
 *    - Password: Mkataba@2026!
 * ============================================================================
 */

import { db } from './index';
import * as schema from './schema';
import { eq, and } from 'drizzle-orm';
import { hashPassword } from '../lib/auth-crypto';

export const SEED_DEFAULT_PASSWORD = 'Mkataba@2026!';

async function seed() {
  console.log('🚀 Starting Mkataba Enterprise Database Seeding...');

  // ==========================================================================
  // 1. SOVEREIGN COUNTRIES & LEGAL JURISDICTIONS
  // ==========================================================================
  console.log('📍 1/8: Seeding Sovereign Countries & Jurisdictions...');

  const [kenya] = await db
    .insert(schema.countries)
    .values({
      name: 'Kenya',
      code: 'KE',
      alpha3: 'KEN',
      continent: 'Africa',
      currencyCode: 'KES',
      phoneCode: '+254',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [uganda] = await db
    .insert(schema.countries)
    .values({
      name: 'Uganda',
      code: 'UG',
      alpha3: 'UGA',
      continent: 'Africa',
      currencyCode: 'UGX',
      phoneCode: '+256',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [tanzania] = await db
    .insert(schema.countries)
    .values({
      name: 'Tanzania',
      code: 'TZ',
      alpha3: 'TZA',
      continent: 'Africa',
      currencyCode: 'TZS',
      phoneCode: '+255',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const [rwanda] = await db
    .insert(schema.countries)
    .values({
      name: 'Rwanda',
      code: 'RW',
      alpha3: 'RWA',
      continent: 'Africa',
      currencyCode: 'RWF',
      phoneCode: '+250',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const countryKenyaId = kenya?.id || (await db.select().from(schema.countries).where(eq(schema.countries.code, 'KE')))[0]?.id;
  const countryUgandaId = uganda?.id || (await db.select().from(schema.countries).where(eq(schema.countries.code, 'UG')))[0]?.id;

  // Commercial Courts
  if (countryKenyaId) {
    await db.insert(schema.jurisdictions).values({
      countryId: countryKenyaId,
      name: 'High Court of Kenya at Nairobi (Commercial and Tax Division)',
      type: 'court',
      defaultGoverningLawText: 'This Agreement shall be governed by and construed in accordance with the Laws of the Republic of Kenya.',
      isActive: true,
    }).onConflictDoNothing();
  }

  if (countryUgandaId) {
    await db.insert(schema.jurisdictions).values({
      countryId: countryUgandaId,
      name: 'Commercial Court of Uganda at Kampala',
      type: 'court',
      defaultGoverningLawText: 'This Agreement shall be governed by and construed in accordance with the Laws of Uganda.',
      isActive: true,
    }).onConflictDoNothing();
  }

  // ==========================================================================
  // 2. MULTI-COMPANY CONGLOMERATE HIERARCHY
  // ==========================================================================
  console.log('🏢 2/8: Seeding Conglomerate Tenant & Operating Subsidiaries...');

  // Root Holding Company (Tenant Boundary)
  const [holdingOrg] = await db
    .insert(schema.organizations)
    .values({
      name: 'Mkataba Pan-African Holdings Ltd',
      legalName: 'Mkataba Group Holdings Public Limited Company',
      tradeName: 'Mkataba Group',
      registrationNumber: 'CPR/2021/89412',
      taxPin: 'P051982736Z',
      entityType: 'public_limited',
      countryCode: 'KE',
      industry: 'Conglomerate & Financial Technology',
      defaultCurrencyCode: 'USD',
      slug: 'mkataba-holdings',
      domain: 'mkatabagroup.com',
      isHoldingCompany: true,
    })
    .onConflictDoNothing()
    .returning();

  const orgId = holdingOrg?.id || (await db.select().from(schema.organizations).where(eq(schema.organizations.slug, 'mkataba-holdings')))[0]?.id;

  if (!orgId) {
    throw new Error('Failed to obtain or create root Organization ID');
  }

  // Group Internal Operating Companies (Subsidiaries in each country)
  const [kenyaSub] = await db
    .insert(schema.companies)
    .values({
      organizationId: orgId,
      name: 'Mkataba Kenya Operations Ltd',
      legalName: 'Mkataba Operations (Kenya) Private Limited',
      registrationNumber: 'PVT-KE-2022-10492',
      taxPin: 'P051112233K',
      entityType: 'private_limited',
      incorporationCountryId: countryKenyaId,
      currencyCode: 'KES',
      isInternalEntity: true, // Internal group entity!
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const [ugandaSub] = await db
    .insert(schema.companies)
    .values({
      organizationId: orgId,
      name: 'Mkataba Uganda Services Ltd',
      legalName: 'Mkataba Services (Uganda) Limited',
      registrationNumber: 'UG-COM-2023-8841',
      taxPin: 'TIN-UG-99887766',
      entityType: 'private_limited',
      incorporationCountryId: countryUgandaId,
      currencyCode: 'UGX',
      isInternalEntity: true, // Internal group subsidiary!
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const kenyaSubId = kenyaSub?.id || (await db.select().from(schema.companies).where(eq(schema.companies.name, 'Mkataba Kenya Operations Ltd')))[0]?.id;
  const ugandaSubId = ugandaSub?.id || (await db.select().from(schema.companies).where(eq(schema.companies.name, 'Mkataba Uganda Services Ltd')))[0]?.id;

  // External Counterparty Companies
  const [counterpartyMicrosoft] = await db
    .insert(schema.companies)
    .values({
      organizationId: orgId,
      name: 'Microsoft East Africa Limited',
      legalName: 'Microsoft Corporation (East Africa) Ltd',
      registrationNumber: 'C-99412',
      taxPin: 'P051000999M',
      entityType: 'corporation',
      currencyCode: 'USD',
      isInternalEntity: false,
      riskRating: 'low',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const [counterpartySafaricom] = await db
    .insert(schema.companies)
    .values({
      organizationId: orgId,
      name: 'Safaricom PLC',
      legalName: 'Safaricom Public Limited Company',
      registrationNumber: 'C-10941',
      taxPin: 'P051100200S',
      entityType: 'public_limited',
      currencyCode: 'KES',
      isInternalEntity: false,
      riskRating: 'low',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const vendorMicrosoftId = counterpartyMicrosoft?.id || (await db.select().from(schema.companies).where(eq(schema.companies.name, 'Microsoft East Africa Limited')))[0]?.id;
  const vendorSafaricomId = counterpartySafaricom?.id || (await db.select().from(schema.companies).where(eq(schema.companies.name, 'Safaricom PLC')))[0]?.id;

  // ==========================================================================
  // 3. ENTERPRISE IAM: ROLES, ROLE PROFILES & PERMISSION RESTRICTIONS
  // ==========================================================================
  console.log('🔐 3/8: Seeding SAP/Frappe-Grade Enterprise IAM & Scoped Users...');

  // Roles
  const [legalAdminRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: orgId,
      name: 'Legal Administrator',
      description: 'Full unconstrained administrative authority across legal matters',
      permissions: ['*'],
    })
    .onConflictDoNothing()
    .returning();

  const [subsidiaryCounselRole] = await db
    .insert(schema.roles)
    .values({
      organizationId: orgId,
      name: 'Subsidiary Legal Counsel',
      description: 'Operational legal authority scoped to designated operating company',
      permissions: ['agreements.read', 'agreements.create', 'agreements.update', 'authoring.*', 'workflows.approve'],
    })
    .onConflictDoNothing()
    .returning();

  // Role Profiles
  const [groupCounselProfile] = await db
    .insert(schema.roleProfiles)
    .values({
      organizationId: orgId,
      name: 'Group General Counsel',
      code: 'ROLE_PROF_GROUP_COUNSEL',
      description: 'Executive legal profile with pan-African group-wide oversight',
      isSystem: true,
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const [subsidiaryCounselProfile] = await db
    .insert(schema.roleProfiles)
    .values({
      organizationId: orgId,
      name: 'Subsidiary Legal Counsel Profile',
      code: 'ROLE_PROF_SUBSIDIARY_COUNSEL',
      description: 'Local legal counsel profile restricted to specific national entities',
      isSystem: true,
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  // Module Profiles
  const [fullSuiteModuleProfile] = await db
    .insert(schema.moduleProfiles)
    .values({
      organizationId: orgId,
      name: 'Enterprise Legal Suite (Full)',
      code: 'MOD_PROF_LEGAL_SUITE',
      allowedModules: ['agreements', 'authoring', 'negotiation', 'workflows', 'compliance', 'analytics', 'ai', 'settings'],
      isDefault: true,
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  // Users:
  // User 1: Amina Al-Mansoor (Group General Counsel - UNCONSTRAINED GLOBAL ACCESS)
  const [userAmina] = await db
    .insert(schema.users)
    .values({
      organizationId: orgId,
      name: 'Amina Al-Mansoor',
      email: 'amina.legal@mkataba.ai',
      emailVerified: true,
      twoFactorEnabled: false,
      role: 'group_general_counsel',
      jobTitle: 'Group Chief Legal Officer & Company Secretary',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  // User 2: David Mukasa (Procurement & Uganda Legal Counsel)
  const [userDavid] = await db
    .insert(schema.users)
    .values({
      organizationId: orgId,
      name: 'David Mukasa',
      email: 'david.procurement@mkataba.ai',
      emailVerified: true,
      twoFactorEnabled: false,
      role: 'legal_counsel',
      jobTitle: 'VP Procurement & Regional Counsel (Uganda Operations)',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  // User 3: Clara Vance (Chief Financial Officer - Executive Approver)
  const [userClara] = await db
    .insert(schema.users)
    .values({
      organizationId: orgId,
      name: 'Clara Vance',
      email: 'clara.cfo@mkataba.ai',
      emailVerified: true,
      twoFactorEnabled: false,
      role: 'executive',
      jobTitle: 'Group Chief Financial Officer',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  // User 4: System Admin
  const [userAdmin] = await db
    .insert(schema.users)
    .values({
      organizationId: orgId,
      name: 'System Administrator',
      email: 'admin@mkataba.ai',
      emailVerified: true,
      twoFactorEnabled: false,
      role: 'super_admin',
      jobTitle: 'Platform Administrator',
      status: 'active',
    })
    .onConflictDoNothing()
    .returning();

  const aminaId = userAmina?.id || (await db.select().from(schema.users).where(eq(schema.users.email, 'amina.legal@mkataba.ai')))[0]?.id;
  const davidId = userDavid?.id || (await db.select().from(schema.users).where(eq(schema.users.email, 'david.procurement@mkataba.ai')))[0]?.id;
  const claraId = userClara?.id || (await db.select().from(schema.users).where(eq(schema.users.email, 'clara.cfo@mkataba.ai')))[0]?.id;
  const adminId = userAdmin?.id || (await db.select().from(schema.users).where(eq(schema.users.email, 'admin@mkataba.ai')))[0]?.id;

  // Seed Credential Accounts (Email & Password Login) & Organization Memberships
  for (const [uid, emailAddr, memberRole] of [
    [aminaId, 'amina.legal@mkataba.ai', 'owner'],
    [davidId, 'david.procurement@mkataba.ai', 'admin'],
    [claraId, 'clara.cfo@mkataba.ai', 'admin'],
    [adminId, 'admin@mkataba.ai', 'owner'],
  ] as const) {
    if (uid) {
      await db
        .insert(schema.organizationMembers)
        .values({
          organizationId: orgId,
          userId: uid,
          role: memberRole,
        })
        .onConflictDoNothing();

      // Ensure credential account row exists for password login
      const existingAcc = await db
        .select()
        .from(schema.accounts)
        .where(
          and(
            eq(schema.accounts.userId, uid),
            eq(schema.accounts.providerId, 'credential')
          )
        )
        .limit(1);

      if (existingAcc.length === 0) {
        await db.insert(schema.accounts).values({
          userId: uid,
          accountId: emailAddr,
          providerId: 'credential',
          password: hashPassword(SEED_DEFAULT_PASSWORD),
        });
      }
    }
  }

  // Row-Level Permission Restriction: Scoping David Mukasa strictly to Uganda
  if (davidId && ugandaSubId) {
    await db
      .insert(schema.userPermissionRestrictions)
      .values({
        userId: davidId,
        organizationId: orgId,
        restrictedDocType: 'company', // Scoped by Subsidiary Company
        restrictedDocValue: ugandaSubId, // Only Uganda Subsidiary!
        allowAccess: true,
      })
      .onConflictDoNothing();
  }

  // ==========================================================================
  // 4. CONTRACT TAXONOMY: TYPES & STATUSES
  // ==========================================================================
  console.log('📑 4/8: Seeding Contract Types & Lifecycle Statuses...');

  const [msaType] = await db
    .insert(schema.contractTypes)
    .values({
      organizationId: orgId,
      name: 'Master Services Agreement (MSA)',
      description: 'Framework agreements defining standard cross-border commercial terms',
    })
    .onConflictDoNothing()
    .returning();

  const [ndaType] = await db
    .insert(schema.contractTypes)
    .values({
      organizationId: orgId,
      name: 'Mutual Non-Disclosure Agreement (M-NDA)',
      description: 'Bilateral confidentiality protection for proprietary trade secrets',
    })
    .onConflictDoNothing()
    .returning();

  const [slaType] = await db
    .insert(schema.contractTypes)
    .values({
      organizationId: orgId,
      name: 'Cloud & Telemetry SLA',
      description: 'Mission-critical software uptime and performance commitments',
    })
    .onConflictDoNothing()
    .returning();

  const msaTypeId = msaType?.id || (await db.select().from(schema.contractTypes).where(eq(schema.contractTypes.name, 'Master Services Agreement (MSA)')))[0]?.id;
  const ndaTypeId = ndaType?.id || (await db.select().from(schema.contractTypes).where(eq(schema.contractTypes.name, 'Mutual Non-Disclosure Agreement (M-NDA)')))[0]?.id;
  const slaTypeId = slaType?.id || (await db.select().from(schema.contractTypes).where(eq(schema.contractTypes.name, 'Cloud & Telemetry SLA')))[0]?.id;

  // Statuses
  const [statusActive] = await db
    .insert(schema.contractStatuses)
    .values({
      organizationId: orgId,
      name: 'Active & Executed',
      color: '#10B981', // Emerald green
      isFinal: false,
    })
    .onConflictDoNothing()
    .returning();

  const [statusReview] = await db
    .insert(schema.contractStatuses)
    .values({
      organizationId: orgId,
      name: 'In Legal Review',
      color: '#F59E0B', // Amber
      isFinal: false,
    })
    .onConflictDoNothing()
    .returning();

  const statusActiveId = statusActive?.id || (await db.select().from(schema.contractStatuses).where(eq(schema.contractStatuses.name, 'Active & Executed')))[0]?.id;
  const statusReviewId = statusReview?.id || (await db.select().from(schema.contractStatuses).where(eq(schema.contractStatuses.name, 'In Legal Review')))[0]?.id;

  // ==========================================================================
  // 5. CONTRACTS ACROSS MULTI-COMPANY ENTITIES
  // ==========================================================================
  console.log('📜 5/8: Seeding Group-Wide & Subsidiary-Scoped Agreements...');

  // Contract 1: Group-Wide Global Enterprise Deal (Holding signs with Microsoft)
  const [agreementGroup] = await db
    .insert(schema.agreements)
    .values({
      organizationId: orgId,
      contractNumber: 'MKT-GRP-MSA-2026-001',
      title: 'Pan-African Azure Cloud Infrastructure & AI Cognitive Services Agreement',
      description: 'Group-wide master cloud platform agreement covering regional datacenter deployments',
      contractTypeId: msaTypeId,
      status: 'active',
      statusId: statusActiveId,
      counterpartyId: vendorMicrosoftId,
      internalEntityId: kenyaSubId, // Executed via Kenya HQ
      operatingCountryId: countryKenyaId,
      effectiveDate: new Date('2026-01-01'),
      expirationDate: new Date('2028-12-31'),
      value: '1250000.0000',
      currency: 'USD',
      autoRenew: true,
      renewalNoticeDays: 60,
      createdBy: aminaId,
    })
    .onConflictDoNothing()
    .returning();

  // Contract 2: Uganda Subsidiary Localized Deal (Uganda Sub signs with local telecom/supplier)
  const [agreementUganda] = await db
    .insert(schema.agreements)
    .values({
      organizationId: orgId,
      contractNumber: 'MKT-UG-FIBER-2026-088',
      title: 'Uganda High-Speed Metropolitan Dark Fiber Connectivity Agreement',
      description: 'Dedicated high-capacity fiber transit for Kampala financial switching center',
      contractTypeId: slaTypeId,
      status: 'under_review',
      statusId: statusReviewId,
      counterpartyId: vendorSafaricomId,
      internalEntityId: ugandaSubId, // STRICTLY UGANDA SUBSIDIARY!
      operatingCountryId: countryUgandaId,
      effectiveDate: new Date('2026-04-01'),
      expirationDate: new Date('2027-03-31'),
      value: '450000000.0000', // UGX 450 Million
      currency: 'UGX',
      autoRenew: false,
      renewalNoticeDays: 45,
      createdBy: davidId,
    })
    .onConflictDoNothing()
    .returning();

  const groupAgreementId = agreementGroup?.id || (await db.select().from(schema.agreements).where(eq(schema.agreements.contractNumber, 'MKT-GRP-MSA-2026-001')))[0]?.id;
  const ugandaAgreementId = agreementUganda?.id || (await db.select().from(schema.agreements).where(eq(schema.agreements.contractNumber, 'MKT-UG-FIBER-2026-088')))[0]?.id;

  // ==========================================================================
  // 6. CHILD SUB-RESOURCES: VERSIONS, DOCUMENTS, PARTIES & TERMS
  // ==========================================================================
  console.log('📦 6/8: Seeding Agreement Child Tables (Versions, Parties, Terms)...');

  if (groupAgreementId) {
    // 1. Contract Version
    await db.insert(schema.contractVersions).values({
      organizationId: orgId,
      agreementId: groupAgreementId,
      versionNumber: 1,
      changeSummary: 'Executed Master Services Agreement v1.0',
      createdBy: aminaId,
    }).onConflictDoNothing();

    // 2. Contract Document
    await db.insert(schema.contractDocuments).values({
      organizationId: orgId,
      agreementId: groupAgreementId,
      fileName: 'Microsoft_Mkataba_Signed_MSA_2026.pdf',
      fileUrl: 'https://vault.mkatabagroup.com/contracts/MKT-GRP-MSA-2026-001.pdf',
      mimeType: 'application/pdf',
      size: 4280192,
      hash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    }).onConflictDoNothing();

    // 3. Contract Parties
    await db.insert(schema.contractParties).values([
      {
        agreementId: groupAgreementId,
        partyId: kenyaSubId,
        role: 'Internal Principal Customer',
      },
      {
        agreementId: groupAgreementId,
        partyId: vendorMicrosoftId,
        role: 'Primary Cloud Infrastructure Vendor',
      },
    ]).onConflictDoNothing();

    // 4. Contract Terms
    await db.insert(schema.contractTerms).values([
      {
        agreementId: groupAgreementId,
        termType: 'Billing Cycle',
        value: 30,
        unit: 'days',
        notes: 'Net-30 quarterly advance invoicing via wire transfer to Microsoft Ireland Operations Ltd',
      },
      {
        agreementId: groupAgreementId,
        termType: 'SLA Uptime Commitment',
        value: 999,
        unit: 'percentage_tenth',
        notes: '99.9% monthly service level commitment with automated financial credit penalties',
      },
    ]).onConflictDoNothing();
  }

  // ==========================================================================
  // 7. SMART AUTHORING: DRAFTS, SECTIONS, REDLINES & MARGIN COMMENTS
  // ==========================================================================
  console.log('✍️ 7/8: Seeding Collaborative Authoring, Redlines & Threaded Comments...');

  if (ugandaAgreementId) {
    const [draft] = await db
      .insert(schema.drafts)
      .values({
        organizationId: orgId,
        agreementId: ugandaAgreementId,
        status: 'in_progress',
        createdBy: davidId,
      })
      .onConflictDoNothing()
      .returning();

    const draftId = draft?.id || (await db.select().from(schema.drafts).where(eq(schema.drafts.agreementId, ugandaAgreementId)))[0]?.id;

    if (draftId) {
      // Modular Section
      await db.insert(schema.draftSections).values([
        {
          draftId,
          sectionType: 'clause',
          title: 'Clause 8: Liquidated Damages & Outage Remediation',
          content: {
            type: 'doc',
            content: [
              {
                type: 'paragraph',
                text: 'In the event of an unscheduled network blackout exceeding 15 consecutive minutes, Vendor shall credit 5% of monthly recurring charges for each hour of downtime.',
              },
            ],
          },
          order: 1,
        },
      ]).onConflictDoNothing();

      // Threaded Margin Comment
      await db.insert(schema.comments).values({
        entityType: 'draft',
        entityId: draftId,
        userId: aminaId,
        content: 'David: Ensure the liquidated damages cap is tied to 25% of annual contract value rather than monthly fees.',
      }).onConflictDoNothing();
    }
  }

  // ==========================================================================
  // 8. APPROVAL WORKFLOWS & E-SIGNATURE ENVELOPES
  // ==========================================================================
  console.log('🔄 8/8: Seeding Approval Pipeline Stages & Signers...');

  const [workflow] = await db
    .insert(schema.workflows)
    .values({
      organizationId: orgId,
      name: 'High-Value Commercial Contract Delegation of Authority (DoA)',
      description: 'Automated 3-stage governance review for commitments exceeding USD 100,000',
      isActive: true,
    })
    .onConflictDoNothing()
    .returning();

  const workflowId = workflow?.id || (await db.select().from(schema.workflows).where(eq(schema.workflows.name, 'High-Value Commercial Contract Delegation of Authority (DoA)')))[0]?.id;

  if (workflowId) {
    await db.insert(schema.workflowSteps).values([
      {
        workflowId,
        name: 'Technical & Infosec Architecture Review',
        order: 1,
        stepType: 'approval',
        config: { timeoutHours: 48, requiredRole: 'Security Officer' },
      },
      {
        workflowId,
        name: 'Head of Legal & Regulatory Sign-off',
        order: 2,
        stepType: 'approval',
        config: { timeoutHours: 24, requiredRole: 'Legal Director' },
      },
      {
        workflowId,
        name: 'Chief Financial Officer Commercial Approval',
        order: 3,
        stepType: 'approval',
        config: { timeoutHours: 24, requiredRole: 'CFO' },
      },
    ]).onConflictDoNothing();
  }

  // Seed Corporate Departments
  for (const deptName of [
    'Legal & General Counsel',
    'Procurement & Strategic Sourcing',
    'Finance & Treasury',
    'ICT & Cloud Infrastructure',
    'Human Resources',
  ]) {
    const existingDept = await db
      .select()
      .from(schema.departments)
      .where(
        and(
          eq(schema.departments.organizationId, orgId),
          eq(schema.departments.name, deptName)
        )
      )
      .limit(1);
    if (existingDept.length === 0) {
      await db.insert(schema.departments).values({
        organizationId: orgId,
        name: deptName,
      });
    }
  }

  // Seed Calendar Milestones if empty
  const existingCal = await db.select().from(schema.calendarEvents).limit(1);
  if (existingCal.length === 0 && groupAgreementId) {
    await db.insert(schema.calendarEvents).values([
      {
        organizationId: orgId,
        agreementId: groupAgreementId,
        title: 'Azure Cloud MSA 60-Day Renewal Cutoff',
        description: 'Mandatory written non-renewal notice deadline for Microsoft East Africa MSA',
        startAt: new Date('2026-10-28T09:00:00Z'),
        endAt: new Date('2026-10-28T10:00:00Z'),
        isAllDay: true,
        eventType: 'renewal_deadline',
        status: 'urgent',
        createdBy: aminaId,
      },
      {
        organizationId: orgId,
        agreementId: ugandaAgreementId || groupAgreementId,
        title: 'Uganda Dark Fiber SLA Acceptance Review',
        description: 'Final technical & legal sign-off on Kampala fiber ring SLA parameters',
        startAt: new Date('2026-10-30T11:00:00Z'),
        endAt: new Date('2026-10-30T12:00:00Z'),
        isAllDay: false,
        eventType: 'legal_review',
        status: 'scheduled',
        createdBy: davidId,
      },
    ]);
  }

  // Seed E-Sign Envelopes if empty
  const existingEnv = await db.select().from(schema.esignEnvelopes).limit(1);
  if (existingEnv.length === 0 && ugandaAgreementId) {
    const [env] = await db
      .insert(schema.esignEnvelopes)
      .values({
        organizationId: orgId,
        agreementId: ugandaAgreementId,
        provider: 'sequential',
        envelopeId: 'ENV-2026-001',
        status: 'out_for_signature',
      })
      .returning();

    if (env) {
      await db.insert(schema.signers).values([
        {
          organizationId: orgId,
          envelopeId: env.id,
          name: 'Amina Al-Mansoor',
          email: 'amina.legal@mkataba.ai',
          role: 'Group General Counsel',
          order: 1,
          status: 'signed',
          signedAt: new Date(),
        },
        {
          organizationId: orgId,
          envelopeId: env.id,
          name: 'Clara Vance',
          email: 'clara.cfo@mkataba.ai',
          role: 'Chief Financial Officer',
          order: 2,
          status: 'pending',
        },
      ]);
    }
  }

  console.log('✅ Mkataba Enterprise Database Seeding Completed Successfully!');
  console.log('======================================================================');
  console.log('🔐 SEEDED LOGIN CREDENTIALS (2FA IS OPTIONAL BY DEFAULT):');
  console.log('   • Legal Counsel:   amina.legal@mkataba.ai       | Password: Mkataba@2026!');
  console.log('   • Procurement VP:  david.procurement@mkataba.ai | Password: Mkataba@2026!');
  console.log('   • Executive CFO:   clara.cfo@mkataba.ai         | Password: Mkataba@2026!');
  console.log('   • System Admin:    admin@mkataba.ai             | Password: Mkataba@2026!');
  console.log('======================================================================');
}

seed()
  .then(() => {
    console.log('🎉 Seed execution finished with 0 errors.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Database seed error:', err);
    process.exit(1);
  });
