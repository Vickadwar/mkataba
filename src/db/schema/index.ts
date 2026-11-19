/**
 * ============================================================================
 * DOMAIN: Master Schema Barrel Export
 * FILE: src/db/schema/index.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Drizzle ORM and Drizzle Kit require a unified schema namespace for database
 * migrations (`drizzle-kit generate`, `drizzle-kit push`), relational query building
 * (`db.query.agreements.findMany({ with: { ... } })`), and database introspection (`drizzle-kit studio`).
 * This master barrel file aggregates all domain-split tables, relational graphs,
 * extensible constants, custom column helpers, and inferred TypeScript models into a
 * single cohesive export while preserving modular file architecture.
 */

// 1. Shared Constants & Column Helpers
export * from './enums';
export * from './helpers';

// 2. Core Identity, RBAC & Multi-Tenancy
export * from './core';

// 3. Counterparties & Addresses
export * from './parties';

// 4. Agreements & Contract Records
export * from './agreements';

// 5. Templates, Clauses & Playbooks
export * from './templates';

// 6. Authoring, Redlining & Negotiation
export * from './authoring';

// 7. Workflows, Approvals & E-Signatures
export * from './workflows';

// 8. Obligations, Invoices & Performance
export * from './obligations';

// 9. Financials, Multi-Currency, Price Books & Taxation
export * from './financials';

// 10. Geography, Administrative Divisions & Legal Jurisdictions
export * from './geo';

// 11. SaaS Platform Administration, Subscriptions & Metered Billing
export * from './saas';

// 12. Contract Calendar, Deadlines, Milestones & External Sync
export * from './calendar';

// 13. Risk Assessment & Regulatory Compliance
export * from './risks';

// 14. Analytics, Reporting & Telemetry
export * from './analytics';

// 15. Embedded AI, Vector Search & Agentic Intelligence
export * from './ai';

// 16. External Systems, Webhooks & Integrations
export * from './integrations';

// 17. Multi-Channel Communications, Notifications, Mentions & Deal Inbox Chat
export * from './communications';

// 18. Intellectual Property, Trademarks & Brand Assets
export * from './ip';

// 19. Dynamic Forms, Departmental Requisitions & Electronic Intake
export * from './forms';

// 20. Universal Custom Fields & Multi-Industry Blueprints
export * from './custom-fields';

// 21. Enterprise Governance, Delegation of Authority & Audit Certificates
export * from './governance';

// 22. Better Auth Identity, Sessions, Multi-Tenancy, 2FA, Passkeys & SSO
export * from './auth';

// 23. 10-Stage Contract Lifecycle Enterprise Extensions
export * from './lifecycle';

