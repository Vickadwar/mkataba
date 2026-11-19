/**
 * ============================================================================
 * DOMAIN: Dynamic OpenAPI 3.1 Specification Generator
 * FILE: src/server/openapi.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * An enterprise API gateway requires rich, interactive documentation.
 * This module generates an exhaustive OpenAPI 3.1 specification for all 16 domains,
 * all 196 database entities, standard CRUD operations, pagination parameters,
 * and specialized nested sub-resources for Scalar UI rendering at `/api/docs`.
 */

export interface OpenApiResource {
  path: string;
  tag: string;
  description: string;
  hasId?: boolean;
}

export interface DomainDefinition {
  basePath: string;
  tag: string;
  description: string;
  resources: Array<{ path: string; name: string }>;
  subResources?: Array<{ path: string; method: 'get' | 'post'; summary: string; description: string }>;
}

export const DOMAINS: DomainDefinition[] = [
  {
    basePath: '/agreements',
    tag: 'Agreements',
    description: 'Contract repository, semantic versioning, documents, commercial terms, and hierarchy',
    resources: [
      { path: '/agreements', name: 'Agreements' },
      { path: '/contract-types', name: 'Contract Types' },
      { path: '/contract-statuses', name: 'Contract Statuses' },
      { path: '/contract-versions', name: 'Contract Versions' },
      { path: '/contract-documents', name: 'Contract Documents' },
      { path: '/contract-metadata', name: 'Contract Metadata' },
      { path: '/contract-relationships', name: 'Contract Relationships' },
      { path: '/contract-parties', name: 'Contract Counterparties' },
      { path: '/contract-terms', name: 'Contract Terms' },
      { path: '/contract-intakes', name: 'Contract Intakes' },
    ],
    subResources: [
      { path: '/agreements/{id}/versions', method: 'get', summary: 'List Agreement Versions', description: 'Returns semantic version history' },
      { path: '/agreements/{id}/documents', method: 'get', summary: 'List Agreement Documents', description: 'Returns physical document artifacts' },
      { path: '/agreements/{id}/parties', method: 'get', summary: 'List Agreement Parties', description: 'Returns bound commercial parties' },
      { path: '/agreements/{id}/terms', method: 'get', summary: 'List Agreement Terms', description: 'Returns structured legal and financial terms' },
      { path: '/agreements/{id}/metadata', method: 'get', summary: 'List Agreement Metadata', description: 'Returns custom key-value tags' },
      { path: '/agreements/{id}/hierarchy', method: 'get', summary: 'Traverse Agreement Hierarchy', description: 'Returns parent MSAs and child SOWs' },
    ],
  },
  {
    basePath: '/lifecycle',
    tag: 'Lifecycle',
    description: '10-Stage Contract Lifecycle: Ingestion, word sync, diffing, amendments, renewals, terminations',
    resources: [
      { path: '/ingestion-sources', name: 'Ingestion Sources' },
      { path: '/ingestion-batch-jobs', name: 'Ingestion Batch Jobs' },
      { path: '/collaborative-sessions', name: 'Collaborative Presence Sessions' },
      { path: '/word-sync-sessions', name: 'Word 365 Add-in Sync Sessions' },
      { path: '/guest-access-tokens', name: 'Counterparty Magic Link Guest Tokens' },
      { path: '/diff-runs', name: 'Contract Diff Comparison Runs' },
      { path: '/conditional-rules', name: 'Template Conditional Assembly Rules' },
      { path: '/contract-packages', name: 'Commercial Deal Packages' },
      { path: '/clause-dependencies', name: 'Clause Dependency Rules' },
      { path: '/approval-quorums', name: 'Approval Quorum Configurations' },
      { path: '/approval-escalation-rules', name: 'Approval Escalation Timers' },
      { path: '/approval-bypass-rules', name: 'Approval Fast-Track Bypass Rules' },
      { path: '/esign-fields', name: 'E-Sign Field Coordinates' },
      { path: '/signer-verifications', name: 'Signer 2FA Verification Factors' },
      { path: '/signature-witnesses', name: 'Signature Witnesses' },
      { path: '/sla-incidents', name: 'SLA Downtime Incidents' },
      { path: '/deliverable-acceptances', name: 'Deliverable Sign-Off Acceptances' },
      { path: '/amendments', name: 'Contract Amendments' },
      { path: '/amendment-clause-actions', name: 'Amendment Clause Operations' },
      { path: '/price-indexations', name: 'Inflation / CPI Price Indexations' },
      { path: '/renewal-decisions', name: 'Renewal Decision Records' },
      { path: '/termination-protocols', name: 'Termination Offboarding Protocols' },
      { path: '/compliance-screenings', name: 'Sanctions & PEP Compliance Screenings' },
      { path: '/statutory-checklists', name: 'Statutory Regulatory Checklists' },
      { path: '/insurance-certificates', name: 'Certificates of Insurance (COI)' },
      { path: '/vendor-scorecards', name: 'Vendor Performance Scorecards' },
      { path: '/financial-leakage', name: 'Contract Financial Leakage Tracking' },
      { path: '/legal-holds', name: 'Litigation Legal Holds' },
      { path: '/retention-policies', name: 'Contract Document Retention Policies' },
    ],
    subResources: [
      { path: '/amendments/{id}/actions', method: 'get', summary: 'List Amendment Clause Actions', description: 'Returns granular clause modifications' },
    ],
  },
  {
    basePath: '/iam',
    tag: 'Enterprise IAM',
    description: 'SAP composite roles, Frappe module profiles, AD SSO sync, TOTP 2FA, and Passkeys',
    resources: [
      { path: '/sessions', name: 'Active User Sessions' },
      { path: '/accounts', name: 'OAuth Accounts' },
      { path: '/verifications', name: 'Verification Tokens' },
      { path: '/organization-members', name: 'Organization Members' },
      { path: '/organization-invitations', name: 'Organization Invitations' },
      { path: '/two-factors', name: 'Two-Factor Credentials' },
      { path: '/passkeys', name: 'WebAuthn Passkeys' },
      { path: '/sso-providers', name: 'SSO SAML / OIDC Providers' },
      { path: '/role-profiles', name: 'SAP-Style Composite Role Profiles' },
      { path: '/role-profile-roles', name: 'Role Profile Bundled Roles' },
      { path: '/module-profiles', name: 'Frappe-Style Module Profiles' },
      { path: '/user-security-profiles', name: 'User Security Assignment Profiles' },
      { path: '/user-permission-restrictions', name: 'Row-Level User Permission Restrictions' },
      { path: '/directory-group-mappings', name: 'Active Directory / Entra Group Mappings' },
      { path: '/enterprise-security-policies', name: 'Enterprise Security Policies' },
    ],
    subResources: [
      { path: '/role-profiles/{id}/roles', method: 'get', summary: 'List Bundled Roles', description: 'Returns atomic roles assigned to composite profile' },
      { path: '/users/{id}/effective-permissions', method: 'get', summary: 'Compute Effective Permissions', description: 'Computes resolved SAP/Frappe permission matrix' },
      { path: '/users/sync-directory-groups', method: 'post', summary: 'Sync Active Directory Groups', description: 'Synchronizes user roles from Entra ID / Okta group tokens' },
    ],
  },
  {
    basePath: '/authoring',
    tag: 'Smart Authoring',
    description: 'Collaborative draft editing, tracked redline diffs, threaded clause commentary, and negotiation positions',
    resources: [
      { path: '/drafts', name: 'Working Drafts' },
      { path: '/draft-sections', name: 'Modular Draft Sections' },
      { path: '/revisions', name: 'Document Snapshot Revisions' },
      { path: '/redlines', name: 'Tracked Redline Diffs' },
      { path: '/comments', name: 'Inline Margin Comments' },
      { path: '/change-requests', name: 'Formal Change Requests' },
      { path: '/negotiation-sessions', name: 'Negotiation Rounds' },
      { path: '/negotiation-positions', name: 'Commercial Negotiation Positions' },
    ],
    subResources: [
      { path: '/drafts/{id}/sections', method: 'get', summary: 'List Draft Sections', description: 'Returns structured sections of contract draft' },
      { path: '/revisions/{id}/redlines', method: 'get', summary: 'List Revision Redlines', description: 'Returns tracked insertions and deletions' },
      { path: '/drafts/{id}/comments', method: 'get', summary: 'List Draft Comments', description: 'Returns threaded discussions on draft' },
    ],
  },
  {
    basePath: '/workflows',
    tag: 'Approval Workflows',
    description: 'Multi-tiered governance workflows, approval quorums, task assignments, and e-sign envelopes',
    resources: [
      { path: '/workflows', name: 'Workflow Templates' },
      { path: '/workflow-steps', name: 'Workflow Steps' },
      { path: '/workflow-instances', name: 'Workflow Executions' },
      { path: '/approvals', name: 'Approval Decision Records' },
      { path: '/approval-rules', name: 'Conditional Approval Rules' },
      { path: '/approval-conditions', name: 'Approval Branching Conditions' },
      { path: '/tasks', name: 'Governance Tasks' },
      { path: '/task-assignments', name: 'Task User Assignments' },
      { path: '/signatures', name: 'Cryptographic Signatures' },
      { path: '/esign-envelopes', name: 'E-Sign Digital Envelopes' },
      { path: '/signers', name: 'Envelope Signatory Parties' },
    ],
    subResources: [
      { path: '/workflows/{id}/steps', method: 'get', summary: 'List Workflow Steps', description: 'Returns sequential approval steps' },
      { path: '/esign-envelopes/{id}/signers', method: 'get', summary: 'List Envelope Signers', description: 'Returns designated signing parties' },
    ],
  },
  {
    basePath: '/ai',
    tag: 'AI Studio & Vector Search',
    description: 'Google Gemini LLM pipelines, pgvector 1536-dim semantic search, clause extraction, and autonomous review agents',
    resources: [
      { path: '/models', name: 'AI Models' },
      { path: '/model-versions', name: 'AI Model Versions' },
      { path: '/prompts', name: 'Prompt Catalog' },
      { path: '/prompt-templates', name: 'Prompt Templates' },
      { path: '/runs', name: 'AI Inference Runs' },
      { path: '/inferences', name: 'Raw Inferences' },
      { path: '/extractions', name: 'Clause Extractions' },
      { path: '/extracted-fields', name: 'Extracted Field Entities' },
      { path: '/embeddings', name: 'Vector Embeddings' },
      { path: '/document-chunks', name: 'Document Text Chunks' },
      { path: '/summaries', name: 'Executive Summaries' },
      { path: '/risk-scores', name: 'AI Risk Scores' },
      { path: '/clause-classifications', name: 'Clause Classifications' },
      { path: '/recommendations', name: 'Legal Recommendations' },
      { path: '/suggestions', name: 'Drafting Suggestions' },
      { path: '/chat-sessions', name: 'Contract Q&A Chat Sessions' },
      { path: '/chat-messages', name: 'Chat Messages' },
      { path: '/feedback', name: 'RLHF Feedback' },
      { path: '/training-data', name: 'Fine-Tuning Dataset' },
      { path: '/evaluation-metrics', name: 'Evaluation Benchmarks' },
      { path: '/tools', name: 'Agent Tool Definitions' },
      { path: '/agents', name: 'Autonomous Review Agents' },
      { path: '/tool-calls', name: 'Agent Tool Execution Traces' },
      { path: '/workflow-triggers', name: 'AI Workflow Event Triggers' },
      { path: '/audit-logs', name: 'AI Governance Audit Trail' },
    ],
    subResources: [
      { path: '/chat-sessions/{id}/messages', method: 'get', summary: 'Get Chat Session History', description: 'Returns conversation message transcript' },
      { path: '/chat-sessions/{id}/messages/send', method: 'post', summary: 'Send Chat Message to Gemini', description: 'Executes conversational query over contract' },
      { path: '/extractions/{id}/fields', method: 'get', summary: 'Get Extracted Fields', description: 'Returns key-value structured clauses' },
      { path: '/agents/{id}/tool-calls', method: 'get', summary: 'Get Agent Tool Calls', description: 'Returns autonomous tool execution logs' },
      { path: '/runs/trigger', method: 'post', summary: 'Trigger AI Contract Review', description: 'Launches Gemini review and extraction pipeline' },
    ],
  },
  {
    basePath: '/obligations',
    tag: 'Obligations & Milestones',
    description: 'Post-execution commitment tracking, SLAs, milestone deliverables, invoices, and performance metrics',
    resources: [
      { path: '/types', name: 'Obligation Types' },
      { path: '/obligations', name: 'Contract Obligations' },
      { path: '/slas', name: 'Service Level Agreements (SLAs)' },
      { path: '/milestones', name: 'Project Milestones' },
      { path: '/deliverables', name: 'Contract Deliverables' },
      { path: '/invoices', name: 'Commercial Invoices' },
      { path: '/payments', name: 'Payment Transactions' },
      { path: '/renewals', name: 'Contract Renewals' },
      { path: '/notices', name: 'Formal Contract Notices' },
      { path: '/reminders', name: 'Scheduled Reminders' },
      { path: '/performance-metrics', name: 'Vendor Performance Metrics' },
    ],
  },
  {
    basePath: '/compliance-risks',
    tag: 'Compliance & Risk Management',
    description: 'Statutory compliance, risk scoring, governance policies, and Delegation of Authority (DOA)',
    resources: [
      { path: '/risk-types', name: 'Risk Types' },
      { path: '/risks', name: 'Contract Risks' },
      { path: '/assessments', name: 'Risk Assessments' },
      { path: '/scores', name: 'Risk Scores' },
      { path: '/rules', name: 'Compliance Rules' },
      { path: '/checks', name: 'Compliance Checks' },
      { path: '/violations', name: 'Compliance Violations' },
      { path: '/policies', name: 'Corporate Policies' },
      { path: '/acknowledgements', name: 'Policy Acknowledgements' },
      { path: '/audit-findings', name: 'Audit Findings' },
      { path: '/approval-delegations', name: 'Approval Delegations' },
      { path: '/doa-matrix', name: 'Delegation of Authority Matrix' },
      { path: '/signature-certificates', name: 'Digital Signature Audit Certificates' },
    ],
  },
  {
    basePath: '/templates',
    tag: 'Templates & Clauses',
    description: 'Standard clause repository, tiered fallback ladders, and corporate negotiation playbooks',
    resources: [
      { path: '/clause-categories', name: 'Clause Categories' },
      { path: '/clauses', name: 'Standard Clauses' },
      { path: '/clause-versions', name: 'Clause Versions' },
      { path: '/clause-variants', name: 'Clause Variants' },
      { path: '/fallback-clauses', name: 'Fallback Clause Ladders' },
      { path: '/templates', name: 'Contract Templates' },
      { path: '/template-versions', name: 'Template Versions' },
      { path: '/template-fields', name: 'Dynamic Merge Fields' },
      { path: '/playbooks', name: 'Negotiation Playbooks' },
      { path: '/playbook-rules', name: 'Playbook Fallback Rules' },
    ],
    subResources: [
      { path: '/templates/{id}/versions', method: 'get', summary: 'List Template Versions', description: 'Returns version history for template' },
      { path: '/templates/{id}/fields', method: 'get', summary: 'List Template Dynamic Merge Fields', description: 'Returns dynamic merge tokens' },
    ],
  },
  {
    basePath: '/analytics',
    tag: 'Analytics & KPIs',
    description: 'Executive dashboards, cycle time bottlenecks across 10 stages, and deviation analyses',
    resources: [
      { path: '/kpis', name: 'Key Performance Indicators' },
      { path: '/reports', name: 'BI Reports' },
      { path: '/dashboards', name: 'Executive Dashboards' },
      { path: '/schedules', name: 'Automated Report Schedules' },
      { path: '/metrics', name: 'Productivity Metrics' },
      { path: '/cycle-times', name: 'Stage Cycle Velocity Times' },
      { path: '/deviation-analyses', name: 'Clause Deviation Analyses' },
      { path: '/saved-searches', name: 'Persisted Saved Searches' },
    ],
  },
  {
    basePath: '/financials',
    tag: 'Financials & Pricing',
    description: 'Multi-currency valuation (KES, USD, EUR), daily FX exchange rates, rate cards, and tax rates',
    resources: [
      { path: '/currencies', name: 'Currencies' },
      { path: '/exchange-rates', name: 'FX Exchange Rates' },
      { path: '/price-books', name: 'Price Books & Rate Cards' },
      { path: '/price-book-entries', name: 'Price Book Line Items' },
      { path: '/tax-rates', name: 'Tax Rates' },
    ],
    subResources: [
      { path: '/price-books/{id}/entries', method: 'get', summary: 'List Price Book Line Items', description: 'Returns unit prices and discount tiers' },
    ],
  },
  {
    basePath: '/forms',
    tag: 'Dynamic Forms & Intake',
    description: 'Self-service intake questionnaires, electronic department requisitions, and custom field extensions',
    resources: [
      { path: '/forms', name: 'Intake Forms' },
      { path: '/fields', name: 'Form Dynamic Fields' },
      { path: '/submissions', name: 'Form Submissions' },
      { path: '/signatures', name: 'Requisition Electronic Signatures' },
      { path: '/department-assignments', name: 'Department Routing Assignments' },
      { path: '/custom-field-definitions', name: 'Custom Field Definitions' },
      { path: '/custom-field-values', name: 'Custom Field Values' },
      { path: '/industry-blueprints', name: 'Vertical Industry Blueprints' },
    ],
    subResources: [
      { path: '/forms/{id}/fields', method: 'get', summary: 'List Form Fields', description: 'Returns dynamic question steps in order' },
      { path: '/forms/{id}/submissions', method: 'get', summary: 'List Form Submissions', description: 'Returns submitted intake payloads' },
    ],
  },
  {
    basePath: '/communications',
    tag: 'Communications & Collaboration',
    description: 'Contextual deal chat channels, notifications, @mentions, and email delivery status',
    resources: [
      { path: '/templates', name: 'Notification Templates' },
      { path: '/preferences', name: 'Notification Preferences' },
      { path: '/notifications', name: 'In-App Alerts' },
      { path: '/deliveries', name: 'Dispatch Delivery Logs' },
      { path: '/mentions', name: 'Collaborative User Mentions' },
      { path: '/conversations', name: 'Contract Deal Rooms' },
      { path: '/participants', name: 'Conversation Members' },
      { path: '/messages', name: 'Chat Messages' },
    ],
    subResources: [
      { path: '/conversations/{id}/messages', method: 'get', summary: 'List Deal Chat Messages', description: 'Returns threaded chat history' },
      { path: '/conversations/{id}/participants', method: 'get', summary: 'List Conversation Participants', description: 'Returns internal and external participants' },
    ],
  },
  {
    basePath: '/integrations',
    tag: 'Integrations & Webhooks',
    description: 'ERP/CRM connectors (Salesforce, SAP, NetSuite, Workday), scheduled sync jobs, and outbound webhooks',
    resources: [
      { path: '/systems', name: 'External Connectors' },
      { path: '/sync-jobs', name: 'Sync Execution Jobs' },
      { path: '/webhooks', name: 'Outbound Webhooks' },
      { path: '/api-keys', name: 'REST API Developer Keys' },
      { path: '/oauth-tokens', name: 'OAuth Connected Tokens' },
    ],
  },
  {
    basePath: '/parties-geo',
    tag: 'Counterparties & Jurisdictions',
    description: 'Counterparty master records, legal signatory contacts, addresses, sovereign courts, and trademarks',
    resources: [
      { path: '/companies', name: 'Counterparty Companies' },
      { path: '/contacts', name: 'Signatory Contacts' },
      { path: '/addresses', name: 'Physical Addresses' },
      { path: '/party-roles', name: 'Party Contractual Roles' },
      { path: '/countries', name: 'Sovereign Countries' },
      { path: '/administrative-divisions', name: 'Counties / States / Provinces' },
      { path: '/jurisdictions', name: 'Legal Jurisdictions' },
      { path: '/trademarks', name: 'Intellectual Property Trademarks' },
      { path: '/trademark-renewals', name: 'Trademark Renewals' },
      { path: '/calendar-events', name: 'Milestone Calendar Events' },
      { path: '/calendar-attendees', name: 'Calendar Attendees' },
      { path: '/calendar-integrations', name: 'External Calendar Sync' },
    ],
    subResources: [
      { path: '/companies/{id}/contacts', method: 'get', summary: 'List Company Contacts', description: 'Returns authorized corporate signatories' },
      { path: '/companies/{id}/addresses', method: 'get', summary: 'List Company Addresses', description: 'Returns headquarters and operational facilities' },
      { path: '/countries/{id}/divisions', method: 'get', summary: 'List Country Administrative Divisions', description: 'Returns states, counties, or provinces' },
    ],
  },
  {
    basePath: '/saas',
    tag: 'SaaS Platform & Tenant Ops',
    description: 'Multi-tenant subscription plans, usage metering, disaster recovery backups, teams, and immutable audit logs',
    resources: [
      { path: '/plans', name: 'Commercial SaaS Plans' },
      { path: '/subscriptions', name: 'Tenant Subscriptions' },
      { path: '/subscription-invoices', name: 'SaaS Billing Invoices' },
      { path: '/tenant-usage', name: 'Resource Usage Metering' },
      { path: '/feature-flags', name: 'Tenant Feature Toggles' },
      { path: '/platform-audit-logs', name: 'Platform Super-Admin Audit Logs' },
      { path: '/backups', name: 'Disaster Recovery Backups' },
      { path: '/organizations', name: 'Tenants / Holding Companies' },
      { path: '/users', name: 'User Directory' },
      { path: '/roles', name: 'Atomic RBAC Roles' },
      { path: '/permissions', name: 'Security Permissions' },
      { path: '/user-roles', name: 'User Role Assignments' },
      { path: '/departments', name: 'Business Units / Departments' },
      { path: '/teams', name: 'Departmental Teams' },
      { path: '/audit-logs', name: 'Enterprise Audit Trail' },
      { path: '/attachments', name: 'Universal File Attachments' },
      { path: '/settings', name: 'Tenant Configuration Settings' },
      { path: '/configured-integrations', name: 'Active Tenant Integrations' },
    ],
    subResources: [
      { path: '/organizations/{id}/departments', method: 'get', summary: 'List Organization Departments', description: 'Returns business units for organization' },
    ],
  },
];

/**
 * Builds a comprehensive, compliant OpenAPI 3.1 specification.
 */
export function generateOpenApiSpec(): Record<string, unknown> {
  const paths: Record<string, unknown> = {
    '/health': {
      get: {
        tags: ['System Health'],
        summary: 'Service Diagnostics & Operational Health',
        description: 'Returns connection status, total wired tables (196), and system version',
        responses: {
          '200': {
            description: 'API gateway is fully operational',
            content: { 'application/json': { schema: { type: 'object' } } },
          },
        },
      },
    },
  };

  const tags = [
    { name: 'System Health', description: 'API health checks and live diagnostics' },
    ...DOMAINS.map((d) => ({ name: d.tag, description: d.description })),
  ];

  for (const domain of DOMAINS) {
    // Generate CRUD routes for each resource
    for (const res of domain.resources) {
      const fullBasePath = `/api${domain.basePath}${res.path}`;
      const itemPath = `${fullBasePath}/{id}`;

      // Collection endpoint (GET / & POST /)
      paths[fullBasePath] = {
        get: {
          tags: [domain.tag],
          summary: `List ${res.name}`,
          description: `Returns paginated list of ${res.name} with multi-tenant isolation and soft-delete filtering.`,
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Page size limit (max 100)' },
            { name: 'include', in: 'query', schema: { type: 'string' }, description: 'Set to "true" to include related entities' },
          ],
          responses: {
            '200': { description: `Successfully retrieved ${res.name}` },
            '401': { description: 'Authentication required' },
            '403': { description: 'Module access denied by profile' },
          },
        },
        post: {
          tags: [domain.tag],
          summary: `Create ${res.name}`,
          description: `Inserts a new record into ${res.name} with Drizzle-Zod validation and tenant scoping.`,
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: {
            '201': { description: `${res.name} created successfully` },
            '400': { description: 'Input validation error' },
            '401': { description: 'Authentication required' },
          },
        },
      };

      // Item endpoint (GET /:id, PATCH /:id, DELETE /:id)
      paths[itemPath] = {
        get: {
          tags: [domain.tag],
          summary: `Get ${res.name} by ID`,
          description: `Retrieves a single ${res.name} entity by primary key.`,
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Entity UUID' },
            { name: 'include', in: 'query', schema: { type: 'string' }, description: 'Set to "true" to expand relations' },
          ],
          responses: {
            '200': { description: 'Entity found' },
            '404': { description: 'Entity not found' },
          },
        },
        patch: {
          tags: [domain.tag],
          summary: `Update ${res.name} by ID`,
          description: `Updates specific fields on ${res.name} with Drizzle-Zod partial schema validation.`,
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Entity UUID' },
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { type: 'object' } } },
          },
          responses: {
            '200': { description: 'Entity updated successfully' },
            '400': { description: 'Validation error' },
            '404': { description: 'Entity not found' },
          },
        },
        delete: {
          tags: [domain.tag],
          summary: `Delete ${res.name} by ID`,
          description: `Soft-deletes (or permanently purges if not soft-deleted) the ${res.name} record.`,
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Entity UUID' },
          ],
          responses: {
            '200': { description: 'Entity deleted successfully' },
            '404': { description: 'Entity not found' },
          },
        },
      };
    }

    // Generate specialized sub-resources
    if (domain.subResources) {
      for (const sub of domain.subResources) {
        const fullSubPath = `/api${domain.basePath}${sub.path}`;
        paths[fullSubPath] = {
          [sub.method]: {
            tags: [domain.tag],
            summary: sub.summary,
            description: sub.description,
            parameters: [
              { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' }, description: 'Parent Entity UUID' },
            ],
            responses: {
              '200': { description: 'Operation successful' },
              '401': { description: 'Authentication required' },
              '404': { description: 'Parent record not found' },
            },
          },
        };
      }
    }
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'Mkataba Enterprise Contract Lifecycle Management (CLM) API',
      version: '1.0.0',
      description:
        'Comprehensive, multi-tenant REST API gateway providing unified access across all 10 Contract Lifecycle stages and 196 enterprise database entities. Features SAP & Frappe style IAM governance, automated soft-delete filtering, pagination, and pgvector embeddings.',
      contact: {
        name: 'Mkataba Platform Architecture',
        url: 'https://mkataba.io',
      },
    },
    servers: [
      { url: '', description: 'Current Mkataba Environment' },
    ],
    tags,
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Better Auth Bearer Token or Session Cookie',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  };
}
