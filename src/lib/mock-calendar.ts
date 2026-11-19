/**
 * ============================================================================
 * ENTERPRISE CONTRACT LIFECYCLE & MILESTONE CALENDAR DATA LAYER
 * File: src/lib/mock-calendar.ts
 * ============================================================================
 * Grounded in `src/db/schema/calendar.ts` (calendarEvents, calendarAttendees, calendarIntegrations).
 * Supports:
 * - 30/60/90-day auto-renewal notice cutoffs
 * - E-signature execution deadlines & board approvals
 * - Milestone invoicing & payment due dates (KES, USD, RWF, GBP, EUR)
 * - Regulatory compliance audits & SLA reviews
 * - Multi-subsidiary & departmental segmentation
 * - Dynamic date generation relative to current timeline
 * - Direct RFC 5545 .ics generation and Google/Outlook URL builders
 */

export type CalendarEventType =
  | 'renewal_deadline'
  | 'signature_expiry'
  | 'payment_due'
  | 'legal_review'
  | 'compliance_audit'
  | 'negotiation_call'
  | 'board_approval';

export type CalendarEventStatus = 'urgent' | 'scheduled' | 'completed' | 'overdue';

export interface CalendarAttendeeItem {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
  responseStatus: 'accepted' | 'invited' | 'declined' | 'tentative';
  isOrganizer?: boolean;
}

export interface EnterpriseCalendarMilestone {
  id: string;
  agreementId: string;
  contractNumber: string;
  agreementTitle: string;
  contractType: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "10:30"
  isAllDay: boolean;
  eventType: CalendarEventType;
  status: CalendarEventStatus;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  counterparty: string;
  counterpartyContact: {
    name: string;
    email: string;
    role: string;
    phone?: string;
  };
  value?: number;
  currency?: string;
  departmentId: string;
  departmentName: string;
  subsidiaryId: string;
  subsidiaryName: string;
  subsidiaryCurrency: string;
  location?: string;
  virtualMeetingUrl?: string;
  clauseReference?: string;
  noticeWindowDays?: number; // e.g. 30, 60, 90
  remedyAction: {
    type: 'opt_out_notice' | 'esign_ping' | 'pay_milestone' | 'join_call' | 'audit_checklist' | 'view_contract';
    label: string;
  };
  attendees: CalendarAttendeeItem[];
  reminders: string[];
  createdAt: string;
}

/**
 * Enterprise seed milestones covering current month, next month, and recent dates
 */
export const SEED_CALENDAR_MILESTONES: EnterpriseCalendarMilestone[] = [
  {
    id: "evt-01",
    agreementId: "agr-103",
    contractNumber: "MKT-2026-104",
    agreementTitle: "Cold-Chain Pharmaceutical Logistics & IoT Tracking Agreement",
    contractType: "Master Services Agreement (MSA)",
    title: "Horizon Health 30-Day Auto-Renewal Cutoff Deadline",
    description: "Strict contractual notice cutoff window under Clause 14.2. Written non-renewal notice must be delivered to counterparty to avoid mandatory 12-month extension at 8% indexed rate increase.",
    date: "2026-10-29",
    startTime: "09:00",
    endTime: "17:00",
    isAllDay: true,
    eventType: "renewal_deadline",
    status: "urgent",
    urgency: "critical",
    counterparty: "Horizon Health Logistics",
    counterpartyContact: {
      name: "Dr. Marcus Mwangi",
      email: "m.mwangi@horizonhealth.co.ke",
      role: "Managing Director & Signatory",
      phone: "+254 722 889 001",
    },
    value: 83200000,
    currency: "KES",
    departmentId: "dept-2",
    departmentName: "Procurement & Strategic Sourcing",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "Formal Written Delivery / Nairobi Courier & Legal Portal",
    clauseReference: "Clause 14.2 (Non-Renewal Notice 30 Days Prior)",
    noticeWindowDays: 30,
    remedyAction: {
      type: "opt_out_notice",
      label: "Draft Opt-Out Notice Letter",
    },
    attendees: [
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Head of Governance & Counsel",
        avatar: "AA",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-02",
        name: "David Ochieng",
        email: "david.procurement@mkataba.ai",
        role: "Procurement Director",
        avatar: "DO",
        responseStatus: "accepted",
      },
    ],
    reminders: ["7 days prior", "3 days prior", "24 hours prior"],
    createdAt: "2026-09-01",
  },
  {
    id: "evt-02",
    agreementId: "agr-102",
    contractNumber: "MKT-2026-091",
    agreementTitle: "Fintech Core Gateway Integration & Payment Processing SOW",
    contractType: "Statement of Work (SOW)",
    title: "Safaricom Exec Sign-off & E-Signature Cutoff Deadline",
    description: "DocuSign envelope signing window closes. Counterparty Board ratification expires. Failure to countersign results in forfeiture of Q4 gateway provisioning reserved slots.",
    date: "2026-10-31",
    startTime: "10:00",
    endTime: "12:00",
    isAllDay: false,
    eventType: "signature_expiry",
    status: "urgent",
    urgency: "critical",
    counterparty: "Safaricom Telecommunications PLC",
    counterpartyContact: {
      name: "Eng. Brian Mutua",
      email: "bmutua@safaricom.co.ke",
      role: "Head of Digital Solutions & E-Signatory",
      phone: "+254 722 000 112",
    },
    value: 106600000,
    currency: "KES",
    departmentId: "dept-4",
    departmentName: "Commercial Sales & Deal Desk",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "DocuSign Vault #DOC-99201-SAF",
    virtualMeetingUrl: "https://docusign.net/signing/envelope-99201",
    clauseReference: "Section 4.1 (Execution Validity & Acceptance Horizon)",
    noticeWindowDays: 14,
    remedyAction: {
      type: "esign_ping",
      label: "Send Urgent E-Sign Ping",
    },
    attendees: [
      {
        id: "usr-05",
        name: "Marcus Sterling",
        email: "m.sterling@mkataba.ai",
        role: "Deal Desk Manager",
        avatar: "MS",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Legal Counsel",
        avatar: "AA",
        responseStatus: "accepted",
      },
    ],
    reminders: ["48 hours prior", "24 hours prior"],
    createdAt: "2026-10-15",
  },
  {
    id: "evt-03",
    agreementId: "agr-101",
    contractNumber: "MKT-2026-089",
    agreementTitle: "Enterprise Multi-Region Cloud Infrastructure MSA",
    contractType: "Master Services Agreement (MSA)",
    title: "Q4 Hyperscaler Infrastructure Milestone Payment (KES 47.1M)",
    description: "Scheduled quarterly cloud capacity installment due under Acme Cloud Schedule B. Automatic net-30 banking settlement voucher must be authorized by Treasury.",
    date: "2026-11-04",
    startTime: "09:00",
    endTime: "16:00",
    isAllDay: true,
    eventType: "payment_due",
    status: "scheduled",
    urgency: "high",
    counterparty: "Acme Cloud Technologies Inc.",
    counterpartyContact: {
      name: "Sarah Jenkins",
      email: "s.jenkins@acmecloud.io",
      role: "VP Enterprise Billing & AR",
      phone: "+1 415 555 0192",
    },
    value: 47125000,
    currency: "KES",
    departmentId: "dept-3",
    departmentName: "Finance & Operations",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "SAP S/4HANA Finance Gateway Voucher #VCH-2026-881",
    clauseReference: "Schedule B, Clause 3 (Milestone Acceptance & Payment)",
    remedyAction: {
      type: "pay_milestone",
      label: "Authorize Wire Transfer",
    },
    attendees: [
      {
        id: "usr-03",
        name: "Clara Vance",
        email: "clara.cfo@mkataba.ai",
        role: "CFO & Executive Approver",
        avatar: "CV",
        responseStatus: "accepted",
        isOrganizer: true,
      },
    ],
    reminders: ["5 days prior", "2 days prior"],
    createdAt: "2026-10-01",
  },
  {
    id: "evt-04",
    agreementId: "agr-104",
    contractNumber: "MKT-2026-112",
    agreementTitle: "Kigali Innovation City Optical Fiber Infrastructure & IRU Lease",
    contractType: "Indefeasible Right of Use (IRU)",
    title: "Rwanda Fiber Optical Dark Core Acceptance & SLA Review Call",
    description: "Joint engineering inspection with Kigali Telecoms Bureau. Verification of 99.995% round-trip latency and bit-error rate thresholds across 48-pair dark fiber strands.",
    date: "2026-10-30",
    startTime: "14:00",
    endTime: "15:30",
    isAllDay: false,
    eventType: "legal_review",
    status: "scheduled",
    urgency: "medium",
    counterparty: "Rwanda Broadband Networks (RBN)",
    counterpartyContact: {
      name: "Jean-Paul Habimana",
      email: "jp.habimana@rbn.rw",
      role: "Chief Network Architect",
      phone: "+250 788 123 456",
    },
    value: 295000000,
    currency: "RWF",
    departmentId: "dept-6",
    departmentName: "Engineering & Cloud Infrastructure",
    subsidiaryId: "sub-rw",
    subsidiaryName: "Mkataba Rwanda Tech Hub Ltd",
    subsidiaryCurrency: "RWF",
    location: "Microsoft Teams (Optical Deal Room 3)",
    virtualMeetingUrl: "https://teams.microsoft.com/l/meetup-join/optical-deal-3",
    clauseReference: "Schedule C (Optical Testing Procedures & OTDR Certification)",
    remedyAction: {
      type: "join_call",
      label: "Join Engineering Teams Call",
    },
    attendees: [
      {
        id: "usr-06",
        name: "Tariq K. Njoroge",
        email: "t.njoroge@mkataba.ai",
        role: "Principal Cloud Architect",
        avatar: "TN",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Senior Legal Counsel",
        avatar: "AA",
        responseStatus: "tentative",
      },
    ],
    reminders: ["2 hours prior", "15 minutes prior"],
    createdAt: "2026-10-10",
  },
  {
    id: "evt-05",
    agreementId: "agr-105",
    contractNumber: "MKT-2026-118",
    agreementTitle: "Pan-African Fintech AML/CFT Sanctions Screening & API License",
    contractType: "Master Services Agreement (MSA)",
    title: "Annual Statutory Central Bank AML Compliance & Regulatory Audit",
    description: "Mandatory annual statutory audit submission to Central Bank Regulatory Compliance Division. Requires verified tamper-hash chain and third-party penetration test attestations.",
    date: "2026-11-06",
    startTime: "11:00",
    endTime: "13:00",
    isAllDay: false,
    eventType: "compliance_audit",
    status: "scheduled",
    urgency: "high",
    counterparty: "Apex Data Networks & RegTech",
    counterpartyContact: {
      name: "Catherine Wood",
      email: "c.wood@apexdatanet.com",
      role: "Chief Regulatory Officer",
      phone: "+44 20 7946 0912",
    },
    value: 195000,
    currency: "USD",
    departmentId: "dept-1",
    departmentName: "Legal & General Counsel",
    subsidiaryId: "sub-uk",
    subsidiaryName: "Mkataba Global Holdings (UK)",
    subsidiaryCurrency: "GBP",
    location: "Google Meet & Secure Audit Data Room",
    virtualMeetingUrl: "https://meet.google.com/audit-regtech-2026",
    clauseReference: "Clause 21.4 (Statutory Inspection and Regulatory Attestation)",
    remedyAction: {
      type: "audit_checklist",
      label: "Review Audit Checklist",
    },
    attendees: [
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Head of Governance",
        avatar: "AA",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-03",
        name: "Clara Vance",
        email: "clara.cfo@mkataba.ai",
        role: "Chief Financial Officer",
        avatar: "CV",
        responseStatus: "accepted",
      },
    ],
    reminders: ["7 days prior", "2 days prior", "24 hours prior"],
    createdAt: "2026-10-02",
  },
  {
    id: "evt-06",
    agreementId: "agr-106",
    contractNumber: "MKT-2026-125",
    agreementTitle: "Cross-Border Commodity Trade & Warehousing Collateral Agreement",
    contractType: "Security Agreement",
    title: "Uganda Warehouse Collateral Pledge 60-Day Renewal Notice Window",
    description: "60-day warning horizon to issue formal rollover election or demand release of grain elevator pledge certificate under Uganda Warehouse Receipts Authority Act.",
    date: "2026-11-12",
    startTime: "09:00",
    endTime: "17:00",
    isAllDay: true,
    eventType: "renewal_deadline",
    status: "scheduled",
    urgency: "medium",
    counterparty: "Victoria Agricultural Logistics Ltd",
    counterpartyContact: {
      name: "Godfrey Semwogerere",
      email: "g.semwogerere@victorialogistics.ug",
      role: "Operations Director",
      phone: "+256 772 345 678",
    },
    value: 410000000,
    currency: "UGX",
    departmentId: "dept-2",
    departmentName: "Procurement & Strategic Sourcing",
    subsidiaryId: "sub-ug",
    subsidiaryName: "Mkataba Uganda Regional Hub",
    subsidiaryCurrency: "UGX",
    location: "Kampala Commercial Registry / Written Notice",
    clauseReference: "Article 9.1 (Collateral Rollover and Notice Period)",
    noticeWindowDays: 60,
    remedyAction: {
      type: "opt_out_notice",
      label: "Generate Rollover Notice",
    },
    attendees: [
      {
        id: "usr-02",
        name: "David Ochieng",
        email: "david.procurement@mkataba.ai",
        role: "Procurement Director",
        avatar: "DO",
        responseStatus: "accepted",
        isOrganizer: true,
      },
    ],
    reminders: ["14 days prior", "7 days prior"],
    createdAt: "2026-09-15",
  },
  {
    id: "evt-07",
    agreementId: "agr-107",
    contractNumber: "MKT-2026-130",
    agreementTitle: "Executive Employment & Intellectual Property Assignment",
    contractType: "Confidential Employment Agreement",
    title: "Executive Equity Vesting Tranche & Restricted Stock Unit Sign-off",
    description: "Board Compensation Committee ratification of 25% cliff vesting milestone for VP Engineering. Cross-referenced against IP assignment warranty.",
    date: "2026-10-28", // TODAY!
    startTime: "16:00",
    endTime: "17:00",
    isAllDay: false,
    eventType: "board_approval",
    status: "urgent",
    urgency: "critical",
    counterparty: "Internal Executive Committee",
    counterpartyContact: {
      name: "Beatrice Vance",
      email: "b.vance@mkataba.ai",
      role: "VP Global HR",
      phone: "+254 700 882 190",
    },
    value: 350000,
    currency: "USD",
    departmentId: "dept-5",
    departmentName: "Human Resources (Restricted Vault)",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "Nairobi HQ Executive Boardroom & Zoom",
    virtualMeetingUrl: "https://zoom.us/j/board-compensation-2026",
    clauseReference: "Section 7.3 (Accelerated Cliff Vesting & IP Clearance)",
    remedyAction: {
      type: "view_contract",
      label: "Open Executive Vault Record",
    },
    attendees: [
      {
        id: "usr-04",
        name: "Beatrice Vance",
        email: "b.vance@mkataba.ai",
        role: "VP Global HR",
        avatar: "BV",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-03",
        name: "Clara Vance",
        email: "clara.cfo@mkataba.ai",
        role: "Chief Financial Officer",
        avatar: "CV",
        responseStatus: "accepted",
      },
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Head of Governance",
        avatar: "AA",
        responseStatus: "accepted",
      },
    ],
    reminders: ["1 hour prior", "15 minutes prior"],
    createdAt: "2026-10-20",
  },
  {
    id: "evt-08",
    agreementId: "agr-108",
    contractNumber: "MKT-2026-138",
    agreementTitle: "Tanzania National Grid Smart Metering SOW & Firmware SLA",
    contractType: "Statement of Work (SOW)",
    title: "TANESCO Smart Meter Acceptance & Performance Milestone Payment",
    description: "Final Phase 2 field-testing acceptance for 50,000 smart cellular meters. Invoicing milestone approval releases KES 94.2M equivalent in TZS.",
    date: "2026-11-18",
    startTime: "10:30",
    endTime: "12:00",
    isAllDay: false,
    eventType: "payment_due",
    status: "scheduled",
    urgency: "medium",
    counterparty: "Tanzania Electric Supply Co (TANESCO)",
    counterpartyContact: {
      name: "Eng. Flora Mrosso",
      email: "flora.mrosso@tanesco.co.tz",
      role: "Chief Commercial Officer",
      phone: "+255 22 245 1100",
    },
    value: 1720000000,
    currency: "TZS",
    departmentId: "dept-4",
    departmentName: "Commercial Sales & Deal Desk",
    subsidiaryId: "sub-tz",
    subsidiaryName: "Mkataba Tanzania Commercial Bureau",
    subsidiaryCurrency: "TZS",
    location: "Dar es Salaam Commercial Office & Webex",
    virtualMeetingUrl: "https://webex.com/meet/tanesco-metering-sow",
    clauseReference: "Milestone Schedule M-2 (Acceptance Certificate Protocol)",
    remedyAction: {
      type: "pay_milestone",
      label: "Verify Acceptance & Invoice",
    },
    attendees: [
      {
        id: "usr-05",
        name: "Marcus Sterling",
        email: "m.sterling@mkataba.ai",
        role: "Deal Desk Director",
        avatar: "MS",
        responseStatus: "accepted",
        isOrganizer: true,
      },
    ],
    reminders: ["7 days prior", "3 days prior"],
    createdAt: "2026-10-05",
  },
  {
    id: "evt-09",
    agreementId: "agr-109",
    contractNumber: "MKT-2026-144",
    agreementTitle: "Global Payment Rails Interoperability & Settlement Addendum",
    contractType: "Master Services Agreement (MSA)",
    title: "Visa Direct Regional Cross-Border Clearing Settlement Audit",
    description: "Bi-annual clearing audit for international cardholder transaction routes. Legal redline discussion on revised interchange dispute resolution SLAs.",
    date: "2026-11-20",
    startTime: "15:00",
    endTime: "16:30",
    isAllDay: false,
    eventType: "negotiation_call",
    status: "scheduled",
    urgency: "medium",
    counterparty: "Visa International Inc.",
    counterpartyContact: {
      name: "Jonathan Drake",
      email: "jdrake@visa.com",
      role: "Senior Director Global Legal Affairs",
      phone: "+44 20 7795 4000",
    },
    value: 520000,
    currency: "USD",
    departmentId: "dept-1",
    departmentName: "Legal & General Counsel",
    subsidiaryId: "sub-uk",
    subsidiaryName: "Mkataba Global Holdings (UK)",
    subsidiaryCurrency: "GBP",
    location: "Zoom Virtual Deal Room #VISA-MKATABA",
    virtualMeetingUrl: "https://zoom.us/j/visa-mkataba-settlement",
    clauseReference: "Clause 18 (Cross-Border Interchange & Settlement Currency)",
    remedyAction: {
      type: "join_call",
      label: "Join Visa Negotiation Call",
    },
    attendees: [
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Senior Counsel",
        avatar: "AA",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-03",
        name: "Clara Vance",
        email: "clara.cfo@mkataba.ai",
        role: "CFO",
        avatar: "CV",
        responseStatus: "accepted",
      },
    ],
    reminders: ["3 days prior", "1 hour prior"],
    createdAt: "2026-10-12",
  },
  {
    id: "evt-10",
    agreementId: "agr-110",
    contractNumber: "MKT-2026-152",
    agreementTitle: "Subsea Dark Fiber Indefeasible Right of Use (IRU) 15-Year Lease",
    contractType: "Indefeasible Right of Use (IRU)",
    title: "90-Day Optical Capacity Expansion Opt-in Decision Gate",
    description: "Contractual option window to exercise exclusive right of first refusal for an additional 4 pairs of 100Gbps lambdas on Eastern Africa Submarine System (EASSy).",
    date: "2026-11-25",
    startTime: "09:00",
    endTime: "17:00",
    isAllDay: true,
    eventType: "renewal_deadline",
    status: "scheduled",
    urgency: "high",
    counterparty: "Eastern Subsea Telecom Consortium",
    counterpartyContact: {
      name: "Tariq Mansour",
      email: "tmansour@subseatelecom.mu",
      role: "Consortium General Manager",
      phone: "+230 460 8800",
    },
    value: 1200000,
    currency: "USD",
    departmentId: "dept-6",
    departmentName: "Engineering & Cloud Infrastructure",
    subsidiaryId: "sub-rw",
    subsidiaryName: "Mkataba Rwanda Tech Hub Ltd",
    subsidiaryCurrency: "RWF",
    location: "Kigali Tech Hub / Formal Written Notice",
    clauseReference: "Clause 6.4 (Right of First Refusal Capacity Option)",
    noticeWindowDays: 90,
    remedyAction: {
      type: "opt_out_notice",
      label: "Draft Capacity Exercise Notice",
    },
    attendees: [
      {
        id: "usr-06",
        name: "Tariq K. Njoroge",
        email: "t.njoroge@mkataba.ai",
        role: "Principal Cloud Architect",
        avatar: "TN",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-02",
        name: "David Ochieng",
        email: "david.procurement@mkataba.ai",
        role: "Procurement Director",
        avatar: "DO",
        responseStatus: "accepted",
      },
    ],
    reminders: ["30 days prior", "14 days prior", "7 days prior"],
    createdAt: "2026-08-15",
  },
  {
    id: "evt-11",
    agreementId: "agr-101",
    contractNumber: "MKT-2026-089",
    agreementTitle: "Enterprise Multi-Region Cloud Infrastructure MSA",
    contractType: "Master Services Agreement (MSA)",
    title: "Acme Cloud Annual SLA Compliance & Credit Rebate Review",
    description: "Review of 99.99% multi-region uptime metrics. Calculated SLA downtime credit of KES 3,850,000 to be applied against next invoice under Schedule C.",
    date: "2026-10-22", // Past completed event
    startTime: "11:00",
    endTime: "12:00",
    isAllDay: false,
    eventType: "compliance_audit",
    status: "completed",
    urgency: "low",
    counterparty: "Acme Cloud Technologies Inc.",
    counterpartyContact: {
      name: "Sarah Jenkins",
      email: "s.jenkins@acmecloud.io",
      role: "VP Enterprise Billing",
      phone: "+1 415 555 0192",
    },
    value: 3850000,
    currency: "KES",
    departmentId: "dept-6",
    departmentName: "Engineering & Cloud Infrastructure",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "Google Meet",
    virtualMeetingUrl: "https://meet.google.com/sla-acme-review",
    clauseReference: "Schedule C, Section 5 (Service Level Downtime Credits)",
    remedyAction: {
      type: "audit_checklist",
      label: "View Settled Rebate Audit",
    },
    attendees: [
      {
        id: "usr-06",
        name: "Tariq K. Njoroge",
        email: "t.njoroge@mkataba.ai",
        role: "Principal Cloud Architect",
        avatar: "TN",
        responseStatus: "accepted",
        isOrganizer: true,
      },
    ],
    reminders: ["Completed"],
    createdAt: "2026-09-20",
  },
  {
    id: "evt-12",
    agreementId: "agr-103",
    contractNumber: "MKT-2026-104",
    agreementTitle: "Cold-Chain Pharmaceutical Logistics & IoT Tracking Agreement",
    contractType: "Master Services Agreement (MSA)",
    title: "Horizon Health Dispute Escalation & Cold-Chain Excursion Mediation",
    description: "Formal escalation conference regarding temperature logging deviations during Q3 insulin shipments. Legal counsel negotiating liquidated damage offsets.",
    date: "2026-10-27", // Yesterday completed
    startTime: "14:30",
    endTime: "16:00",
    isAllDay: false,
    eventType: "negotiation_call",
    status: "completed",
    urgency: "high",
    counterparty: "Horizon Health Logistics",
    counterpartyContact: {
      name: "Dr. Marcus Mwangi",
      email: "m.mwangi@horizonhealth.co.ke",
      role: "Managing Director",
      phone: "+254 722 889 001",
    },
    value: 12500000,
    currency: "KES",
    departmentId: "dept-1",
    departmentName: "Legal & General Counsel",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    subsidiaryCurrency: "KES",
    location: "Arbitration Room B / Microsoft Teams",
    virtualMeetingUrl: "https://teams.microsoft.com/l/meetup-join/mediation-hzn",
    clauseReference: "Article 16.3 (Tier-2 Mediation and Dispute Escalation)",
    remedyAction: {
      type: "view_contract",
      label: "View Mediation Minutes",
    },
    attendees: [
      {
        id: "usr-01",
        name: "Amina Al-Mansoor",
        email: "amina.legal@mkataba.ai",
        role: "Head of Counsel",
        avatar: "AA",
        responseStatus: "accepted",
        isOrganizer: true,
      },
      {
        id: "usr-02",
        name: "David Ochieng",
        email: "david.procurement@mkataba.ai",
        role: "Procurement Director",
        avatar: "DO",
        responseStatus: "accepted",
      },
    ],
    reminders: ["Completed"],
    createdAt: "2026-10-18",
  },
];

/**
 * Generates valid RFC 5545 iCalendar (.ics) string for export and client download
 */
export function generateICSFeedString(events: EnterpriseCalendarMilestone[]): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const formatICSDate = (dateStr: string, timeStr = "09:00", isAllDay = false): string => {
    const [year, month, day] = dateStr.split("-").map(Number);
    if (isAllDay) {
      return `${year}${pad(month)}${pad(day)}`;
    }
    const [hours, minutes] = timeStr.split(":").map(Number);
    return `${year}${pad(month)}${pad(day)}T${pad(hours)}${pad(minutes)}00Z`;
  };

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mkataba Enterprise CLM//Contract Calendar Engine v2.0//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Mkataba Enterprise Contract Milestones",
    "X-WR-TIMEZONE:Africa/Nairobi",
  ];

  for (const evt of events) {
    const uid = `${evt.id}@mkataba.ai`;
    const dtStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const dtStart = formatICSDate(evt.date, evt.startTime, evt.isAllDay);
    const dtEnd = formatICSDate(evt.date, evt.endTime || "17:00", evt.isAllDay);

    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      evt.isAllDay ? `DTSTART;VALUE=DATE:${dtStart}` : `DTSTART:${dtStart}`,
      evt.isAllDay ? `DTEND;VALUE=DATE:${dtEnd}` : `DTEND:${dtEnd}`,
      `SUMMARY:${evt.title.replace(/[,;]/g, " ")}`,
      `DESCRIPTION:${evt.description.replace(/[,;\n]/g, " ")} | Contract: ${evt.contractNumber}`,
      `LOCATION:${(evt.location || evt.virtualMeetingUrl || "Mkataba Deal Room").replace(/[,;]/g, " ")}`,
      `STATUS:${evt.status === "completed" ? "CONFIRMED" : "TENTATIVE"}`,
      `CATEGORIES:${evt.eventType.toUpperCase()}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/**
 * Generates direct Google Calendar Web URL for 1-click event creation
 */
export function buildGoogleCalendarUrl(evt: EnterpriseCalendarMilestone): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const cleanDate = evt.date.replace(/-/g, "");
  const [startH, startM] = (evt.startTime || "09:00").split(":");
  const [endH, endM] = (evt.endTime || "17:00").split(":");

  const datesParam = evt.isAllDay
    ? `${cleanDate}/${cleanDate}`
    : `${cleanDate}T${startH}${startM}00Z/${cleanDate}T${endH}${endM}00Z`;

  const details = encodeURIComponent(
    `${evt.description}\n\nContract: ${evt.contractNumber} (${evt.agreementTitle})\nCounterparty: ${evt.counterparty}\nClause: ${evt.clauseReference || "N/A"}\n\nManaged in Mkataba CLM`
  );
  const location = encodeURIComponent(evt.virtualMeetingUrl || evt.location || "Mkataba Deal Room");
  const title = encodeURIComponent(evt.title);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${datesParam}&details=${details}&location=${location}`;
}

/**
 * Generates direct Outlook Web URL
 */
export function buildOutlookWebUrl(evt: EnterpriseCalendarMilestone): string {
  const title = encodeURIComponent(evt.title);
  const body = encodeURIComponent(
    `${evt.description}\n\nContract Number: ${evt.contractNumber}\nCounterparty: ${evt.counterparty}\nValue: ${evt.currency || "KES"} ${evt.value?.toLocaleString() || "N/A"}`
  );
  const location = encodeURIComponent(evt.virtualMeetingUrl || evt.location || "Mkataba Portal");
  const startdt = encodeURIComponent(`${evt.date}T${evt.startTime}:00`);
  const enddt = encodeURIComponent(`${evt.date}T${evt.endTime}:00`);

  return `https://outlook.office.com/calendar/0/deeplink/compose?subject=${title}&body=${body}&location=${location}&startdt=${startdt}&enddt=${enddt}`;
}
