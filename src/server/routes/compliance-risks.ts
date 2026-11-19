/**
 * ============================================================================
 * DOMAIN ROUTER: Risk Management, Statutory Compliance & Governance
 * FILE: src/server/routes/compliance-risks.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Protects enterprise operations against regulatory sanctions, legal exposure,
 * liability caps, and governance non-compliance (Kenya DPA 2019, GDPR, Anti-Bribery).
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires 13 risk, compliance, and governance tables:
 *   1. riskTypes ('/risk-types')
 *   2. risks ('/risks')
 *   3. riskAssessments ('/assessments')
 *   4. riskScores ('/scores')
 *   5. complianceRules ('/rules')
 *   6. complianceChecks ('/checks')
 *   7. complianceViolations ('/violations')
 *   8. policies ('/policies')
 *   9. policyAcknowledgements ('/acknowledgements')
 *   10. auditFindings ('/audit-findings')
 *   11. approvalDelegations ('/approval-delegations')
 *   12. delegationOfAuthorityMatrix ('/doa-matrix')
 *   13. signatureAuditCertificates ('/signature-certificates')
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';

export const complianceRisksRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 13 Risk & Compliance Tables
// ----------------------------------------------------------------------------

complianceRisksRouter.route('/risk-types', createCrudRouter('riskTypes', schema.riskTypes, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/risks', createCrudRouter('risks', schema.risks, { moduleName: 'compliance_risk' }));
complianceRisksRouter.route('/assessments', createCrudRouter('riskAssessments', schema.riskAssessments, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/scores', createCrudRouter('riskScores', schema.riskScores, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/rules', createCrudRouter('complianceRules', schema.complianceRules, { moduleName: 'compliance_risk' }));
complianceRisksRouter.route('/checks', createCrudRouter('complianceChecks', schema.complianceChecks, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/violations', createCrudRouter('complianceViolations', schema.complianceViolations, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/policies', createCrudRouter('policies', schema.policies, { moduleName: 'compliance_risk' }));
complianceRisksRouter.route('/acknowledgements', createCrudRouter('policyAcknowledgements', schema.policyAcknowledgements, { moduleName: 'compliance_risk', tenantScoped: false }));
complianceRisksRouter.route('/audit-findings', createCrudRouter('auditFindings', schema.auditFindings, { moduleName: 'compliance_risk' }));

// Governance & Delegation of Authority
complianceRisksRouter.route('/approval-delegations', createCrudRouter('approvalDelegations', schema.approvalDelegations, { moduleName: 'workflows' }));
complianceRisksRouter.route('/doa-matrix', createCrudRouter('delegationOfAuthorityMatrix', schema.delegationOfAuthorityMatrix, { moduleName: 'workflows' }));
complianceRisksRouter.route('/signature-certificates', createCrudRouter('signatureAuditCertificates', schema.signatureAuditCertificates, { moduleName: 'execution', tenantScoped: false }));
