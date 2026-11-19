export interface Company {
  id: string;
  name: string;
  legalName: string;
  registrationNumber: string;
  taxPin: string;
  entityType: 'private_limited' | 'public_limited' | 'llc' | 'corporation' | 'partnership';
  website: string;
  email: string;
  phone: string;
  industry: string;
  annualRevenue: number;
  currencyCode: string;
  employeeCount: number;
  riskRating: 'low' | 'medium' | 'high' | 'critical';
  isSanctioned: boolean;
  status: 'active' | 'under_review' | 'inactive';
  city: string;
  country: string;
  registeredOffice: string;
  primaryContact: {
    name: string;
    email: string;
    title: string;
    role: string;
  };
}

export interface ContractType {
  id: string;
  name: string;
  code: string;
  description: string;
  color: string;
  standardClausesCount: number;
  templateVersion: string;
}

export interface Agreement {
  id: string;
  contractNumber: string;
  title: string;
  description: string;
  contractTypeId: string;
  contractType: string;
  status: 'draft' | 'internal_review' | 'negotiation' | 'pending_signature' | 'active' | 'expiring_soon' | 'terminated';
  counterpartyId: string;
  counterpartyName: string;
  subsidiaryId?: string;
  subsidiaryName?: string;
  department: string;
  isRestricted?: boolean; // For HR high security clearance
  effectiveDate: string;
  expirationDate: string;
  value: number;
  currency: string;
  autoRenew: boolean;
  renewalNoticeDays: number;
  riskScore: number; // 0 - 100
  riskLevel: 'low' | 'medium' | 'high';
  assignedOwner: string;
  ownerAvatar: string;
  version: string;
  governingLaw: string;
  tags: string[];
  clausesSummary: {
    liabilityCap: string;
    indemnity: string;
    terminationNotice: string;
    paymentTerms: string;
  };
}

export interface CalendarMilestone {
  id: string;
  agreementId?: string;
  agreementTitle?: string;
  title: string;
  description: string;
  date: string;
  startAt: string;
  endAt: string;
  eventType: 'renewal_deadline' | 'payment_due' | 'signature_expiry' | 'legal_review' | 'compliance_audit';
  status: 'scheduled' | 'completed' | 'urgent';
  counterparty: string;
  value?: number;
  currency?: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  citations?: {
    clause: string;
    section: string;
    document: string;
  }[];
  suggestedAction?: {
    label: string;
    action: string;
  };
}

export interface OCRParsedDocument {
  id: string;
  serialNumber: string;
  fileName: string;
  fileSize: string;
  pageCount: number;
  ocrConfidence: number; // e.g. 99.4
  parsedAt: string;
  tamperHash: string;
  documentType: string;
  extractedFields: {
    name: string;
    value: string;
    page: number;
    confidence: number;
    coordinates: { x1: number; y1: number; x2: number; y2: number };
  }[];
  rawTextPreview: string;
  status: 'completed' | 'parsing' | 'review_required';
}

export interface ESignEnvelope {
  id: string;
  title: string;
  documentName: string;
  signingMode: 'sequential' | 'parallel';
  status: 'draft' | 'out_for_signature' | 'partially_signed' | 'completed';
  createdAt: string;
  expiresAt: string;
  signers: {
    id: string;
    name: string;
    email: string;
    role: string;
    order: number;
    status: 'signed' | 'viewed' | 'pending';
    signedAt?: string;
  }[];
}

export interface CollaborativeDraft {
  id: string;
  title: string;
  contractType: string;
  department: string;
  updatedAt: string;
  version: string;
  author: string;
  contributors: string[];
  status: 'editing' | 'internal_review' | 'ready_for_signing';
  content: string;
  sectionsCount: number;
  redlinesCount: number;
}

export interface TrademarkRecord {
  id: string;
  markName: string;
  markType: 'wordmark' | 'figurative_logo' | 'combined' | 'service_mark';
  registrationNumber: string;
  applicationNumber: string;
  jurisdiction: string;
  niceClasses: string[];
  filingDate: string;
  registrationDate: string;
  renewalDate: string;
  daysToRenewal: number;
  status: 'registered' | 'pending_examination' | 'renewed';
  attorneyOfRecord: string;
}

export const MOCK_COMPANIES: Company[] = [
  {
    id: 'comp-1',
    name: 'Acme Cloud Technologies',
    legalName: 'Acme Cloud Technologies International Ltd.',
    registrationNumber: 'CPR/2021/89412',
    taxPin: 'P051892147M',
    entityType: 'corporation',
    website: 'https://acmecloud.tech',
    email: 'legal@acmecloud.tech',
    phone: '+1 (415) 890-2144',
    industry: 'Enterprise Software & Cloud Infra',
    annualRevenue: 15600000000,
    currencyCode: 'KES',
    employeeCount: 850,
    riskRating: 'low',
    isSanctioned: false,
    status: 'active',
    city: 'San Francisco',
    country: 'United States',
    registeredOffice: '500 Howard Street, Suite 400, San Francisco, CA',
    primaryContact: {
      name: 'Sarah Chen, Esq.',
      email: 's.chen@acmecloud.tech',
      title: 'VP & Deputy General Counsel',
      role: 'Authorized Signatory',
    },
  },
  {
    id: 'comp-2',
    name: 'Safaricom Telecommunications',
    legalName: 'Safaricom PLC',
    registrationNumber: 'CPR/1997/00234',
    taxPin: 'P000607008X',
    entityType: 'public_limited',
    website: 'https://safaricom.co.ke',
    email: 'procurement-legal@safaricom.co.ke',
    phone: '+254 722 000 000',
    industry: 'Telecommunications & Fintech',
    annualRevenue: 360000000000,
    currencyCode: 'KES',
    employeeCount: 6200,
    riskRating: 'low',
    isSanctioned: false,
    status: 'active',
    city: 'Nairobi',
    country: 'Kenya',
    registeredOffice: 'Safaricom HQ, Waiyaki Way, Westlands, Nairobi',
    primaryContact: {
      name: 'Kiprono Rotich',
      email: 'krotich@safaricom.co.ke',
      title: 'Head of Enterprise Procurement Legal',
      role: 'Legal Liaison',
    },
  },
  {
    id: 'comp-3',
    name: 'Horizon Health Logistics',
    legalName: 'Horizon Healthcare Supply Chains Inc.',
    registrationNumber: 'DE-LLC-789214',
    taxPin: 'EIN-84-3329104',
    entityType: 'llc',
    website: 'https://horizonhealth.io',
    email: 'contracts@horizonhealth.io',
    phone: '+1 (312) 554-9021',
    industry: 'Pharmaceuticals & Medical Devices',
    annualRevenue: 45000000,
    currencyCode: 'USD',
    employeeCount: 310,
    riskRating: 'medium',
    isSanctioned: false,
    status: 'active',
    city: 'Chicago',
    country: 'United States',
    registeredOffice: '233 S Wacker Dr, Floor 38, Chicago, IL',
    primaryContact: {
      name: 'Dr. Marcus Vance',
      email: 'm.vance@horizonhealth.io',
      title: 'Chief Compliance Officer',
      role: 'Signatory',
    },
  },
  {
    id: 'comp-4',
    name: 'Apex Data Networks',
    legalName: 'Apex Data Networks Europe B.V.',
    registrationNumber: 'NL-KVK-88219401',
    taxPin: 'NL88219401B01',
    entityType: 'private_limited',
    website: 'https://apexnetworks.eu',
    email: 'compliance@apexnetworks.eu',
    phone: '+31 20 892 4100',
    industry: 'Data Infrastructure & Fiber',
    annualRevenue: 64000000,
    currencyCode: 'EUR',
    employeeCount: 420,
    riskRating: 'high',
    isSanctioned: false,
    status: 'under_review',
    city: 'Amsterdam',
    country: 'Netherlands',
    registeredOffice: 'Keizersgracht 421, 1016 EK Amsterdam',
    primaryContact: {
      name: 'Frederik van Dijk',
      email: 'f.vandijk@apexnetworks.eu',
      title: 'Managing Director EMEA',
      role: 'Contract Principal',
    },
  },
  {
    id: 'comp-5',
    name: 'NovaTech Financial Systems',
    legalName: 'NovaTech Capital Solutions Limited',
    registrationNumber: 'UK-09941829',
    taxPin: 'GB-994-1829-50',
    entityType: 'corporation',
    website: 'https://novatechfin.com',
    email: 'legal-notices@novatechfin.com',
    phone: '+44 20 7946 0912',
    industry: 'Fintech & Automated Clearing',
    annualRevenue: 98000000,
    currencyCode: 'GBP',
    employeeCount: 540,
    riskRating: 'low',
    isSanctioned: false,
    status: 'active',
    city: 'London',
    country: 'United Kingdom',
    registeredOffice: '1 Canada Square, Canary Wharf, London E14 5AA',
    primaryContact: {
      name: 'Eleanor Sterling',
      email: 'e.sterling@novatechfin.com',
      title: 'Partner, Financial Legal Affairs',
      role: 'Executive Signer',
    },
  },
];

export const MOCK_CONTRACT_TYPES: ContractType[] = [
  { id: 'type-1', name: 'Master Services Agreement (MSA)', code: 'MSA', description: 'Governs baseline commercial and legal terms for ongoing client relationships', color: 'var(--teal)', standardClausesCount: 24, templateVersion: 'v3.2' },
  { id: 'type-2', name: 'Statement of Work (SOW)', code: 'SOW', description: 'Defines project-specific deliverables, milestones, payment schedules and SLAs', color: 'var(--turquoise)', standardClausesCount: 16, templateVersion: 'v2.1' },
  { id: 'type-3', name: 'Non-Disclosure Agreement (NDA)', code: 'NDA', description: 'Protects proprietary trade secrets, intellectual property and confidential data', color: 'var(--warning)', standardClausesCount: 12, templateVersion: 'v4.0' },
  { id: 'type-4', name: 'Data Processing Addendum (DPA)', code: 'DPA', description: 'Mandatory GDPR/DPA regulatory framework for handling customer personal data', color: 'var(--energy)', standardClausesCount: 18, templateVersion: 'v2.8' },
  { id: 'type-5', name: 'Service Level Agreement (SLA)', code: 'SLA', description: 'Outlines uptime guarantees, latency thresholds, support tiers and penalty rebates', color: 'var(--primary)', standardClausesCount: 14, templateVersion: 'v1.9' },
  { id: 'type-6', name: 'Executive Employment & IP Assignment', code: 'EMP', description: 'Confidential employment contracts with strict trade secret and non-solicitation clauses', color: 'var(--destructive)', standardClausesCount: 22, templateVersion: 'v5.0' },
];

export const MOCK_AGREEMENTS: Agreement[] = [
  {
    id: 'agr-101',
    contractNumber: 'MKT-2026-089',
    title: 'Enterprise Multi-Region Cloud Infrastructure MSA',
    description: 'Master service provision agreement for high-availability distributed cloud clusters and database replication.',
    contractTypeId: 'type-1',
    contractType: 'Master Services Agreement (MSA)',
    status: 'active',
    counterpartyId: 'comp-1',
    counterpartyName: 'Acme Cloud Technologies',
    department: 'Procurement',
    effectiveDate: '2025-11-01',
    expirationDate: '2026-11-01',
    value: 188500000,
    currency: 'KES',
    autoRenew: true,
    renewalNoticeDays: 60,
    riskScore: 22,
    riskLevel: 'low',
    assignedOwner: 'Amina Al-Mansoor',
    ownerAvatar: 'AA',
    version: 'v2.4',
    governingLaw: 'State of California, USA',
    tags: ['Cloud', 'High Value', 'Tier-1'],
    clausesSummary: {
      liabilityCap: '12 months fees paid (KES 188.5M cap)',
      indemnity: 'Standard mutual IP indemnity with carve-outs for gross negligence',
      terminationNotice: '60 days prior written notice',
      paymentTerms: 'Net 30 days via Electronic Funds Transfer',
    },
  },
  {
    id: 'agr-102',
    contractNumber: 'MKT-2026-092',
    title: 'Fintech Core Gateway Integration & Payment Processing SOW',
    description: 'SOW for implementation of automated mobile money disbursement APIs and merchant reconciliation engines.',
    contractTypeId: 'type-2',
    contractType: 'Statement of Work (SOW)',
    status: 'pending_signature',
    counterpartyId: 'comp-2',
    counterpartyName: 'Safaricom Telecommunications',
    department: 'Finance',
    effectiveDate: '2026-04-01',
    expirationDate: '2027-03-31',
    value: 106600000,
    currency: 'KES',
    autoRenew: false,
    renewalNoticeDays: 30,
    riskScore: 35,
    riskLevel: 'low',
    assignedOwner: 'David Omondi',
    ownerAvatar: 'DO',
    version: 'v1.2',
    governingLaw: 'Laws of Kenya (High Court Commercial Division)',
    tags: ['Fintech', 'SOW', 'M-PESA'],
    clausesSummary: {
      liabilityCap: 'Capped at aggregate fees paid under this specific SOW',
      indemnity: 'Full regulatory compliance indemnity for Central Bank of Kenya directives',
      terminationNotice: '30 days for convenience with prorated milestone refund',
      paymentTerms: 'Milestone-based (20% signing, 40% UAT, 40% production release)',
    },
  },
  {
    id: 'agr-103',
    contractNumber: 'MKT-2026-104',
    title: 'Cold-Chain Pharmaceutical Logistics & IoT Tracking Agreement',
    description: 'Global supply chain vendor contract for temperature-controlled shipping and real-time sensor monitoring.',
    contractTypeId: 'type-1',
    contractType: 'Master Services Agreement (MSA)',
    status: 'expiring_soon',
    counterpartyId: 'comp-3',
    counterpartyName: 'Horizon Health Logistics',
    department: 'Procurement',
    effectiveDate: '2025-05-15',
    expirationDate: '2026-05-15',
    value: 83200000,
    currency: 'KES',
    autoRenew: true,
    renewalNoticeDays: 30,
    riskScore: 68,
    riskLevel: 'medium',
    assignedOwner: 'Elena Rostova',
    ownerAvatar: 'ER',
    version: 'v3.0',
    governingLaw: 'State of Delaware, USA',
    tags: ['Healthcare', 'Cold-Chain', 'Critical Renewal'],
    clausesSummary: {
      liabilityCap: 'KES 65,000,000 per shipment loss, max KES 260M aggregate',
      indemnity: 'Spoilage liability indemnification required',
      terminationNotice: '30 days prior to annual anniversary date',
      paymentTerms: 'Net 45 days',
    },
  },
  {
    id: 'agr-104',
    contractNumber: 'MKT-2026-118',
    title: 'Cross-Border Dark Fiber & Subsea Bandwidth Lease',
    description: '20-year Indefeasible Right of Use (IRU) and high-throughput optical transport lease.',
    contractTypeId: 'type-5',
    contractType: 'Service Level Agreement (SLA)',
    status: 'negotiation',
    counterpartyId: 'comp-4',
    counterpartyName: 'Apex Data Networks',
    department: 'Legal',
    effectiveDate: '2026-06-01',
    expirationDate: '2036-06-01',
    value: 299000000,
    currency: 'KES',
    autoRenew: false,
    renewalNoticeDays: 90,
    riskScore: 84,
    riskLevel: 'high',
    assignedOwner: 'Marcus Sterling',
    ownerAvatar: 'MS',
    version: 'v2.0-Redline',
    governingLaw: 'Kingdom of the Netherlands (Amsterdam District Court)',
    tags: ['Infrastructure', 'High Risk', 'Unlimited Liability Flag'],
    clausesSummary: {
      liabilityCap: 'WARNING: Section 14.2 currently proposes unlimited indirect damages for fiber cuts',
      indemnity: 'Unilateral counterparty indemnity without reciprocal indemnification',
      terminationNotice: '90 days with liquidated damages penalty',
      paymentTerms: 'Quarterly in advance',
    },
  },
  {
    id: 'agr-108-hr',
    contractNumber: 'MKT-HR-2026-004',
    title: 'Senior VP & Chief Engineering Officer Employment Agreement',
    description: 'Confidential executive employment contract containing equity acceleration, restrictive covenants, and trade secret clauses.',
    contractTypeId: 'type-6',
    contractType: 'Executive Employment & IP Assignment',
    status: 'active',
    counterpartyId: 'comp-1',
    counterpartyName: 'Internal Executive Personnel',
    department: 'Human Resources',
    isRestricted: true, // HIGHLY RESTRICTED HR CONTRACT
    effectiveDate: '2026-01-01',
    expirationDate: '2029-01-01',
    value: 24000000,
    currency: 'KES',
    autoRenew: true,
    renewalNoticeDays: 90,
    riskScore: 14,
    riskLevel: 'low',
    assignedOwner: 'Beatrice Vance (HR VP)',
    ownerAvatar: 'BV',
    version: 'v1.0-Confidential',
    governingLaw: 'Laws of Kenya (Employment Act 2007)',
    tags: ['HR Restricted', 'Confidential', 'Level 4 Clearance'],
    clausesSummary: {
      liabilityCap: 'Statutory executive severance indemnity',
      indemnity: 'Full corporate D&O officer indemnification coverage',
      terminationNotice: '90 days written executive notice',
      paymentTerms: 'Monthly executive payroll with performance equity',
    },
  },
];

export const MOCK_OCR_PARSED_DOCS: OCRParsedDocument[] = [
  {
    id: 'ocr-1',
    serialNumber: 'MKT-2026-OCR-9042',
    fileName: 'Apex-Data-Networks-FiberLease-Draft-v2.pdf',
    fileSize: '4.8 MB',
    pageCount: 38,
    ocrConfidence: 99.4,
    parsedAt: '2026-04-20 14:32 UTC',
    tamperHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    documentType: 'Service Level Agreement (SLA)',
    status: 'completed',
    extractedFields: [
      { name: 'Governing Law', value: 'Kingdom of the Netherlands (Amsterdam District Court)', page: 34, confidence: 0.998, coordinates: { x1: 72, y1: 420, x2: 540, y2: 450 } },
      { name: 'Liability Cap', value: 'Uncapped consequential damages (Section 14.2 flagged)', page: 22, confidence: 0.985, coordinates: { x1: 72, y1: 310, x2: 540, y2: 380 } },
      { name: 'Renewal Notice Window', value: '90 Days prior written notice via registered courier', page: 8, confidence: 0.992, coordinates: { x1: 72, y1: 180, x2: 540, y2: 215 } },
      { name: 'Total Contract Value', value: '€2,300,000 EUR (Quarterly advance installments)', page: 14, confidence: 0.996, coordinates: { x1: 72, y1: 510, x2: 540, y2: 540 } },
    ],
    rawTextPreview: 'THIS INDEFEASIBLE RIGHT OF USE LEASE AGREEMENT (the "Agreement") is entered into as of June 1, 2026, by and between APEX DATA NETWORKS EUROPE B.V. and MKATABA ENTERPRISE SYSTEMS...',
  },
  {
    id: 'ocr-2',
    serialNumber: 'MKT-2026-OCR-8114',
    fileName: 'Safaricom-Fintech-Integration-SOW-Final.pdf',
    fileSize: '2.4 MB',
    pageCount: 16,
    ocrConfidence: 99.8,
    parsedAt: '2026-04-18 09:15 UTC',
    tamperHash: '8f3c7b2e1a90d4023b18e7c10427ae41e4649b934ca495991b7852b855112233',
    documentType: 'Statement of Work (SOW)',
    status: 'completed',
    extractedFields: [
      { name: 'Governing Law', value: 'Laws of Kenya (High Court Commercial Division)', page: 15, confidence: 0.999, coordinates: { x1: 72, y1: 440, x2: 540, y2: 465 } },
      { name: 'Total Fee Schedule', value: 'KES 106,600,000 (3 Milestone installments)', page: 7, confidence: 0.997, coordinates: { x1: 72, y1: 220, x2: 540, y2: 260 } },
      { name: 'Termination for Convenience', value: '30 Days written notice with prorated UAT refund', page: 11, confidence: 0.994, coordinates: { x1: 72, y1: 340, x2: 540, y2: 375 } },
    ],
    rawTextPreview: 'STATEMENT OF WORK #092 UNDER MASTER SERVICES AGREEMENT. Customer: Safaricom PLC. Service Provider: Mkataba Technology Labs...',
  },
];

export const MOCK_ESIGN_ENVELOPES: ESignEnvelope[] = [
  {
    id: 'env-1',
    title: 'Fintech Core Gateway SOW Execution Envelope',
    documentName: 'MKT-2026-092-Safaricom-SOW.pdf',
    signingMode: 'sequential', // Sequential signing order
    status: 'out_for_signature',
    createdAt: '2026-04-16',
    expiresAt: '2026-04-30',
    signers: [
      { id: 'sgn-1', name: 'David Omondi', email: 'd.omondi@mkataba.ai', role: 'Internal Legal Counsel', order: 1, status: 'signed', signedAt: '2026-04-17 11:20 UTC' },
      { id: 'sgn-2', name: 'Amina Al-Mansoor', email: 'a.mansoor@mkataba.ai', role: 'Chief Legal Counsel', order: 2, status: 'signed', signedAt: '2026-04-18 08:45 UTC' },
      { id: 'sgn-3', name: 'Kiprono Rotich', email: 'krotich@safaricom.co.ke', role: 'Counterparty Head of Legal', order: 3, status: 'pending' },
    ],
  },
  {
    id: 'env-2',
    title: 'Acme Cloud Master Services Addendum',
    documentName: 'MKT-2026-089-Addendum-C.pdf',
    signingMode: 'parallel', // Parallel / Random signing order
    status: 'partially_signed',
    createdAt: '2026-04-19',
    expiresAt: '2026-05-05',
    signers: [
      { id: 'sgn-4', name: 'Sarah Chen, Esq.', email: 's.chen@acmecloud.tech', role: 'Counterparty Deputy General Counsel', order: 1, status: 'signed', signedAt: '2026-04-21 16:10 UTC' },
      { id: 'sgn-5', name: 'Marcus Sterling', email: 'm.sterling@mkataba.ai', role: 'VP Operations', order: 1, status: 'pending' },
    ],
  },
];

export const MOCK_COLLABORATIVE_DRAFTS: CollaborativeDraft[] = [
  {
    id: 'drf-1',
    title: 'Global Vendor Software Licensing Agreement 2026',
    contractType: 'Master Services Agreement (MSA)',
    department: 'Procurement',
    updatedAt: '12 mins ago',
    version: 'v2.1',
    author: 'Amina Al-Mansoor',
    contributors: ['Amina Al-Mansoor', 'David Omondi', 'Sarah Chen'],
    status: 'editing',
    content: '1. SCOPE OF SERVICES. Provider grants Customer a non-exclusive, multi-region commercial license to deploy the cloud software nodes across AWS and Azure tenant accounts...',
    sectionsCount: 14,
    redlinesCount: 6,
  },
  {
    id: 'drf-2',
    title: 'Cross-Border Telecom Interconnect Agreement',
    contractType: 'Service Level Agreement (SLA)',
    department: 'Legal',
    updatedAt: '2 hours ago',
    version: 'v1.4',
    author: 'David Omondi',
    contributors: ['David Omondi', 'Frederik van Dijk'],
    status: 'internal_review',
    content: '1. SERVICE COMMITMENT. Provider warrants 99.995% network availability across the terrestrial fiber link connecting Mombasa landing station to Nairobi data center...',
    sectionsCount: 18,
    redlinesCount: 3,
  },
];

export const MOCK_TRADEMARKS: TrademarkRecord[] = [
  {
    id: 'tm-1',
    markName: 'MKATABA',
    markType: 'wordmark',
    registrationNumber: 'KE/T/2021/104892',
    applicationNumber: 'KE/APP/2021/8941',
    jurisdiction: 'Kenya (KIPI)',
    niceClasses: ['Class 9 (Computer software for contract management)', 'Class 42 (Software as a Service)'],
    filingDate: '2021-03-15',
    registrationDate: '2021-09-20',
    renewalDate: '2031-09-20',
    daysToRenewal: 1975,
    status: 'registered',
    attorneyOfRecord: 'Hamilton Harrison & Mathews Advocates',
  },
  {
    id: 'tm-2',
    markName: 'MKATABA CLOUD INTELLIGENCE',
    markType: 'combined',
    registrationNumber: 'US-REG-6892401',
    applicationNumber: 'US-APP-9081294',
    jurisdiction: 'United States (USPTO)',
    niceClasses: ['Class 42 (Cloud computing legal tech & vector AI copilots)'],
    filingDate: '2022-01-10',
    registrationDate: '2022-11-15',
    renewalDate: '2032-11-15',
    daysToRenewal: 2398,
    status: 'registered',
    attorneyOfRecord: 'Wilson Sonsini Goodrich & Rosati',
  },
  {
    id: 'tm-3',
    markName: 'APEXCORE FIBER',
    markType: 'service_mark',
    registrationNumber: 'EUIPO-018491024',
    applicationNumber: 'EUIPO-APP-2022-441',
    jurisdiction: 'European Union (EUIPO)',
    niceClasses: ['Class 38 (Telecommunications & bandwidth transmission)'],
    filingDate: '2022-06-01',
    registrationDate: '2023-01-14',
    renewalDate: '2033-01-14',
    daysToRenewal: 2456,
    status: 'registered',
    attorneyOfRecord: 'De Brauw Blackstone Westbroek N.V.',
  },
];

export const MOCK_CALENDAR_EVENTS: CalendarMilestone[] = [
  {
    id: 'evt-1',
    agreementId: 'agr-103',
    agreementTitle: 'Cold-Chain Pharmaceutical Logistics & IoT Tracking Agreement',
    title: 'Horizon Health 30-Day Auto-Renewal Cutoff Deadline',
    description: 'Mandatory contractual cutoff window. Non-renewal notice must be dispatched in writing by this date to prevent automatic 12-month lock-in.',
    date: '2026-04-15',
    startAt: '2026-04-15T09:00:00Z',
    endAt: '2026-04-15T17:00:00Z',
    eventType: 'renewal_deadline',
    status: 'urgent',
    counterparty: 'Horizon Health Logistics',
    value: 83200000,
    currency: 'KES',
  },
  {
    id: 'evt-2',
    agreementId: 'agr-102',
    agreementTitle: 'Fintech Core Gateway Integration & Payment Processing SOW',
    title: 'Safaricom Exec Sign-off & Counterparty Signature Deadline',
    description: 'Board approval window closes. Final e-sign required from Safaricom Head of Procurement Legal.',
    date: '2026-04-18',
    startAt: '2026-04-18T10:00:00Z',
    endAt: '2026-04-18T12:00:00Z',
    eventType: 'signature_expiry',
    status: 'urgent',
    counterparty: 'Safaricom Telecommunications',
    value: 106600000,
    currency: 'KES',
  },
  {
    id: 'evt-3',
    agreementId: 'agr-101',
    agreementTitle: 'Enterprise Multi-Region Cloud Infrastructure MSA',
    title: 'Q2 Cloud Infrastructure Milestone Payment (KES 47,125,000)',
    description: 'Quarterly cloud service fee installment due under Acme Cloud MSA schedule B.',
    date: '2026-04-25',
    startAt: '2026-04-25T08:00:00Z',
    endAt: '2026-04-25T18:00:00Z',
    eventType: 'payment_due',
    status: 'scheduled',
    counterparty: 'Acme Cloud Technologies',
    value: 47125000,
    currency: 'KES',
  },
];

export const MOCK_AI_CONVERSATION: AIChatMessage[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    content: "Welcome to **Mkataba AI Copilot**. I have continuously indexed all contracts across your portfolio with pgvector HNSW embeddings.\n\nYou can ask me to analyze clause deviations, detect high-risk liabilities, draft compliant amendments, or audit 7-year document retention schedules.",
    timestamp: '08:30 AM',
  },
  {
    id: 'msg-2',
    role: 'user',
    content: "Can you analyze the liability and indemnification risk on the pending Apex Data Networks contract (MKT-2026-118)?",
    timestamp: '08:32 AM',
  },
  {
    id: 'msg-3',
    role: 'assistant',
    content: "### 🚨 High Risk Alert: Apex Data Networks (MKT-2026-118)\n\nUpon reviewing **Section 14.2 (Limitation of Liability)** against your standard corporate playbook:\n\n1. **Unlimited Consequential Damages**: The current draft explicitly *carves out* lost profits, downtime, and indirect losses from the liability cap. In fiber optic transit agreements, this creates uncapped exposure if a cable disruption occurs.\n2. **Unilateral Indemnity**: Section 16.1 requires Mkataba to indemnify Apex against third-party network claims with zero reciprocal protection for our systems.\n3. **Recommendation**: Replace Section 14.2 with our standard *Bilateral 12-Month Trailing Fee Cap* and inject an express exclusion for consequential damages.",
    timestamp: '08:33 AM',
    citations: [
      { document: 'MKT-2026-118-Draft.docx', section: 'Section 14.2', clause: 'Limitation of Liability & Damages' },
      { document: 'MKT-2026-118-Draft.docx', section: 'Section 16.1', clause: 'Third-Party Indemnification' },
      { document: 'Corporate Legal Playbook 2026.pdf', section: 'Standard Terms §3.4', clause: 'Mutual Liability Super-Cap' },
    ],
    suggestedAction: {
      label: 'Insert Standard Mutual Liability Clause',
      action: 'apply_redline_section_14',
    },
  },
];

export const MOCK_OVERVIEW_METRICS = {
  totalActiveContracts: 148,
  contractsGrowthQuarter: 12.4,
  totalContractValue: 42850000,
  tcvGrowthQuarter: 18.2,
  pendingSignatures: 9,
  urgentRenewals30Days: 4,
  criticalRiskAgreements: 3,
  averageCycleTimeDays: 4.2,
  cycleTimeReduction: 64,
  monthlyInflow: [
    { month: 'Nov', active: 110, newDrafts: 18, valueMillion: 28.5 },
    { month: 'Dec', active: 122, newDrafts: 24, valueMillion: 32.1 },
    { month: 'Jan', active: 130, newDrafts: 19, valueMillion: 35.8 },
    { month: 'Feb', active: 138, newDrafts: 26, valueMillion: 38.4 },
    { month: 'Mar', active: 142, newDrafts: 22, valueMillion: 40.2 },
    { month: 'Apr', active: 148, newDrafts: 29, valueMillion: 42.85 },
  ],
  categoryBreakdown: [
    { name: 'Master Services (MSA)', value: 48, fill: 'var(--chart-1)' },
    { name: 'Statements of Work (SOW)', value: 34, fill: 'var(--chart-2)' },
    { name: 'Vendor Licenses & SLA', value: 28, fill: 'var(--chart-3)' },
    { name: 'Data Processing (DPA)', value: 22, fill: 'var(--chart-4)' },
    { name: 'NDAs & Confidentiality', value: 16, fill: 'var(--chart-5)' },
  ],
  riskDistribution: [
    { name: 'Low Risk', count: 114, percentage: 77, color: 'var(--teal)' },
    { name: 'Medium Risk', count: 28, percentage: 19, color: 'var(--warning)' },
    { name: 'Critical / High Risk', count: 6, percentage: 4, color: 'var(--destructive)' },
  ],
};

export interface MockFormField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'currency' | 'select' | 'date' | 'checkbox' | 'file';
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  defaultValue?: string | number | boolean;
  helpText?: string;
  step: number;
}

export interface MockFormDefinition {
  id: string;
  title: string;
  slug: string;
  category: 'procurement' | 'hr_employment' | 'sales_deal_desk' | 'vendor_onboarding' | 'healthcare' | 'construction';
  department: string;
  description: string;
  requiresSignature: boolean;
  signatureDeclaration: string;
  fields: MockFormField[];
  estimatedTime: string;
  targetContractType: string;
  industry: string;
}

export interface MockFormSubmission {
  id: string;
  submissionNumber: string;
  formId: string;
  formTitle: string;
  department: string;
  submittedBy: string;
  submitterEmail: string;
  submitterTitle: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'converted_to_contract';
  submittedAt: string;
  amount?: number;
  currency?: string;
  counterpartyName: string;
  answers: Record<string, any>;
  signatureData?: string;
  signatureType?: 'drawn' | 'typed';
  signedAt?: string;
  tamperHash: string;
  generatedAgreementId?: string;
  generatedContractNumber?: string;
}

export const MOCK_FORMS: MockFormDefinition[] = [
  {
    id: 'form-1',
    title: 'Capex Equipment & Vendor Purchase Requisition',
    slug: 'procurement-capex-requisition',
    category: 'procurement',
    department: 'Procurement & Sourcing',
    industry: 'Universal / Technology',
    description: 'Standard departmental intake for capital expenditures, hardware acquisitions, and major vendor service engagements requiring finance and legal signoff.',
    requiresSignature: true,
    signatureDeclaration: 'I hereby certify that I am the authorized Department Head or designated budget holder, that this capital spend is budgeted for the current fiscal quarter, and that competitive vendor quotes have been verified.',
    estimatedTime: '4 mins',
    targetContractType: 'Master Services Agreement (MSA)',
    fields: [
      { id: 'f-1', name: 'vendor_name', label: 'Proposed Vendor / Counterparty Name', type: 'text', placeholder: 'e.g. Cisco Systems East Africa Ltd', required: true, step: 1 },
      { id: 'f-2', name: 'vendor_tax_pin', label: 'Vendor Statutory Tax PIN / Registration Number', type: 'text', placeholder: 'e.g. P051294821Z / KRA PIN', required: true, step: 1 },
      { id: 'f-3', name: 'requisition_title', label: 'Requisition Project Name', type: 'text', placeholder: 'e.g. Tier-3 Data Center Core Switch Upgrade', required: true, step: 1 },
      { id: 'f-4', name: 'estimated_spend', label: 'Total Requisition Spend Value', type: 'currency', placeholder: '19500000', defaultValue: 19500000, required: true, step: 2, helpText: 'Amounts exceeding KES 6,500,000 automatically route to VP of Procurement and CFO.' },
      { id: 'f-5', name: 'currency', label: 'Transaction Currency', type: 'select', defaultValue: 'KES', options: [{ label: 'KES (KSh)', value: 'KES' }, { label: 'USD ($)', value: 'USD' }, { label: 'EUR (€)', value: 'EUR' }, { label: 'GBP (£)', value: 'GBP' }], required: true, step: 2 },
      { id: 'f-6', name: 'budget_code', label: 'Internal GL / Cost Center Budget Code', type: 'text', placeholder: 'e.g. CAPEX-IT-2026-Q2', defaultValue: 'CAPEX-ENG-4410', required: true, step: 2 },
      { id: 'f-7', name: 'business_justification', label: 'Commercial Need & ROI Justification', type: 'textarea', placeholder: 'Explain the operational imperative, expected lifespan, and deliverables...', required: true, step: 2 },
      { id: 'f-8', name: 'delivery_target_date', label: 'Target Completion / Delivery Date', type: 'date', defaultValue: '2026-06-30', required: true, step: 3 },
      { id: 'f-9', name: 'has_data_handling', label: 'Will this vendor handle or access sensitive customer/employee data?', type: 'checkbox', defaultValue: false, step: 3, helpText: 'Checking this adds mandatory InfoSec DPA and Security Annex to the drafted contract.' },
      { id: 'f-10', name: 'warranty_months', label: 'Required Hardware/Service Warranty Period (Months)', type: 'select', defaultValue: '36', options: [{ label: '12 Months', value: '12' }, { label: '24 Months', value: '24' }, { label: '36 Months', value: '36' }, { label: '60 Months', value: '60' }], step: 3 },
    ],
  },
  {
    id: 'form-2',
    title: 'Executive & Key Personnel Employment Requisition',
    slug: 'hr-executive-employment-requisition',
    category: 'hr_employment',
    department: 'Human Resources',
    industry: 'Universal / Corporate',
    description: 'Restricted intake form used by hiring executives and HR department heads to initiate executive employment contracts, non-competes, and IP assignment schedules.',
    requiresSignature: true,
    signatureDeclaration: 'I confirm that this candidate has successfully passed background clearance, that the compensation package aligns with approved band grading, and I authorize drafting the formal employment covenant.',
    estimatedTime: '3 mins',
    targetContractType: 'Employment Agreement',
    fields: [
      { id: 'f-11', name: 'candidate_full_name', label: 'Candidate Full Legal Name', type: 'text', placeholder: 'e.g. Dr. Kiptoo Sang', required: true, step: 1 },
      { id: 'f-12', name: 'candidate_id_passport', label: 'National ID / Passport Number', type: 'text', placeholder: 'e.g. A29810482', required: true, step: 1 },
      { id: 'f-13', name: 'job_title', label: 'Designated Corporate Position', type: 'text', placeholder: 'e.g. VP of Artificial Intelligence Engineering', required: true, step: 1 },
      { id: 'f-14', name: 'annual_base_salary', label: 'Annual Base Compensation (KES)', type: 'currency', placeholder: '24000000', defaultValue: 24000000, required: true, step: 2 },
      { id: 'f-15', name: 'employment_type', label: 'Employment Classification', type: 'select', defaultValue: 'full_time', options: [{ label: 'Full Time Permanent', value: 'full_time' }, { label: 'Fixed Term Executive (3 Years)', value: 'fixed_term' }, { label: 'Special Strategic Advisor', value: 'advisor' }], required: true, step: 2 },
      { id: 'f-16', name: 'non_compete_duration', label: 'Post-Employment Non-Compete Period (Months)', type: 'select', defaultValue: '12', options: [{ label: '6 Months', value: '6' }, { label: '12 Months (Standard)', value: '12' }, { label: '24 Months (Key Tech)', value: '24' }], step: 3 },
      { id: 'f-17', name: 'ip_assignment_scope', label: 'Full Inventions & Intellectual Property Assignment Covenant Required?', type: 'checkbox', defaultValue: true, step: 3 },
    ],
  },
  {
    id: 'form-3',
    title: 'Healthcare Business Associate (BAA) & Clinical Trial Intake',
    slug: 'healthcare-baa-clinical-intake',
    category: 'healthcare',
    department: 'Legal & Compliance',
    industry: 'Healthcare & Life Sciences',
    description: 'Mandatory intake questionnaire for medical device suppliers, diagnostic labs, and research vendors handling Protected Health Information (PHI) under HIPAA & Data Protection Acts.',
    requiresSignature: true,
    signatureDeclaration: 'I certify that the clinical vendor has satisfied preliminary institutional review board (IRB) ethical standards and has demonstrated SOC2 Type II and HIPAA encryption safeguards.',
    estimatedTime: '5 mins',
    targetContractType: 'Business Associate Agreement (BAA)',
    fields: [
      { id: 'f-21', name: 'medical_partner', label: 'Diagnostic Lab / Hospital Partner Name', type: 'text', placeholder: 'e.g. Horizon Health Diagnostics Center', required: true, step: 1 },
      { id: 'f-22', name: 'phi_data_types', label: 'Categories of Health Data Processed', type: 'select', defaultValue: 'clinical_records', options: [{ label: 'Clinical Electronic Health Records (EHR)', value: 'clinical_records' }, { label: 'Genomic Sequencing & Lab Results', value: 'genomic_data' }, { label: 'De-identified Telehealth Telemetry', value: 'telehealth' }], required: true, step: 1 },
      { id: 'f-23', name: 'irb_protocol_id', label: 'Institutional Review Board (IRB) Protocol ID', type: 'text', placeholder: 'e.g. IRB-2026-MED-891', defaultValue: 'IRB-2026-HZN-04', required: true, step: 2 },
      { id: 'f-24', name: 'breach_notification_sla', label: 'Data Breach Notification Window (Hours)', type: 'select', defaultValue: '24', options: [{ label: '24 Hours (Immediate Escalation)', value: '24' }, { label: '48 Hours', value: '48' }, { label: '72 Hours (HIPAA Statutory)', value: '72' }], step: 3 },
      { id: 'f-25', name: 'audit_rights', label: 'Grant Unrestricted Annual On-Site Inspection & Security Audit Rights?', type: 'checkbox', defaultValue: true, step: 3 },
    ],
  },
  {
    id: 'form-4',
    title: 'Construction Subcontractor Milestone & Retentions Agreement',
    slug: 'construction-subcontractor-milestone',
    category: 'construction',
    department: 'Procurement & Sourcing',
    industry: 'Construction & Infrastructure',
    description: 'Intake form for civil engineering and structural building subcontractors governing retention monies (FIDIC/AIA format), defect liability periods, and stage payments.',
    requiresSignature: true,
    signatureDeclaration: 'I confirm that the structural engineering plans, site safety certifications (OSHA), and performance bonds have been logged and verified by the Lead Project Architect.',
    estimatedTime: '4 mins',
    targetContractType: 'Subcontractor Master Agreement',
    fields: [
      { id: 'f-31', name: 'subcontractor_name', label: 'General Contractor / Subcontractor Entity', type: 'text', placeholder: 'e.g. Apex Structural Builders Engineering Ltd', required: true, step: 1 },
      { id: 'f-32', name: 'project_site', label: 'Construction Project Location / Site Plot #', type: 'text', placeholder: 'e.g. Mirage Towers Phase II - Plot 14/B Nairobi', required: true, step: 1 },
      { id: 'f-33', name: 'contract_sum', label: 'Total Construction Milestone Sum (KES)', type: 'currency', placeholder: '58500000', defaultValue: 58500000, required: true, step: 2 },
      { id: 'f-34', name: 'retention_percentage', label: 'Defects Retention Monies Percentage', type: 'select', defaultValue: '5', options: [{ label: '5% Retention (Standard FIDIC)', value: '5' }, { label: '10% Retention (Complex Civil Works)', value: '10' }], required: true, step: 2 },
      { id: 'f-35', name: 'defects_liability_months', label: 'Defects Liability Warranty Period', type: 'select', defaultValue: '12', options: [{ label: '12 Months post-practical completion', value: '12' }, { label: '24 Months', value: '24' }], step: 3 },
      { id: 'f-36', name: 'lien_waiver_required', label: 'Require Unconditional Mechanic Lien Waiver with each Payment Application?', type: 'checkbox', defaultValue: true, step: 3 },
    ],
  },
];

export const MOCK_FORM_SUBMISSIONS: MockFormSubmission[] = [
  {
    id: 'sub-101',
    submissionNumber: 'REQ-2026-0042',
    formId: 'form-1',
    formTitle: 'Capex Equipment & Vendor Purchase Requisition',
    department: 'Procurement & Sourcing',
    submittedBy: 'David Omondi',
    submitterEmail: 'd.omondi@mkataba.ai',
    submitterTitle: 'Head of Procurement & Sourcing',
    status: 'converted_to_contract',
    submittedAt: '2026-04-19 14:32 UTC',
    amount: 19500000,
    currency: 'KES',
    counterpartyName: 'Cisco Systems East Africa Ltd',
    answers: {
      vendor_name: 'Cisco Systems East Africa Ltd',
      vendor_tax_pin: 'P051294821Z',
      requisition_title: 'Tier-3 Data Center Core Switch Upgrade',
      estimated_spend: 19500000,
      currency: 'KES',
      budget_code: 'CAPEX-ENG-4410',
      business_justification: 'Replacement of end-of-life edge routers to support 40Gbps throughput across regional banking nodes.',
      delivery_target_date: '2026-06-30',
      has_data_handling: false,
      warranty_months: '36',
    },
    signatureData: 'David Omondi [Digitally Sealed - Cert #9921]',
    signatureType: 'typed',
    signedAt: '2026-04-19 14:35 UTC',
    tamperHash: 'e4d8a1c97f2b54316a908d132c45e87123984712039847129034871298374123',
    generatedAgreementId: 'agr-101',
    generatedContractNumber: 'MKT-2026-098',
  },
  {
    id: 'sub-102',
    submissionNumber: 'REQ-2026-0043',
    formId: 'form-2',
    formTitle: 'Executive & Key Personnel Employment Requisition',
    department: 'Human Resources',
    submittedBy: 'Beatrice Vance',
    submitterEmail: 'b.vance@mkataba.ai',
    submitterTitle: 'VP of Global Human Resources',
    status: 'under_review',
    submittedAt: '2026-04-21 09:15 UTC',
    amount: 24000000,
    currency: 'KES',
    counterpartyName: 'Dr. Kiptoo Sang (Executive Appointee)',
    answers: {
      candidate_full_name: 'Dr. Kiptoo Sang',
      candidate_id_passport: 'A29810482',
      job_title: 'VP of Artificial Intelligence Engineering',
      annual_base_salary: 24000000,
      employment_type: 'full_time',
      non_compete_duration: '12',
      ip_assignment_scope: true,
    },
    signatureData: 'Beatrice Vance [HR Vault Executive Seal]',
    signatureType: 'typed',
    signedAt: '2026-04-21 09:20 UTC',
    tamperHash: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
  },
  {
    id: 'sub-103',
    submissionNumber: 'REQ-2026-0044',
    formId: 'form-3',
    formTitle: 'Healthcare Business Associate (BAA) & Clinical Trial Intake',
    department: 'Legal & Compliance',
    submittedBy: 'Amina Al-Mansoor',
    submitterEmail: 'a.mansoor@mkataba.ai',
    submitterTitle: 'Chief Legal Counsel & Data Protection Officer',
    status: 'approved',
    submittedAt: '2026-04-22 16:40 UTC',
    counterpartyName: 'Horizon Health Diagnostics Center',
    answers: {
      medical_partner: 'Horizon Health Diagnostics Center',
      phi_data_types: 'clinical_records',
      irb_protocol_id: 'IRB-2026-HZN-04',
      breach_notification_sla: '24',
      audit_rights: true,
    },
    signatureData: 'Amina Al-Mansoor [Legal Seal Verified]',
    signatureType: 'typed',
    signedAt: '2026-04-22 16:45 UTC',
    tamperHash: '1f2e3d4c5b6a79801234567890abcdef1234567890abcdef1234567890abcdef',
  },
];

// ============================================================================
// MULTI-COMPANY SUBSIDIARIES (Pan-African Holding Structure)
// ============================================================================
export interface Subsidiary {
  id: string;
  name: string;
  shortCode: string;
  country: string;
  countryCode: string;
  currency: string;
  isHolding: boolean;
  registrationNumber: string;
  taxPin: string;
  address?: string;
  managingDirector?: string;
  managingDirectorId?: string;
  activeDepartmentsCount?: number;
  headcount?: number;
  activeContractsCount?: number;
  createdAt?: string;
}

export const MOCK_SUBSIDIARIES: Subsidiary[] = [
  {
    id: 'sub-all',
    name: 'Mkataba Pan-African Holdings (Consolidated)',
    shortCode: 'GRP',
    country: 'Pan-African',
    countryCode: 'ALL',
    currency: 'USD',
    isHolding: true,
    registrationNumber: 'CPR/2021/89412',
    taxPin: 'P051982736Z',
    address: 'Mayfair Executive Tower, London & Nairobi',
    managingDirector: 'Executive Board Committee',
    managingDirectorId: 'usr-01',
    activeDepartmentsCount: 8,
    headcount: 78,
    activeContractsCount: 148,
    createdAt: '2021-06-01',
  },
  {
    id: 'sub-ke',
    name: 'Mkataba Kenya Operations Ltd',
    shortCode: 'KE',
    country: 'Kenya',
    countryCode: 'KE',
    currency: 'KES',
    isHolding: false,
    registrationNumber: 'PVT-KE-2022-10492',
    taxPin: 'P051112233K',
    address: 'Nairobi HQ - The Oval, Ring Road Parklands, Floor 9-12',
    managingDirector: 'Amina Al-Mansoor',
    managingDirectorId: 'usr-01',
    activeDepartmentsCount: 5,
    headcount: 36,
    activeContractsCount: 64,
    createdAt: '2022-01-15',
  },
  {
    id: 'sub-rw',
    name: 'Mkataba Rwanda Tech Hub Ltd',
    shortCode: 'RW',
    country: 'Rwanda',
    countryCode: 'RW',
    currency: 'RWF',
    isHolding: false,
    registrationNumber: 'RDB-2024-RW-0912',
    taxPin: 'RRA-TIN-88442211',
    address: 'Kigali Innovation City, Gasabo District, Kigali, Rwanda',
    managingDirector: 'Dr. Tariq Al-Hassan',
    managingDirectorId: 'usr-04',
    activeDepartmentsCount: 3,
    headcount: 18,
    activeContractsCount: 22,
    createdAt: '2024-02-01',
  },
  {
    id: 'sub-ug',
    name: 'Mkataba Uganda Services Ltd',
    shortCode: 'UG',
    country: 'Uganda',
    countryCode: 'UG',
    currency: 'UGX',
    isHolding: false,
    registrationNumber: 'UG-COM-2023-8841',
    taxPin: 'TIN-UG-99887766',
    address: 'Plot 14 Lumumba Avenue, Nakasero, Kampala',
    managingDirector: 'David Ochieng',
    managingDirectorId: 'usr-02',
    activeDepartmentsCount: 2,
    headcount: 14,
    activeContractsCount: 19,
    createdAt: '2023-04-10',
  },
  {
    id: 'sub-tz',
    name: 'Mkataba Tanzania Commercial Ltd',
    shortCode: 'TZ',
    country: 'Tanzania',
    countryCode: 'TZ',
    currency: 'TZS',
    isHolding: false,
    registrationNumber: 'TZ-BRELA-2023-4412',
    taxPin: 'TRA-TZ-10293847',
    address: 'Oysterbay Financial Centre, Ali Hassan Mwinyi Rd, Dar es Salaam',
    managingDirector: 'Clara Vance',
    managingDirectorId: 'usr-03',
    activeDepartmentsCount: 2,
    headcount: 10,
    activeContractsCount: 15,
    createdAt: '2023-08-20',
  },
];

// ============================================================================
// ENTERPRISE DEPARTMENTS
// ============================================================================
export interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  iconName: string;
  headOfDepartment: string;
  activeContractsCount: number;
}

export const MOCK_LEGACY_DEPARTMENT_ITEMS: DepartmentItem[] = [
  { id: 'dept-all', name: 'All Departments', code: 'ALL', iconName: 'Layers', headOfDepartment: 'Executive Committee', activeContractsCount: 148 },
  { id: 'dept-ict', name: 'ICT & Infrastructure', code: 'ICT', iconName: 'Cpu', headOfDepartment: 'Dr. Tariq Al-Hassan (CTO)', activeContractsCount: 38 },
  { id: 'dept-hr', name: 'Human Resources', code: 'HR', iconName: 'Users2', headOfDepartment: 'Beatrice Vance (VP HR)', activeContractsCount: 29 },
  { id: 'dept-proc', name: 'Procurement & Supply Chain', code: 'Procurement', iconName: 'ShoppingBag', headOfDepartment: 'Kiprono Rotich (Chief Procurement Officer)', activeContractsCount: 42 },
  { id: 'dept-fin', name: 'Finance & Treasury', code: 'Finance', iconName: 'DollarSign', headOfDepartment: 'David Omondi (CFO)', activeContractsCount: 19 },
  { id: 'dept-cs', name: 'Customer Experience & BPO', code: 'Customer Service', iconName: 'Headphones', headOfDepartment: 'Zainab Wario (Head of CX)', activeContractsCount: 11 },
  { id: 'dept-legal', name: 'Legal & Governance', code: 'Legal', iconName: 'Scale', headOfDepartment: 'Amina Al-Mansoor (Group General Counsel)', activeContractsCount: 9 },
];

// ============================================================================
// PHASE 1: INGESTION QUEUE (Multi-Source Ingestion Command Center)
// ============================================================================
export interface IngestionQueueItem {
  id: string;
  trackingNumber: string;
  channel: 'direct_upload' | 'email_forward' | 'intake_form' | 'erp_webhook';
  title: string;
  senderName: string;
  senderEmail: string;
  sourceSystem: string;
  receivedAt: string;
  fileFormat: 'pdf' | 'docx' | 'tiff';
  fileSize: string;
  fileUrl: string;
  status: 'ready_for_review' | 'extracting' | 'routed_to_authoring' | 'duplicate_flagged';
  ocrConfidence: number;
  extractedMetadata: {
    suggestedTitle: string;
    contractType: string;
    counterpartyName: string;
    counterpartyRegistration?: string;
    subsidiaryId: string;
    subsidiaryName: string;
    department: string;
    estimatedValue: number;
    currency: string;
    effectiveDate: string;
    expirationDate: string;
    autoRenew: boolean;
    governingLaw: string;
  };
  keyClausesDetected: {
    clauseName: string;
    snippet: string;
    confidence: number;
    riskAlert?: string;
  }[];
  duplicateRisk: {
    isDuplicate: boolean;
    existingContractId?: string;
    similarityScore: number;
  };
  rawTextPreview?: string;
}

export const MOCK_INGESTION_QUEUE: IngestionQueueItem[] = [
  {
    id: 'ing-01',
    trackingNumber: 'ING-2026-0091',
    channel: 'direct_upload',
    title: 'Microsoft_Azure_Enterprise_Agreement_Amendment_4.pdf',
    senderName: 'Dr. Tariq Al-Hassan',
    senderEmail: 'tariq.hassan@mkatabagroup.com',
    sourceSystem: 'Local Drag & Drop',
    receivedAt: '12 mins ago',
    fileFormat: 'pdf',
    fileSize: '4.8 MB',
    fileUrl: '/mock/contracts/azure_amendment.pdf',
    status: 'ready_for_review',
    ocrConfidence: 99.4,
    extractedMetadata: {
      suggestedTitle: 'Microsoft Azure Cloud Capacity & Cognitive Services Expansion (Addendum 4)',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'Microsoft East Africa Limited',
      counterpartyRegistration: 'C-99412',
      subsidiaryId: 'sub-ke',
      subsidiaryName: 'Mkataba Kenya Operations Ltd',
      department: 'ICT',
      estimatedValue: 1250000,
      currency: 'USD',
      effectiveDate: '2026-06-01',
      expirationDate: '2028-12-31',
      autoRenew: true,
      governingLaw: 'Laws of Kenya (High Court Commercial Division)',
    },
    keyClausesDetected: [
      { clauseName: 'Uptime SLA', snippet: '99.95% Availability for Azure OpenAI inference clusters', confidence: 98 },
      { clauseName: 'Data Residency', snippet: 'Customer data processed solely in South Africa North & Kenya LocalZone', confidence: 99 },
      { clauseName: 'Limitation of Liability', snippet: 'Direct damages capped at 12 months recurring fees', confidence: 95, riskAlert: 'Standard Playbook Approved' },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 12,
    },
  },
  {
    id: 'ing-02',
    trackingNumber: 'ING-2026-0092',
    channel: 'email_forward',
    title: 'Fwd: Signed Fiber Interconnect SLA - Kampala Switching Center.pdf',
    senderName: 'Josephine Kyomugisha (Legal Liaison)',
    senderEmail: 'j.kyomugisha@ugandatelecom.co.ug',
    sourceSystem: 'Outlook 365 (intake@mkatabagroup.com)',
    receivedAt: '38 mins ago',
    fileFormat: 'pdf',
    fileSize: '7.2 MB',
    fileUrl: '/mock/contracts/uganda_fiber_sla.pdf',
    status: 'ready_for_review',
    ocrConfidence: 97.8,
    extractedMetadata: {
      suggestedTitle: 'Metropolitan High-Throughput Optical Fiber Transit SLA (Kampala Ring)',
      contractType: 'Service Level Agreement (SLA)',
      counterpartyName: 'Uganda Telecom Limited (UTL)',
      counterpartyRegistration: 'UG-882190',
      subsidiaryId: 'sub-ug',
      subsidiaryName: 'Mkataba Uganda Services Ltd',
      department: 'ICT',
      estimatedValue: 450000000,
      currency: 'UGX',
      effectiveDate: '2026-05-01',
      expirationDate: '2029-04-30',
      autoRenew: false,
      governingLaw: 'Laws of the Republic of Uganda',
    },
    keyClausesDetected: [
      { clauseName: 'Mean Time to Repair (MTTR)', snippet: 'Fiber cut restoration guaranteed within 4 hours 24/7/365', confidence: 97 },
      { clauseName: 'Liquidated Damages', snippet: '5% credit per hour of unscheduled transit blackout', confidence: 96, riskAlert: 'Favorable to Mkataba' },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 18,
    },
  },
  {
    id: 'ing-03',
    trackingNumber: 'ING-2026-0093',
    channel: 'intake_form',
    title: 'Self-Service Requisition: Executive HR Medical & Evacuation Cover 2026-2027',
    senderName: 'Beatrice Vance',
    senderEmail: 'b.vance@mkatabagroup.com',
    sourceSystem: 'Mkataba Internal Portal Wizard',
    receivedAt: '1 hour ago',
    fileFormat: 'docx',
    fileSize: '1.9 MB',
    fileUrl: '/mock/contracts/jubilee_health_cover.docx',
    status: 'ready_for_review',
    ocrConfidence: 100,
    extractedMetadata: {
      suggestedTitle: 'Group Comprehensive Medical Scheme & Regional Evacuation Covenant',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'Jubilee Health Insurance Limited',
      counterpartyRegistration: 'CPR/2004/00812',
      subsidiaryId: 'sub-all',
      subsidiaryName: 'Mkataba Pan-African Holdings (Consolidated)',
      department: 'HR',
      estimatedValue: 48000000,
      currency: 'KES',
      effectiveDate: '2026-07-01',
      expirationDate: '2027-06-30',
      autoRenew: true,
      governingLaw: 'Laws of Kenya',
    },
    keyClausesDetected: [
      { clauseName: 'Inpatient Limit', snippet: 'KES 25,000,000 per executive family unit', confidence: 99 },
      { clauseName: 'Pre-existing Condition Waiver', snippet: 'Fully waived after 30-day initial onboarding', confidence: 94 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 24,
    },
  },
  {
    id: 'ing-04',
    trackingNumber: 'ING-2026-0094',
    channel: 'erp_webhook',
    title: 'SAP PO #PO-994182: G4S Armed Security & Cash-in-Transit Renewal',
    senderName: 'SAP S/4HANA Auto-Trigger',
    senderEmail: 'sap-bridge@mkatabagroup.com',
    sourceSystem: 'SAP S/4HANA Cloud (REST Webhook)',
    receivedAt: '2 hours ago',
    fileFormat: 'pdf',
    fileSize: '3.1 MB',
    fileUrl: '/mock/contracts/g4s_security_sla.pdf',
    status: 'ready_for_review',
    ocrConfidence: 98.6,
    extractedMetadata: {
      suggestedTitle: 'Corporate Facilities Physical Security & Cash Transport SLA',
      contractType: 'Service Level Agreement (SLA)',
      counterpartyName: 'G4S Security Services Kenya Ltd',
      counterpartyRegistration: 'CPR/1990/00481',
      subsidiaryId: 'sub-ke',
      subsidiaryName: 'Mkataba Kenya Operations Ltd',
      department: 'Procurement',
      estimatedValue: 24000000,
      currency: 'KES',
      effectiveDate: '2026-05-01',
      expirationDate: '2027-04-30',
      autoRenew: false,
      governingLaw: 'Laws of Kenya',
    },
    keyClausesDetected: [
      { clauseName: 'Armed Response Time', snippet: 'Guaranteed rapid armed intervention under 7 minutes in Westlands & Upper Hill', confidence: 97 },
      { clauseName: 'Indemnity Limit', snippet: 'Cash in transit insured up to KES 100,000,000 per vehicle transit', confidence: 99 },
    ],
    duplicateRisk: {
      isDuplicate: true,
      existingContractId: 'agr-proc-02',
      similarityScore: 94,
    },
  },
  {
    id: 'ing-05',
    trackingNumber: 'ING-2026-0095',
    channel: 'direct_upload',
    title: 'StandardChartered_Syndicated_Credit_Facility_Final.pdf',
    senderName: 'David Omondi (CFO)',
    senderEmail: 'david.omondi@mkatabagroup.com',
    sourceSystem: 'Local Drag & Drop',
    receivedAt: '3 hours ago',
    fileFormat: 'pdf',
    fileSize: '12.4 MB',
    fileUrl: '/mock/contracts/stanchart_credit_facility.pdf',
    status: 'ready_for_review',
    ocrConfidence: 99.8,
    extractedMetadata: {
      suggestedTitle: 'USD 15,000,000 Multi-Currency Revolving Working Capital & Capex Facility',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'Standard Chartered Bank Kenya Limited',
      counterpartyRegistration: 'CPR/1980/00112',
      subsidiaryId: 'sub-all',
      subsidiaryName: 'Mkataba Pan-African Holdings (Consolidated)',
      department: 'Finance',
      estimatedValue: 15000000,
      currency: 'USD',
      effectiveDate: '2026-06-01',
      expirationDate: '2031-05-31',
      autoRenew: false,
      governingLaw: 'English Law (High Court of Justice, London)',
    },
    keyClausesDetected: [
      { clauseName: 'Debt-to-EBITDA Covenant', snippet: 'Leverage ratio shall not exceed 3.25x across testing periods', confidence: 99, riskAlert: 'Treasury Covenant Monitoring Required' },
      { clauseName: 'Interest Margin', snippet: 'SOFR + 2.75% per annum floating interest rate', confidence: 98 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 8,
    },
  },
  {
    id: 'ing-06',
    trackingNumber: 'ING-2026-0096',
    channel: 'email_forward',
    title: 'TechnoBrain_BPO_CustomerService_MasterAgreement.pdf',
    senderName: 'Zainab Wario (Head of Customer Experience)',
    senderEmail: 'z.wario@mkatabagroup.com',
    sourceSystem: 'Outlook 365 (intake@mkatabagroup.com)',
    receivedAt: '4 hours ago',
    fileFormat: 'pdf',
    fileSize: '5.1 MB',
    fileUrl: '/mock/contracts/technobrain_bpo.pdf',
    status: 'ready_for_review',
    ocrConfidence: 96.5,
    extractedMetadata: {
      suggestedTitle: '24/7 Omnichannel Tier-1/2 Customer Care & Inbound Contact Center SLA',
      contractType: 'Service Level Agreement (SLA)',
      counterpartyName: 'TechnoBrain BPO Uganda Limited',
      counterpartyRegistration: 'UG-BPO-2018-9921',
      subsidiaryId: 'sub-ug',
      subsidiaryName: 'Mkataba Uganda Services Ltd',
      department: 'Customer Service',
      estimatedValue: 340000000,
      currency: 'UGX',
      effectiveDate: '2026-05-15',
      expirationDate: '2028-05-14',
      autoRenew: true,
      governingLaw: 'Laws of Uganda',
    },
    keyClausesDetected: [
      { clauseName: 'Average Speed of Answer (ASA)', snippet: '80% of calls answered within 20 seconds, chat response < 45 seconds', confidence: 96 },
      { clauseName: 'First Contact Resolution (FCR)', snippet: 'FCR threshold maintained above 85% monthly average', confidence: 94 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 15,
    },
  },
  {
    id: 'ing-07',
    trackingNumber: 'ING-2026-0097',
    channel: 'intake_form',
    title: 'KPMG_PanAfrican_Statutory_Audit_Tax_Advisory_2026.docx',
    senderName: 'David Omondi (CFO)',
    senderEmail: 'david.omondi@mkatabagroup.com',
    sourceSystem: 'Department Requisition Portal',
    receivedAt: '5 hours ago',
    fileFormat: 'docx',
    fileSize: '3.8 MB',
    fileUrl: '/mock/contracts/kpmg_audit.docx',
    status: 'ready_for_review',
    ocrConfidence: 100,
    extractedMetadata: {
      suggestedTitle: 'Pan-African Group Statutory Audit & Cross-Border Tax Compliance Engagement',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'KPMG Kenya & Regional Affiliates',
      counterpartyRegistration: 'CPR/1975/00291',
      subsidiaryId: 'sub-all',
      subsidiaryName: 'Mkataba Pan-African Holdings (Consolidated)',
      department: 'Finance',
      estimatedValue: 18500000,
      currency: 'KES',
      effectiveDate: '2026-07-01',
      expirationDate: '2027-06-30',
      autoRenew: false,
      governingLaw: 'Laws of Kenya (ICPAK Standards)',
    },
    keyClausesDetected: [
      { clauseName: 'Audit Independence', snippet: 'Auditor shall maintain strict ISA/IFRS independence protocols', confidence: 99 },
      { clauseName: 'Fee Cap', snippet: 'Statutory audit fees fixed with pre-approved disbursements', confidence: 96 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 9,
    },
  },
  {
    id: 'ing-08',
    trackingNumber: 'ING-2026-0098',
    channel: 'direct_upload',
    title: 'Oracle_Database_Hosting_Cloud_Infrastructure_OrderForm.pdf',
    senderName: 'Dr. Tariq Al-Hassan (CTO)',
    senderEmail: 'tariq.hassan@mkatabagroup.com',
    sourceSystem: 'Local Drag & Drop',
    receivedAt: '6 hours ago',
    fileFormat: 'pdf',
    fileSize: '8.4 MB',
    fileUrl: '/mock/contracts/oracle_oci.pdf',
    status: 'ready_for_review',
    ocrConfidence: 98.9,
    extractedMetadata: {
      suggestedTitle: 'Oracle Cloud Infrastructure (OCI) Enterprise Database & Exadata Hosting Agreement',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'Oracle Technology Systems Kenya Limited',
      counterpartyRegistration: 'C-88192',
      subsidiaryId: 'sub-ke',
      subsidiaryName: 'Mkataba Kenya Operations Ltd',
      department: 'ICT',
      estimatedValue: 780000,
      currency: 'USD',
      effectiveDate: '2026-06-15',
      expirationDate: '2029-06-14',
      autoRenew: true,
      governingLaw: 'Laws of England and Wales',
    },
    keyClausesDetected: [
      { clauseName: 'Service Level Agreement', snippet: '99.99% database tier availability with automatic failover', confidence: 98 },
      { clauseName: 'Data Security & Encryption', snippet: 'Hardware security module (HSM) FIPS 140-2 Level 3 encryption', confidence: 99 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 11,
    },
  },
  {
    id: 'ing-09',
    trackingNumber: 'ING-2026-0099',
    channel: 'erp_webhook',
    title: 'SAP_Contract_Trigger_DHL_Express_CrossBorder_Logistics.pdf',
    senderName: 'SAP S/4HANA Procurement Gateway',
    senderEmail: 'sap-bridge@mkatabagroup.com',
    sourceSystem: 'SAP S/4HANA (REST Webhook)',
    receivedAt: '7 hours ago',
    fileFormat: 'pdf',
    fileSize: '4.2 MB',
    fileUrl: '/mock/contracts/dhl_logistics.pdf',
    status: 'ready_for_review',
    ocrConfidence: 97.4,
    extractedMetadata: {
      suggestedTitle: 'Regional Cross-Border Express Logistics, Courier & Air Freight Framework Agreement',
      contractType: 'Service Level Agreement (SLA)',
      counterpartyName: 'DHL Worldwide Express Kenya Ltd',
      counterpartyRegistration: 'CPR/1982/00341',
      subsidiaryId: 'sub-all',
      subsidiaryName: 'Mkataba Pan-African Holdings (Consolidated)',
      department: 'Procurement',
      estimatedValue: 420000,
      currency: 'USD',
      effectiveDate: '2026-06-01',
      expirationDate: '2028-05-31',
      autoRenew: true,
      governingLaw: 'Laws of Kenya',
    },
    keyClausesDetected: [
      { clauseName: 'Customs Clearance SLA', snippet: 'Commercial shipments cleared through EAC ports within 24 hours', confidence: 97 },
      { clauseName: 'Loss & Damage Indemnity', snippet: 'Full replacement value insurance coverage on all in-transit parcels', confidence: 95 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 14,
    },
  },
  {
    id: 'ing-10',
    trackingNumber: 'ING-2026-0100',
    channel: 'email_forward',
    title: 'Bowmans_Legal_Retainer_Competition_Authority_Representation.pdf',
    senderName: 'Amina Al-Mansoor',
    senderEmail: 'a.mansoor@mkatabagroup.com',
    sourceSystem: 'Exchange Mail Relay (legal-intake@mkatabagroup.com)',
    receivedAt: '8 hours ago',
    fileFormat: 'pdf',
    fileSize: '2.6 MB',
    fileUrl: '/mock/contracts/bowmans_retainer.pdf',
    status: 'ready_for_review',
    ocrConfidence: 99.6,
    extractedMetadata: {
      suggestedTitle: 'External Legal Counsel Retainer & Regional Competition Authority Advisory',
      contractType: 'Master Services Agreement (MSA)',
      counterpartyName: 'Bowmans (Coulson Harney LLP)',
      counterpartyRegistration: 'LLP/2012/00881',
      subsidiaryId: 'sub-ke',
      subsidiaryName: 'Mkataba Kenya Operations Ltd',
      department: 'Legal',
      estimatedValue: 12000000,
      currency: 'KES',
      effectiveDate: '2026-05-01',
      expirationDate: '2027-04-30',
      autoRenew: true,
      governingLaw: 'Laws of Kenya',
    },
    keyClausesDetected: [
      { clauseName: 'Conflicts of Interest', snippet: 'Law firm shall not represent direct telecom competitors in COMESA region', confidence: 99, riskAlert: 'Critical Governance Clause' },
      { clauseName: 'Billing & Fee Blended Rates', snippet: 'Partner and Senior Associate rates locked for 24-month duration', confidence: 98 },
    ],
    duplicateRisk: {
      isDuplicate: false,
      similarityScore: 7,
    },
  },
];


/**
 * Enterprise Ingestion Helper: Lookup Ingestion Record by ID
 */
export function getIngestionItemById(id: string): IngestionQueueItem | undefined {
  return MOCK_INGESTION_QUEUE.find((item) => item.id === id);
}

// ----------------------------------------------------------------------------
// ENTERPRISE IDENTITY & IAM USERS
// ----------------------------------------------------------------------------

export interface User {
  id: string;
  name: string;
  email: string;
  jobTitle: string;
  role: string;
  roleProfile: string;
  department: string;
  subsidiaryId?: string;
  subsidiaryName?: string;
  status: 'active' | 'invited' | 'suspended' | 'banned';
  twoFactorEnabled: boolean;
  mustResetPassword: boolean;
  invitationExpiresAt?: string;
  phoneNumber: string;
  lastActive: string;
  assignedContractsCount: number;
  sessionsCount: number;
  createdAt: string;
  directPermissions: string[];
}

export const MOCK_USERS: User[] = [
  {
    id: "usr-01",
    name: "Amina Al-Mansoor",
    email: "amina.legal@mkataba.ai",
    jobTitle: "Senior Legal Counsel & Head of Governance",
    role: "legal_counsel",
    roleProfile: "Senior Legal Counsel",
    department: "Legal & General Counsel",
    status: "active",
    twoFactorEnabled: true,
    mustResetPassword: false,
    phoneNumber: "+254 722 100 200",
    lastActive: "Active Now",
    assignedContractsCount: 14,
    sessionsCount: 3,
    createdAt: "2024-01-15",
    directPermissions: [
      "agreements:create",
      "agreements:approve",
      "agreements:redline",
      "signatures:execute",
      "clauses:publish"
    ],
  },
  {
    id: "usr-02",
    name: "David Ochieng",
    email: "david.procurement@mkataba.ai",
    jobTitle: "Director of Strategic Sourcing & Vendor Procurement",
    role: "procurement",
    roleProfile: "Procurement Specialist",
    department: "Procurement & Sourcing",
    status: "active",
    twoFactorEnabled: true,
    mustResetPassword: false,
    phoneNumber: "+254 733 450 110",
    lastActive: "15 mins ago",
    assignedContractsCount: 8,
    sessionsCount: 2,
    createdAt: "2024-03-01",
    directPermissions: [
      "agreements:create",
      "agreements:intake",
      "parties:create",
      "financials:view"
    ],
  },
  {
    id: "usr-03",
    name: "Clara Vance",
    email: "clara.cfo@mkataba.ai",
    jobTitle: "Chief Financial Officer & Executive Approver",
    role: "cfo",
    roleProfile: "Executive Signatory",
    department: "Finance & Operations",
    status: "active",
    twoFactorEnabled: true,
    mustResetPassword: false,
    phoneNumber: "+1 (415) 600-9922",
    lastActive: "2 hours ago",
    assignedContractsCount: 19,
    sessionsCount: 1,
    createdAt: "2023-11-20",
    directPermissions: [
      "agreements:approve_high_value",
      "financials:manage",
      "audit:export",
      "signatures:execute"
    ],
  },
  {
    id: "usr-04",
    name: "Beatrice Vance",
    email: "b.vance@mkataba.ai",
    jobTitle: "VP of Global Human Resources",
    role: "hr_director",
    roleProfile: "Restricted HR Officer",
    department: "Human Resources",
    status: "active",
    twoFactorEnabled: true,
    mustResetPassword: false,
    phoneNumber: "+254 700 882 190",
    lastActive: "Today at 09:30",
    assignedContractsCount: 5,
    sessionsCount: 2,
    createdAt: "2024-02-10",
    directPermissions: [
      "agreements:hr_vault_read",
      "agreements:hr_vault_write",
      "parties:view"
    ],
  },
  {
    id: "usr-05",
    name: "Marcus Sterling",
    email: "m.sterling@mkataba.ai",
    jobTitle: "Director of Enterprise Sales & Deal Desk",
    role: "contract_manager",
    roleProfile: "Deal Desk Manager",
    department: "Commercial Sales",
    status: "active",
    twoFactorEnabled: false,
    mustResetPassword: true,
    phoneNumber: "+44 20 7946 0881",
    lastActive: "Yesterday",
    assignedContractsCount: 6,
    sessionsCount: 1,
    createdAt: "2024-04-18",
    directPermissions: [
      "agreements:create",
      "agreements:read_commercial",
      "parties:create"
    ],
  },
  {
    id: "usr-06",
    name: "Tariq K. Njoroge",
    email: "t.njoroge@mkataba.ai",
    jobTitle: "Principal Security & Cloud Architect",
    role: "auditor",
    roleProfile: "Security Auditor",
    department: "Engineering & IT",
    status: "invited",
    twoFactorEnabled: false,
    mustResetPassword: true,
    invitationExpiresAt: "2026-11-04",
    phoneNumber: "+254 712 345 678",
    lastActive: "Invitation Pending",
    assignedContractsCount: 0,
    sessionsCount: 0,
    createdAt: "2026-10-25",
    directPermissions: [
      "audit:read_all",
      "integrations:manage",
      "security:view_logs"
    ],
  },
];

export interface DepartmentTeam {
  id: string;
  name: string;
  leadName: string;
  memberCount: number;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  headId: string;
  headName: string;
  headEmail: string;
  headAvatar: string;
  headTitle: string;
  location: string;
  subsidiaryId: string;
  subsidiaryName: string;
  parentId?: string | null;
  parentName?: string | null;
  userCount: number;
  contractsCount: number;
  isRestricted: boolean;
  clearanceLevel: "standard" | "restricted";
  spendingLimitUSD: number;
  crossDeptSharing: "full" | "read_only" | "restricted";
  teams: DepartmentTeam[];
  createdAt: string;
}

export const MOCK_DEPARTMENTS: Department[] = [
  {
    id: "dept-1",
    name: "Legal & General Counsel",
    code: "LGL-01",
    description: "Primary legal drafting, regulatory compliance, corporate redlining, and statutory dispute governance.",
    headId: "usr-01",
    headName: "Amina Al-Mansoor",
    headEmail: "amina.legal@mkataba.ai",
    headAvatar: "AA",
    headTitle: "Senior Legal Counsel & Head of Governance",
    location: "Nairobi HQ (Floor 12)",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    parentId: null,
    parentName: null,
    userCount: 8,
    contractsCount: 42,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 1000000,
    crossDeptSharing: "full",
    teams: [
      { id: "tm-101", name: "Commercial Redline Desk", leadName: "Amina Al-Mansoor", memberCount: 3 },
      { id: "tm-102", name: "Corporate Governance & Board Unit", leadName: "Amina Al-Mansoor", memberCount: 2 },
      { id: "tm-103", name: "Intellectual Property & Patents Liaison", leadName: "Senior Counsel", memberCount: 3 },
    ],
    createdAt: "2024-01-15",
  },
  {
    id: "dept-2",
    name: "Procurement & Strategic Sourcing",
    code: "PRC-02",
    description: "Enterprise vendor intake, RFP tenders, supplier risk diligence, and commercial contract negotiations.",
    headId: "usr-02",
    headName: "David Ochieng",
    headEmail: "david.procurement@mkataba.ai",
    headAvatar: "DO",
    headTitle: "Director of Strategic Sourcing & Vendor Procurement",
    location: "Nairobi HQ (Floor 10)",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    parentId: null,
    parentName: null,
    userCount: 12,
    contractsCount: 48,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 500000,
    crossDeptSharing: "full",
    teams: [
      { id: "tm-201", name: "Strategic Sourcing Team", leadName: "David Ochieng", memberCount: 5 },
      { id: "tm-202", name: "Vendor Intake & Sanctions Compliance", leadName: "Procurement Specialist", memberCount: 4 },
      { id: "tm-203", name: "Logistics & Fleet SOWs Desk", leadName: "Fleet Lead", memberCount: 3 },
    ],
    createdAt: "2024-02-01",
  },
  {
    id: "dept-3",
    name: "Finance & Operations",
    code: "FIN-03",
    description: "Executive capital allocation, treasury operations, transfer pricing compliance, and statutory audit oversight.",
    headId: "usr-03",
    headName: "Clara Vance",
    headEmail: "clara.cfo@mkataba.ai",
    headAvatar: "CV",
    headTitle: "Chief Financial Officer & Executive Approver",
    location: "London Commercial Hub",
    subsidiaryId: "sub-uk",
    subsidiaryName: "Mkataba Global Holdings (UK)",
    parentId: null,
    parentName: null,
    userCount: 9,
    contractsCount: 28,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 5000000,
    crossDeptSharing: "full",
    teams: [
      { id: "tm-301", name: "Treasury & FX Management", leadName: "Clara Vance", memberCount: 3 },
      { id: "tm-302", name: "Statutory Tax & Revenue Audit", leadName: "Tax Director", memberCount: 4 },
      { id: "tm-303", name: "Delegation of Authority (DoA) Secretariat", leadName: "Finance VP", memberCount: 2 },
    ],
    createdAt: "2023-11-20",
  },
  {
    id: "dept-4",
    name: "Commercial Sales & Deal Desk",
    code: "SLS-04",
    description: "Customer Master Services Agreements (MSAs), sales pricing addenda, customer NDAs, and deal structuring.",
    headId: "usr-05",
    headName: "Marcus Sterling",
    headEmail: "m.sterling@mkataba.ai",
    headAvatar: "MS",
    headTitle: "Director of Enterprise Sales & Deal Desk",
    location: "Amsterdam Branch",
    subsidiaryId: "sub-eu",
    subsidiaryName: "Mkataba Europe B.V.",
    parentId: null,
    parentName: null,
    userCount: 16,
    contractsCount: 22,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 250000,
    crossDeptSharing: "read_only",
    teams: [
      { id: "tm-401", name: "Enterprise Deal Desk", leadName: "Marcus Sterling", memberCount: 7 },
      { id: "tm-402", name: "Partner Amendments & Reseller Desk", leadName: "Sales Lead", memberCount: 5 },
      { id: "tm-403", name: "Customer NDA Expeditors", leadName: "Sales Analyst", memberCount: 4 },
    ],
    createdAt: "2024-04-18",
  },
  {
    id: "dept-5",
    name: "Human Resources (Restricted Vault)",
    code: "HR-05",
    description: "Confidential employment contracts, executive compensation packages, non-competes, and international secondments.",
    headId: "usr-04",
    headName: "Beatrice Vance",
    headEmail: "b.vance@mkataba.ai",
    headAvatar: "BV",
    headTitle: "VP of Global Human Resources",
    location: "Nairobi HQ (Executive Wing)",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    parentId: null,
    parentName: null,
    userCount: 6,
    contractsCount: 8,
    isRestricted: true,
    clearanceLevel: "restricted",
    spendingLimitUSD: 100000,
    crossDeptSharing: "restricted",
    teams: [
      { id: "tm-501", name: "Executive Compensation & Equity", leadName: "Beatrice Vance", memberCount: 2 },
      { id: "tm-502", name: "IP Assignments & Non-Competes", leadName: "HR Legal Partner", memberCount: 2 },
      { id: "tm-503", name: "Expatriate Secondment & Work Permits", leadName: "Mobility Lead", memberCount: 2 },
    ],
    createdAt: "2024-02-10",
  },
  {
    id: "dept-6",
    name: "Engineering & Cloud Infrastructure",
    code: "ENG-06",
    description: "Subsea fiber optical bandwidth leases, cloud hyperscaler contracts, telecommunication SLAs, and API infrastructure.",
    headId: "usr-06",
    headName: "Tariq K. Njoroge",
    headEmail: "t.njoroge@mkataba.ai",
    headAvatar: "TN",
    headTitle: "Principal Security & Cloud Architect",
    location: "Kigali Innovation City",
    subsidiaryId: "sub-rw",
    subsidiaryName: "Mkataba Tech Rwanda Ltd",
    parentId: null,
    parentName: null,
    userCount: 14,
    contractsCount: 15,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 750000,
    crossDeptSharing: "full",
    teams: [
      { id: "tm-601", name: "Subsea Dark Fiber & Transport Desk", leadName: "Tariq K. Njoroge", memberCount: 6 },
      { id: "tm-602", name: "Cloud Hyperscaler & AI Infrastructure", leadName: "Cloud Architect", memberCount: 5 },
      { id: "tm-603", name: "Telecom Interconnect & Carrier Gateway", leadName: "Telecom Lead", memberCount: 3 },
    ],
    createdAt: "2024-03-12",
  },
  {
    id: "dept-7",
    name: "Corporate Strategy & M&A",
    code: "STR-07",
    description: "Cross-border joint ventures, statutory antitrust filings, and acquisition holding structures.",
    headId: "usr-03",
    headName: "Clara Vance",
    headEmail: "clara.cfo@mkataba.ai",
    headAvatar: "CV",
    headTitle: "Chief Financial Officer & Executive Approver",
    location: "London Commercial Hub",
    subsidiaryId: "sub-uk",
    subsidiaryName: "Mkataba Global Holdings (UK)",
    parentId: "dept-3",
    parentName: "Finance & Operations",
    userCount: 5,
    contractsCount: 6,
    isRestricted: true,
    clearanceLevel: "restricted",
    spendingLimitUSD: 2000000,
    crossDeptSharing: "restricted",
    teams: [
      { id: "tm-701", name: "M&A Due Diligence Unit", leadName: "Strategy Director", memberCount: 3 },
      { id: "tm-702", name: "Antitrust & Regulatory Approvals", leadName: "Legal Liaison", memberCount: 2 },
    ],
    createdAt: "2024-05-01",
  },
  {
    id: "dept-8",
    name: "Supply Chain & Fleet Logistics",
    code: "LOG-08",
    description: "Cross-border transport, warehousing distribution, customs brokerage agreements, and cold-chain shipping.",
    headId: "usr-02",
    headName: "David Ochieng",
    headEmail: "david.procurement@mkataba.ai",
    headAvatar: "DO",
    headTitle: "Director of Strategic Sourcing & Vendor Procurement",
    location: "Nairobi HQ (Floor 10)",
    subsidiaryId: "sub-ke",
    subsidiaryName: "Mkataba Operations Ltd (Kenya)",
    parentId: "dept-2",
    parentName: "Procurement & Strategic Sourcing",
    userCount: 8,
    contractsCount: 14,
    isRestricted: false,
    clearanceLevel: "standard",
    spendingLimitUSD: 350000,
    crossDeptSharing: "full",
    teams: [
      { id: "tm-801", name: "Cold-Chain & Pharma Transport", leadName: "Logistics Manager", memberCount: 4 },
      { id: "tm-802", name: "Regional Warehousing & Customs", leadName: "Customs Lead", memberCount: 4 },
    ],
    createdAt: "2024-06-15",
  },
];



