/**
 * ============================================================================
 * ENTERPRISE INTEGRATIONS DATA LAYER
 * File: src/lib/mock-integrations.ts
 * ============================================================================
 * Complete mock dataset and schemas for enterprise connectors across:
 * - Google Workspace Suite (Drive, Calendar, Contacts, Gmail)
 * - Microsoft 365 & Azure Enterprise (SharePoint, OneDrive, Outlook, Teams, Entra ID)
 * - SAP Enterprise Suite (S/4HANA, Ariba, SuccessFactors, Concur, ECC 6.0 RFC)
 * - Enterprise E-Signatures (DocuSign, Adobe Sign, Mkataba Vault Native)
 * - Enterprise CRM & Deal Desks (Salesforce, HubSpot)
 * - Financial ERPs & Cloud Accounting (Oracle NetSuite, QuickBooks & Xero)
 */

export interface FieldMapping {
  id: string;
  mkatabaField: string;
  mkatabaType: string;
  externalField: string;
  externalType: string;
  direction: "bidirectional" | "outbound" | "inbound";
  required: boolean;
}

export interface SyncJobHistory {
  id: string;
  timestamp: string;
  entityType: string;
  direction: "inbound" | "outbound" | "bidirectional";
  status: "success" | "warning" | "failed";
  recordsProcessed: number;
  durationMs: number;
  details: string;
}

export interface IntegrationConnector {
  id: string;
  slug: string;
  name: string;
  category: "productivity" | "erp" | "esign" | "crm" | "storage" | "finance";
  vendor: string;
  description: string;
  iconText: string;
  iconBg: string;
  badge: string;
  status: "connected" | "disconnected" | "syncing" | "error";
  authType: "oauth2" | "api_key" | "service_account" | "mtls_rfc";
  environment: "production" | "sandbox";
  baseUrl: string;
  clientId?: string;
  tenantId?: string;
  lastSync: string;
  recordsSynced: string;
  syncFrequency: string;
  healthRate: number; // e.g. 99.8%
  scopes: string[];
  fieldMappings: FieldMapping[];
  syncHistory: SyncJobHistory[];
  features: string[];
}

export interface WebhookSubscription {
  id: string;
  name: string;
  targetUrl: string;
  events: string[];
  status: "active" | "failing" | "paused";
  secretPreview: string;
  successRate: number;
  totalDeliveries: number;
  lastDelivery: string;
  lastStatusCode: number;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  role: string;
  scopes: string[];
  status: "active" | "revoked";
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
}

export const MOCK_CONNECTORS: IntegrationConnector[] = [
  // 1. GOOGLE WORKSPACE SUITE
  {
    id: "conn-google",
    slug: "google-workspace",
    name: "Google Workspace Suite",
    category: "productivity",
    vendor: "Google LLC",
    description: "Deep bi-directional sync across Google Drive (archival & Docs co-authoring), Google Calendar (milestones & renewal alerts), Google Contacts (signatories), and Gmail intake.",
    iconText: "G",
    iconBg: "bg-red-500",
    badge: "Workspace",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://www.googleapis.com",
    clientId: "mkataba-enterprise-gsuite-8921.apps.googleusercontent.com",
    lastSync: "3 mins ago",
    recordsSynced: "1,842 files & 320 milestones",
    syncFrequency: "Real-time Webhook & Hourly Polling",
    healthRate: 99.9,
    scopes: [
      "https://www.googleapis.com/auth/drive.file",
      "https://www.googleapis.com/auth/calendar.events",
      "https://www.googleapis.com/auth/contacts.readonly",
      "https://www.googleapis.com/auth/gmail.send"
    ],
    features: [
      "Auto-deposit executed PDFs & SHA-256 certificates into designated Google Drive folders",
      "Auto-schedule contract expiration, renewal notices, and SLA review meetings into Google Calendar",
      "Synchronize counterparty legal representatives from Google Contacts",
      "Inbound email intake via Gmail forwarding to contracts@mkataba.ai"
    ],
    fieldMappings: [
      { id: "fm-g-1", mkatabaField: "title", mkatabaType: "String", externalField: "Drive.File.Title", externalType: "string", direction: "outbound", required: true },
      { id: "fm-g-2", mkatabaField: "expirationDate", mkatabaType: "Date", externalField: "Calendar.Event.End", externalType: "dateTime", direction: "outbound", required: true },
      { id: "fm-g-3", mkatabaField: "renewalNoticeDate", mkatabaType: "Date", externalField: "Calendar.Event.Start", externalType: "dateTime", direction: "outbound", required: true },
      { id: "fm-g-4", mkatabaField: "counterpartyEmail", mkatabaType: "String", externalField: "People.Contact.Email", externalType: "string", direction: "inbound", required: true },
      { id: "fm-g-5", mkatabaField: "signedDocumentPdf", mkatabaType: "Binary", externalField: "Drive.File.Media", externalType: "blob", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-g-1", timestamp: "Today at 04:30 PM", entityType: "Calendar Milestones", direction: "outbound", status: "success", recordsProcessed: 14, durationMs: 412, details: "Scheduled 14 renewal notice windows" },
      { id: "sync-g-2", timestamp: "Today at 03:00 PM", entityType: "Drive PDF Export", direction: "outbound", status: "success", recordsProcessed: 6, durationMs: 980, details: "Archived 6 executed master agreements" },
      { id: "sync-g-3", timestamp: "Today at 01:15 PM", entityType: "Contacts Sync", direction: "inbound", status: "success", recordsProcessed: 42, durationMs: 310, details: "Synchronized counterparty authorized signers" },
    ],
  },

  // 2. MICROSOFT 365 & AZURE ENTERPRISE
  {
    id: "conn-ms365",
    slug: "microsoft-365",
    name: "Microsoft 365 & Azure Enterprise",
    category: "productivity",
    vendor: "Microsoft Corporation",
    description: "Enterprise connectivity with SharePoint (document taxonomy & retention), Outlook Calendar, Microsoft Teams (interactive 1-click approval cards), and Entra ID (SSO & SCIM).",
    iconText: "MS",
    iconBg: "bg-blue-600",
    badge: "M365",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://graph.microsoft.com/v1.0",
    clientId: "9a7d8e21-0322-4911-8841-mkataba-m365",
    tenantId: "corp-mkataba-global-holding-uk.onmicrosoft.com",
    lastSync: "8 mins ago",
    recordsSynced: "940 documents & 48 Teams cards",
    syncFrequency: "Real-time Microsoft Graph Webhook",
    healthRate: 99.8,
    scopes: [
      "Files.ReadWrite.All",
      "Calendars.ReadWrite",
      "TeamsActivity.Send",
      "User.Read.All",
      "Directory.Read.All"
    ],
    features: [
      "Interactive Adaptive Cards in Microsoft Teams channels with 1-click Approve / Reject buttons",
      "Bi-directional Word (.docx) redline synchronization with SharePoint document libraries",
      "Outlook calendar events for contract milestones, notice periods, and statutory tax filings",
      "Automated user provisioning and role mapping via Microsoft Entra ID (Azure AD)"
    ],
    fieldMappings: [
      { id: "fm-ms-1", mkatabaField: "title", mkatabaType: "String", externalField: "SharePoint.ListItem.Title", externalType: "string", direction: "outbound", required: true },
      { id: "fm-ms-2", mkatabaField: "expirationDate", mkatabaType: "Date", externalField: "Outlook.Event.DateTime", externalType: "dateTime", direction: "outbound", required: true },
      { id: "fm-ms-3", mkatabaField: "value", mkatabaType: "Number", externalField: "SharePoint.ListItem.ContractAmount", externalType: "currency", direction: "outbound", required: true },
      { id: "fm-ms-4", mkatabaField: "assignedOwner", mkatabaType: "String", externalField: "Graph.User.PrincipalName", externalType: "string", direction: "bidirectional", required: false },
    ],
    syncHistory: [
      { id: "sync-ms-1", timestamp: "Today at 04:45 PM", entityType: "Teams Adaptive Cards", direction: "outbound", status: "success", recordsProcessed: 4, durationMs: 290, details: "Dispatched 4 approval cards to #legal-counsel" },
      { id: "sync-ms-2", timestamp: "Today at 02:20 PM", entityType: "SharePoint Archival", direction: "outbound", status: "success", recordsProcessed: 9, durationMs: 1420, details: "Synchronized executed packages with Corporate Vault" },
    ],
  },

  // 3. SAP S/4HANA ENTERPRISE
  {
    id: "conn-sap-s4hana",
    slug: "sap-s4hana",
    name: "SAP S/4HANA Enterprise",
    category: "erp",
    vendor: "SAP SE",
    description: "Core ERP integration for automated Purchase Order (PO) generation, Business Partner (BP) validation, and General Ledger (GL) commitment budget verification.",
    iconText: "SAP",
    iconBg: "bg-blue-800",
    badge: "Core ERP",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://my-s4hana.mkataba.enterprise.sap.corp:443/sap/opu/odata4",
    clientId: "SAP_S4HANA_PRD_CLIENT_100",
    lastSync: "15 mins ago",
    recordsSynced: "482 Purchase Orders & 1,120 BPs",
    syncFrequency: "Bi-directional Event Mesh & Every 15 mins",
    healthRate: 99.7,
    scopes: [
      "API_PURCHASEORDER_PROCESS_SRV",
      "API_BUSINESS_PARTNER",
      "API_JOURNALENTRYCREATIONREQUEST_SRV"
    ],
    features: [
      "Automated PO creation (BAPI_PO_CREATE1 equivalent OData) upon agreement execution",
      "Real-time validation of supplier Business Partner ID and corporate tax PINs",
      "Pre-execution GL budget commitment reservation to prevent overspending",
      "Two-way invoice reconciliation against agreed contract payment schedules"
    ],
    fieldMappings: [
      { id: "fm-sap-1", mkatabaField: "contractNumber", mkatabaType: "String", externalField: "A_PurchaseOrder.PurchasingDocument", externalType: "CHAR(10)", direction: "bidirectional", required: true },
      { id: "fm-sap-2", mkatabaField: "value", mkatabaType: "Number", externalField: "A_PurchaseOrderItem.NetPriceAmount", externalType: "CURR(13,2)", direction: "outbound", required: true },
      { id: "fm-sap-3", mkatabaField: "currency", mkatabaType: "String", externalField: "A_PurchaseOrder.DocumentCurrency", externalType: "CUKY(5)", direction: "outbound", required: true },
      { id: "fm-sap-4", mkatabaField: "counterpartyTaxPin", mkatabaType: "String", externalField: "A_BusinessPartner.TaxNumber1", externalType: "CHAR(16)", direction: "inbound", required: true },
      { id: "fm-sap-5", mkatabaField: "effectiveDate", mkatabaType: "Date", externalField: "A_PurchaseOrder.ValidityStartDate", externalType: "DATS(8)", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-sap-1", timestamp: "Today at 04:35 PM", entityType: "Purchase Orders", direction: "outbound", status: "success", recordsProcessed: 5, durationMs: 840, details: "Created 5 POs for executed SaaS & Cloud MSAs" },
      { id: "sync-sap-2", timestamp: "Today at 01:00 PM", entityType: "Business Partners", direction: "inbound", status: "success", recordsProcessed: 28, durationMs: 1100, details: "Synced verified tax status for East African suppliers" },
    ],
  },

  // 4. SAP ARIBA SOURCING
  {
    id: "conn-sap-ariba",
    slug: "sap-ariba",
    name: "SAP Ariba Sourcing & Procurement",
    category: "erp",
    vendor: "SAP SE",
    description: "Sourcing event synchronization: converts awarded Ariba RFP/tender bids directly into Mkataba contracting drafts, and publishes executed contracts back to Ariba Contract Workspaces.",
    iconText: "ARIBA",
    iconBg: "bg-sky-700",
    badge: "Sourcing",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://openapi.ariba.com/api/contract-workspace-management/v1",
    clientId: "ariba-mkataba-sourcing-workspace-prod",
    lastSync: "32 mins ago",
    recordsSynced: "38 Sourcing Workspaces",
    syncFrequency: "Webhook & Hourly Batch",
    healthRate: 99.6,
    scopes: [
      "contract.workspace.read",
      "contract.workspace.write",
      "sourcing.event.read"
    ],
    features: [
      "Convert won RFP tenders into structured contract drafts with vendor line-items",
      "Bi-directional clause playbook sync between Ariba and Mkataba Clause Library",
      "Contract compliance status sync back into Ariba Procurement catalogs"
    ],
    fieldMappings: [
      { id: "fm-ariba-1", mkatabaField: "title", mkatabaType: "String", externalField: "ContractWorkspace.Title", externalType: "string", direction: "bidirectional", required: true },
      { id: "fm-ariba-2", mkatabaField: "value", mkatabaType: "Number", externalField: "ContractWorkspace.AgreedAmount", externalType: "currency", direction: "outbound", required: true },
      { id: "fm-ariba-3", mkatabaField: "counterpartyName", mkatabaType: "String", externalField: "Supplier.VendorName", externalType: "string", direction: "inbound", required: true },
    ],
    syncHistory: [
      { id: "sync-ariba-1", timestamp: "Today at 03:10 PM", entityType: "Tender Awards", direction: "inbound", status: "success", recordsProcessed: 2, durationMs: 620, details: "Imported 2 won IT infrastructure tender packages" }
    ],
  },

  // 5. SAP SUCCESSFACTORS
  {
    id: "conn-sap-successfactors",
    slug: "sap-successfactors",
    name: "SAP SuccessFactors HCM",
    category: "erp",
    vendor: "SAP SE",
    description: "Automates employment contracts, executive compensation agreements, non-solicitation, and IP assignments directly connected to HR recruitment and onboarding workflows.",
    iconText: "SF-HR",
    iconBg: "bg-teal-700",
    badge: "HR Vault",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://api.successfactors.eu/odata/v2",
    clientId: "sf-hr-vault-mkataba-integration",
    lastSync: "1 hour ago",
    recordsSynced: "128 Executive & Staff Dossiers",
    syncFrequency: "Scheduled Daily at 02:00 UTC",
    healthRate: 99.9,
    scopes: [
      "User.Read",
      "EmployeeData.EmploymentDetails.ReadWrite",
      "Onboarding.Compliance.Write"
    ],
    features: [
      "Confidential HR Vault encryption ensuring zero unauthorized visibility",
      "Automated offer letter and IP assignment generation upon candidate selection",
      "Onboarding completion trigger upon successful biometric e-signature execution"
    ],
    fieldMappings: [
      { id: "fm-sfhr-1", mkatabaField: "assignedOwner", mkatabaType: "String", externalField: "PerPersonal.displayName", externalType: "string", direction: "inbound", required: true },
      { id: "fm-sfhr-2", mkatabaField: "effectiveDate", mkatabaType: "Date", externalField: "EmpEmployment.startDate", externalType: "date", direction: "bidirectional", required: true },
    ],
    syncHistory: [
      { id: "sync-sfhr-1", timestamp: "Today at 02:00 PM", entityType: "Employment Agreements", direction: "bidirectional", status: "success", recordsProcessed: 12, durationMs: 740, details: "Processed 12 signed offer letters and NDA assignments" }
    ],
  },

  // 6. SAP CONCUR EXPENSES
  {
    id: "conn-sap-concur",
    slug: "sap-concur",
    name: "SAP Concur",
    category: "erp",
    vendor: "SAP SE",
    description: "Matches vendor expense reports, contractor billing vouchers, and travel reimbursements against approved contract spending limits and SLA milestones.",
    iconText: "CONCUR",
    iconBg: "bg-blue-900",
    badge: "Expenses",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://us.api.concursolutions.com/api/v3.0",
    clientId: "concur-mkataba-reconciliation-client",
    lastSync: "2 hours ago",
    recordsSynced: "94 Expense Entries",
    syncFrequency: "Every 4 Hours",
    healthRate: 99.5,
    scopes: ["expense.report.read", "vendor.invoice.read"],
    features: [
      "Automatic reconciliation of contractor expense claims against Master Service Agreement caps",
      "Flagging invoice items that exceed contracted rate cards or daily per-diem limits"
    ],
    fieldMappings: [
      { id: "fm-concur-1", mkatabaField: "contractNumber", mkatabaType: "String", externalField: "Report.CustomFieldContractId", externalType: "string", direction: "bidirectional", required: true },
      { id: "fm-concur-2", mkatabaField: "value", mkatabaType: "Number", externalField: "Report.ApprovedAmount", externalType: "number", direction: "inbound", required: true },
    ],
    syncHistory: [
      { id: "sync-concur-1", timestamp: "Today at 01:00 PM", entityType: "Expense Claims", direction: "inbound", status: "success", recordsProcessed: 18, durationMs: 490, details: "Validated 18 contractor expense vouchers" }
    ],
  },

  // 7. SAP ECC 6.0 (LEGACY RFC & BAPI GATEWAY)
  {
    id: "conn-sap-ecc",
    slug: "sap-ecc",
    name: "SAP ECC 6.0 Legacy RFC / BAPI",
    category: "erp",
    vendor: "SAP SE",
    description: "Enterprise connectivity for organizations running on-premise SAP ECC 6.0 via secure RFC / BAPI and NetWeaver RFC SDK gateways.",
    iconText: "ECC",
    iconBg: "bg-slate-700",
    badge: "Legacy RFC",
    status: "connected",
    authType: "mtls_rfc",
    environment: "production",
    baseUrl: "saprfc://10.200.14.88:3300/sap/ecc_prd",
    lastSync: "4 hours ago",
    recordsSynced: "148 Legacy POs",
    syncFrequency: "Nightly Batch at 23:00 UTC",
    healthRate: 98.9,
    scopes: ["BAPI_PO_CREATE1", "BAPI_INCOMINGINVOICE_CREATE", "BAPI_VENDOR_GETDETAIL"],
    features: [
      "Native RFC function module invocations without cloud dependency",
      "Direct integration with SAP ECC Materials Management (MM) and Sales & Distribution (SD)"
    ],
    fieldMappings: [
      { id: "fm-ecc-1", mkatabaField: "contractNumber", mkatabaType: "String", externalField: "BAPIEKKOC-PO_NUMBER", externalType: "CHAR(10)", direction: "bidirectional", required: true },
    ],
    syncHistory: [
      { id: "sync-ecc-1", timestamp: "Yesterday at 11:00 PM", entityType: "Nightly BAPI Batch", direction: "outbound", status: "success", recordsProcessed: 148, durationMs: 4200, details: "Nightly batch synchronization completed" }
    ],
  },

  // 8. DOCUSIGN ESIGNATURE
  {
    id: "conn-docusign",
    slug: "docusign",
    name: "DocuSign eSignature",
    category: "esign",
    vendor: "DocuSign Inc.",
    description: "External fallback signer envelope dispatch for enterprise counterparties requiring DocuSign portals, Connect Webhook callbacks, and anchor tag positioning.",
    iconText: "DS",
    iconBg: "bg-amber-600",
    badge: "eSign",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://na4.docusign.net/restapi/v2.1",
    clientId: "e8812c-mkataba-docusign-integrator-key",
    lastSync: "12 mins ago",
    recordsSynced: "84 Envelopes Active",
    syncFrequency: "Real-time DocuSign Connect Webhook",
    healthRate: 99.9,
    scopes: ["signature", "extended"],
    features: [
      "Automated anchor tagging (\\s1\\, \\d1\\, \\t1\\) for automated signature positioning",
      "Real-time signature status callbacks via DocuSign Connect Webhooks",
      "Automatic retrieval and SHA-256 validation of the Completion Certificate"
    ],
    fieldMappings: [
      { id: "fm-ds-1", mkatabaField: "title", mkatabaType: "String", externalField: "Envelope.EmailSubject", externalType: "string", direction: "outbound", required: true },
      { id: "fm-ds-2", mkatabaField: "counterpartyEmail", mkatabaType: "String", externalField: "Recipient.Email", externalType: "string", direction: "outbound", required: true },
      { id: "fm-ds-3", mkatabaField: "counterpartyName", mkatabaType: "String", externalField: "Recipient.Name", externalType: "string", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-ds-1", timestamp: "Today at 04:10 PM", entityType: "Envelope Completed", direction: "inbound", status: "success", recordsProcessed: 1, durationMs: 280, details: "Envelope MKT-2026-089 signed by Safaricom PLC" }
    ],
  },

  // 9. ADOBE SIGN (ACROBAT SIGN)
  {
    id: "conn-adobe-sign",
    slug: "adobe-sign",
    name: "Adobe Sign (Acrobat Sign)",
    category: "esign",
    vendor: "Adobe Inc.",
    description: "Enterprise e-signature delivery compliant with global statutory regulations (eIDAS, ESIGN Act, and African Electronic Transactions Acts).",
    iconText: "AD",
    iconBg: "bg-red-600",
    badge: "eSign",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://api.na1.adobesign.com/api/rest/v6",
    clientId: "ADOBE_SIGN_MKATABA_PROD_APP",
    lastSync: "45 mins ago",
    recordsSynced: "32 Agreements Active",
    syncFrequency: "Real-time Adobe Sign Webhook",
    healthRate: 99.8,
    scopes: ["agreement_read", "agreement_write", "agreement_send"],
    features: [
      "Direct document agreement creation with multi-recipient routing order",
      "Automated webhook notifications on viewing, signing, and document completion",
      "Download audit trail and cryptographically signed PDF copy"
    ],
    fieldMappings: [
      { id: "fm-as-1", mkatabaField: "title", mkatabaType: "String", externalField: "agreement.name", externalType: "string", direction: "outbound", required: true },
      { id: "fm-as-2", mkatabaField: "counterpartyEmail", mkatabaType: "String", externalField: "participantSetsInfo.memberInfos.email", externalType: "string", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-as-1", timestamp: "Today at 03:40 PM", entityType: "Agreement Dispatched", direction: "outbound", status: "success", recordsProcessed: 2, durationMs: 410, details: "Sent 2 NDAs to external counsel" }
    ],
  },

  // 10. SALESFORCE SALES CLOUD & CPQ
  {
    id: "conn-salesforce",
    slug: "salesforce",
    name: "Salesforce CRM & CPQ",
    category: "crm",
    vendor: "Salesforce Inc.",
    description: "Bi-directional deal flow: 1-click contract generation from Salesforce Opportunities, CPQ quote-to-contract generation, and deal stage automation to Closed-Won.",
    iconText: "SFDC",
    iconBg: "bg-sky-500",
    badge: "CRM",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://mkataba-enterprise.my.salesforce.com/services/data/v59.0",
    clientId: "3MVG9_mkataba_connected_app_client_id",
    lastSync: "6 mins ago",
    recordsSynced: "1,248 Accounts & 312 Opportunities",
    syncFrequency: "Real-time Salesforce Streaming API",
    healthRate: 99.9,
    scopes: ["api", "refresh_token", "offline_access"],
    features: [
      "1-Click 'Generate Agreement' button embedded directly inside Salesforce Opportunity page",
      "Automatically populate contract value, account details, line items, and terms from CPQ",
      "Automatically advance Opportunity stage to 'Closed Won' upon e-signature completion"
    ],
    fieldMappings: [
      { id: "fm-sfdc-1", mkatabaField: "title", mkatabaType: "String", externalField: "Opportunity.Name", externalType: "string", direction: "bidirectional", required: true },
      { id: "fm-sfdc-2", mkatabaField: "value", mkatabaType: "Number", externalField: "Opportunity.Amount", externalType: "currency", direction: "bidirectional", required: true },
      { id: "fm-sfdc-3", mkatabaField: "counterpartyName", mkatabaType: "String", externalField: "Account.Name", externalType: "string", direction: "inbound", required: true },
      { id: "fm-sfdc-4", mkatabaField: "effectiveDate", mkatabaType: "Date", externalField: "Opportunity.CloseDate", externalType: "date", direction: "inbound", required: true },
    ],
    syncHistory: [
      { id: "sync-sfdc-1", timestamp: "Today at 04:40 PM", entityType: "Opportunity Sync", direction: "bidirectional", status: "success", recordsProcessed: 14, durationMs: 380, details: "Updated 14 opportunities to Closed-Won" }
    ],
  },

  // 11. HUBSPOT CRM
  {
    id: "conn-hubspot",
    slug: "hubspot",
    name: "HubSpot CRM",
    category: "crm",
    vendor: "HubSpot Inc.",
    description: "Sync deals, companies, and contacts into Mkataba's commercial agreement intake pipeline, with automated stage advancement upon signing.",
    iconText: "HS",
    iconBg: "bg-orange-600",
    badge: "CRM",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://api.hubapi.com/crm/v3",
    clientId: "hubspot-mkataba-crm-integration-id",
    lastSync: "25 mins ago",
    recordsSynced: "410 Companies & Deals",
    syncFrequency: "Every 15 mins",
    healthRate: 99.7,
    scopes: ["crm.objects.deals.read", "crm.objects.deals.write", "crm.objects.contacts.read"],
    features: [
      "Synchronize HubSpot Deals to author commercial order forms and SLA documents",
      "Attach signed agreement PDF link directly to the HubSpot Deal timeline"
    ],
    fieldMappings: [
      { id: "fm-hs-1", mkatabaField: "title", mkatabaType: "String", externalField: "dealname", externalType: "string", direction: "bidirectional", required: true },
      { id: "fm-hs-2", mkatabaField: "value", mkatabaType: "Number", externalField: "amount", externalType: "number", direction: "inbound", required: true },
    ],
    syncHistory: [
      { id: "sync-hs-1", timestamp: "Today at 03:50 PM", entityType: "Deal Intake", direction: "inbound", status: "success", recordsProcessed: 5, durationMs: 240, details: "Pulled 5 qualified commercial deals" }
    ],
  },

  // 12. ORACLE NETSUITE ERP
  {
    id: "conn-netsuite",
    slug: "oracle-netsuite",
    name: "Oracle NetSuite ERP",
    category: "finance",
    vendor: "Oracle Corporation",
    description: "Enterprise financial ERP synchronization: Vendor Bills, Purchase Orders, Expense Amortization Schedules, and Subsidiary Entities.",
    iconText: "NS",
    iconBg: "bg-indigo-700",
    badge: "Finance ERP",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://98412.suitetalk.api.netsuite.com/services/rest/record/v1",
    clientId: "netsuite-mkataba-suitetalk-app",
    lastSync: "38 mins ago",
    recordsSynced: "248 Vendor Bills",
    syncFrequency: "Hourly Sync",
    healthRate: 99.6,
    scopes: ["restlets", "rest_webservices"],
    features: [
      "Synchronize multi-subsidiary billing entities with Mkataba operating subsidiaries",
      "Post automated vendor bills and amortize contract value over subscription terms"
    ],
    fieldMappings: [
      { id: "fm-ns-1", mkatabaField: "contractNumber", mkatabaType: "String", externalField: "purchaseOrder.tranId", externalType: "string", direction: "bidirectional", required: true },
      { id: "fm-ns-2", mkatabaField: "value", mkatabaType: "Number", externalField: "purchaseOrder.total", externalType: "currency", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-ns-1", timestamp: "Today at 03:30 PM", entityType: "Vendor Bills", direction: "outbound", status: "success", recordsProcessed: 8, durationMs: 910, details: "Generated 8 billing records in NetSuite" }
    ],
  },

  // 13. QUICKBOOKS & XERO CLOUD ACCOUNTING
  {
    id: "conn-qbo-xero",
    slug: "quickbooks-xero",
    name: "QuickBooks & Xero Accounting",
    category: "finance",
    vendor: "Intuit & Xero",
    description: "Automated invoice creation and payment reconciliation against contract milestones for regional operating subsidiaries in East and Southern Africa.",
    iconText: "QB",
    iconBg: "bg-emerald-600",
    badge: "Accounting",
    status: "connected",
    authType: "oauth2",
    environment: "production",
    baseUrl: "https://quickbooks.api.intuit.com/v3/company/913034",
    clientId: "qbo-mkataba-regional-accounting-key",
    lastSync: "1 hour ago",
    recordsSynced: "112 Invoices Reconciled",
    syncFrequency: "Daily Batch",
    healthRate: 99.4,
    scopes: ["com.intuit.quickbooks.accounting"],
    features: [
      "Automatically generate Accounts Receivable invoices upon milestone completion",
      "Reconcile invoice settlement status back to contract dashboard"
    ],
    fieldMappings: [
      { id: "fm-qbo-1", mkatabaField: "title", mkatabaType: "String", externalField: "Invoice.DocNumber", externalType: "string", direction: "outbound", required: true },
    ],
    syncHistory: [
      { id: "sync-qbo-1", timestamp: "Today at 02:40 PM", entityType: "Invoices", direction: "outbound", status: "success", recordsProcessed: 6, durationMs: 380, details: "Posted 6 milestone invoices to QuickBooks" }
    ],
  },
];

export const MOCK_WEBHOOKS: WebhookSubscription[] = [
  {
    id: "wh-1",
    name: "Corporate ERP Event Bridge",
    targetUrl: "https://api.enterprise.mkataba.com/webhooks/contract-events",
    events: ["agreement.created", "agreement.executed", "agreement.terminated"],
    status: "active",
    secretPreview: "whsec_9941a8...3b21",
    successRate: 99.8,
    totalDeliveries: 14280,
    lastDelivery: "4 mins ago",
    lastStatusCode: 200,
  },
  {
    id: "wh-2",
    name: "Slack & Microsoft Teams Notifications Hook",
    targetUrl: "https://notifications.mkataba.ai/webhooks/slack-teams",
    events: ["approval.requested", "approval.approved", "risk.detected"],
    status: "active",
    secretPreview: "whsec_2288cc...7710",
    successRate: 100.0,
    totalDeliveries: 4120,
    lastDelivery: "12 mins ago",
    lastStatusCode: 200,
  },
  {
    id: "wh-3",
    name: "Security SIEM & Audit Lake Forwarder",
    targetUrl: "https://siem-collector.mkataba.ai/v1/audit/contracts",
    events: ["vault.accessed", "signature.executed", "policy.updated"],
    status: "active",
    secretPreview: "whsec_77ff11...99aa",
    successRate: 99.9,
    totalDeliveries: 89400,
    lastDelivery: "Just now",
    lastStatusCode: 200,
  },
];

export const MOCK_API_KEYS: ApiKeyRecord[] = [
  {
    id: "key-1",
    name: "Production Backend Service Key",
    keyPrefix: "mkt_live_884192...",
    role: "System Administrator",
    scopes: ["agreements:read", "agreements:write", "signatures:execute", "parties:read"],
    status: "active",
    createdAt: "2026-01-15",
    lastUsedAt: "Just now",
    expiresAt: "2027-01-15",
  },
  {
    id: "key-2",
    name: "Salesforce Middleware Sync Agent",
    keyPrefix: "mkt_live_331199...",
    role: "Integration Specialist",
    scopes: ["agreements:create", "agreements:intake", "parties:create"],
    status: "active",
    createdAt: "2026-03-01",
    lastUsedAt: "6 mins ago",
    expiresAt: "2027-03-01",
  },
  {
    id: "key-3",
    name: "External Auditor Read-Only Token",
    keyPrefix: "mkt_live_554422...",
    role: "Security Auditor",
    scopes: ["agreements:read", "audit:inspect"],
    status: "active",
    createdAt: "2026-06-10",
    lastUsedAt: "Yesterday",
    expiresAt: "2026-12-31",
  },
];
