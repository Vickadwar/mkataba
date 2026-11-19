/**
 * =====================================================================================================
 * MKATABA ENTERPRISE CONTRACT LIFECYCLE MANAGEMENT (CLM) & ARCHITECTURE MASTER SPECIFICATION
 * =====================================================================================================
 *
 * This master database client integrates Supabase PostgreSQL, PgBouncer / Supavisor connection pooling,
 * and Drizzle ORM across all 196 schema tables.
 *
 * Mkataba's relational architecture is intentionally structured so that EVERY SINGLE TABLE serves a
 * dedicated, mission-critical purpose across the 10-Stage Contract Lifecycle or within the 6 System
 * Foundation Pillars (including SAP & Frappe style Enterprise User Governance, Active Directory SSO & 2FA).
 * Zero tables are redundant, dormant, or candidates for shelving.
 *
 * =====================================================================================================
 * PART 1: THE 10 CONTRACT LIFECYCLE STAGES & TABLE RELATIONSHIPS
 * =====================================================================================================
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 1: CONTRACT INITIATION & INGESTION (Intake, OCR, Classification & Parsing)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   How contracts enter Mkataba from internal business requests or legacy/external repositories.
 *   Enables self-service contract requests, multi-channel batch ingestion (email inbox, SFTP, ERP,
 *   bulk legacy archives), OCR processing, and automated ingestion routing.
 *
 * Tables & Relationships:
 *   1. contractIntakes ('contract_intakes')
 *      - Captures initial internal business requests with requester metadata, budget codes, and urgency.
 *      - Relates to 'agreements', 'users', 'organizations', and 'departments'.
 *   2. contractIngestionSources ('contract_ingestion_sources')
 *      - Configures automated ingestion endpoints (email listener, SFTP folder, S3 bucket, ERP webhook).
 *   3. ingestionBatchJobs ('ingestion_batch_jobs')
 *      - Manages asynchronous batch processing pipelines (unzipping, OCR queue, chunking, AI parsing).
 *      - Relates to 'contractIngestionSources' and 'organizations'.
 *   4. forms ('forms')
 *      - Self-service intake form builder defining custom questionnaire schemas for contract requests.
 *   5. formFields ('form_fields')
 *      - Individual dynamic fields, questions, validations, and conditional logic within intake forms.
 *   6. formSubmissions ('form_submissions')
 *      - Completed form payloads submitted by business users seeking contract generation or review.
 *   7. formSubmissionSignatures ('form_submission_signatures')
 *      - Initial acknowledgment signatures and requester sign-offs captured at the moment of intake.
 *   8. formDepartmentAssignments ('form_department_assignments')
 *      - Deterministic routing rules directing submitted forms to Legal, Procurement, HR, or Finance.
 *   9. customFieldDefinitions ('custom_field_definitions')
 *      - Tenant-configurable schema extensions for specialized contractual attributes.
 *   10. customFieldValues ('custom_field_values')
 *       - Polymorphic instance storage of custom field values linked to agreements, intakes, or parties.
 *   11. industryBlueprints ('industry_blueprints')
 *       - Pre-packaged vertical templates & intake workflows (Energy, Telecom, Banking, Construction).
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 2: CONTRACT CREATION & SMART AUTHORING (Playbooks, Templates & Dynamic Clauses)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Enables enterprise-grade contract drafting using standardized templates, modular clause libraries,
 *   conditional logic rules, fallback positions, and cross-contract packaging.
 *
 * Tables & Relationships:
 *   12. agreements ('agreements')
 *       - Master agreement header: contract identifier, title, lifecycle status, value, owner, currency.
 *   13. contractTypes ('contract_types')
 *       - Reference classification: NDA, MSA, SOW, SLA, DPA, Lease, Employment, Vendor Agreement.
 *   14. contractStatuses ('contract_statuses')
 *       - Standardized lifecycle state machine: Draft, Review, Approved, Executed, Active, Expired.
 *   15. contractDocuments ('contract_documents')
 *       - Stores physical document artifacts, Supabase Storage paths, mime types, file hashes, and byte sizes.
 *   16. contractVersions ('contract_versions')
 *       - Immutable semantic version ledger (v1.0 initial, v1.1 redline, v2.0 executed) with parent pointers.
 *   17. contractMetadata ('contract_metadata')
 *       - Flexible key-value legal attributes, tax classification, and cross-system correlation IDs.
 *   18. contractRelationships ('contract_relationships')
 *       - Complex hierarchical ties: Parent MSA -> Child SOW, Master Lease -> Sublease, Prime -> Subcontract.
 *   19. contractPackages ('contract_packages')
 *       - Bundles multi-agreement commercial transactions executed as a single package (e.g., MSA + SOW + DPA).
 *   20. templates ('templates')
 *       - Master template catalog for standard internal contract creation.
 *   21. templateVersions ('template_versions')
 *       - Governance versioning for contract templates to prevent unauthorized clause drift.
 *   22. templateFields ('template_fields')
 *       - Dynamic merge tags (e.g., {{counterparty_name}}, {{effective_date}}) injected during assembly.
 *   23. templateConditionalRules ('template_conditional_rules')
 *       - Boolean logic rules dynamically showing/hiding clauses based on deal size, jurisdiction, or risk.
 *   24. clauseCategories ('clause_categories')
 *       - Hierarchical taxonomy: Indemnification, Limitation of Liability, Confidentiality, Warranties.
 *   25. clauses ('clauses')
 *       - Master repository of pre-approved standardized clauses.
 *   26. clauseVersions ('clause_versions')
 *       - Historic legal wording evolution of standard clauses.
 *   27. clauseVariants ('clause_variants')
 *       - Tailored clause variations: Aggressive, Balanced, Customer-friendly, Vendor-friendly.
 *   28. fallbackClauses ('fallback_clauses')
 *       - Tiered negotiation fallbacks: Tier 1 Standard -> Tier 2 Preferred Fallback -> Tier 3 Walkaway.
 *   29. clauseDependencies ('clause_dependencies')
 *       - Relational constraints ensuring mutual inclusion or conflict prevention between related clauses.
 *   30. playbooks ('playbooks')
 *       - Corporate legal negotiation playbooks detailing tactical guidance and escalation thresholds.
 *   31. playbookRules ('playbook_rules')
 *       - Specific executable rules: e.g., 'If Liability Cap exceeds 2x fees, escalate to General Counsel'.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 3: NEGOTIATION & REDLINING (Collaboration, Word Sync & Guest Access)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Orchestrates frictionless multi-party negotiation, inline redlining, Word add-in synchronization,
 *   secure tokenized guest access for counterparties, and structural diff runs.
 *
 * Tables & Relationships:
 *   32. drafts ('drafts')
 *       - Working working copies of documents undergoing active collaboration prior to version freezing.
 *   33. draftSections ('draft_sections')
 *       - Granular section-level chunking for parallel co-authoring and sectional locking.
 *   34. revisions ('revisions')
 *       - Micro-revision tracking capturing exact author, diff snapshots, and delta character counts.
 *   35. redlines ('redlines')
 *       - Track changes ledger: insertions, deletions, formatting modifications, and acceptance state.
 *   36. comments ('comments')
 *       - Threaded inline margin commentary, clause clarifications, and internal legal debates.
 *   37. changeRequests ('change_requests')
 *       - Formal change notices requiring internal approval before acceptance into master draft.
 *   38. negotiationSessions ('negotiation_sessions')
 *       - Formal negotiation rounds with counterparties documenting agendas, dates, and outcomes.
 *   39. negotiationPositions ('negotiation_positions')
 *       - Tracked issue matrix: Open, Disputed, Conceded, Counter-proposed per commercial issue.
 *   40. draftCollaborativeSessions ('draft_collaborative_sessions')
 *       - Real-time WebSocket presence sessions, active user cursors, and editing concurrency locks.
 *   41. wordAddinSyncSessions ('word_addin_sync_sessions')
 *       - Bi-directional sync states between Mkataba and the Microsoft Word 365 Desktop / Web Add-in.
 *   42. counterpartyGuestAccessTokens ('counterparty_guest_access_tokens')
 *       - Zero-friction secure magic links for external legal counsel without requiring platform accounts.
 *   43. contractDiffRuns ('contract_diff_runs')
 *       - AI & AST structural diff engine comparing any two document versions, redlines, or uploaded files.
 *   44. conversations ('conversations')
 *       - Contextual chat channels attached to contracts, drafts, or negotiation rounds.
 *   45. conversationParticipants ('conversation_participants')
 *       - Internal teams and external guests participating in deal-specific conversations.
 *   46. messages ('messages')
 *       - Chat messages, file attachments, and automated system activity events.
 *   47. mentions ('mentions')
 *       - Targeted @user notifications in comments and chat to alert legal, sales, or finance leads.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 4: REVIEW & APPROVAL WORKFLOWS (Governance, Matrix & Escalation)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Automated multi-department approval routing based on financial thresholds, risk scores, and
 *   governance policies with escalation timers, quorum requirements, and auditability.
 *
 * Tables & Relationships:
 *   48. workflows ('workflows')
 *       - Reusable approval routing templates (e.g., 'Procurement > 5M KES', 'NDA Fast-Track').
 *   49. workflowSteps ('workflow_steps')
 *       - Sequential or parallel gating stages (e.g., Step 1: Legal Lead -> Step 2: CFO).
 *   50. workflowInstances ('workflow_instances')
 *       - Active execution instances of a workflow tied to a specific agreement or amendment.
 *   51. approvals ('approvals')
 *       - Individual approval decisions (Pending, Approved, Rejected, Recused) with timestamped rationale.
 *   52. approvalRules ('approval_rules')
 *       - Deterministic rule triggers matching contract attributes to required approval paths.
 *   53. approvalConditions ('approval_conditions')
 *       - Granular conditional predicates (e.g., contract_value > 10,000,000 OR risk_score > 75).
 *   54. approvalQuorums ('approval_quorums')
 *       - Multi-approver consensus rules (e.g., 'At least 2 of 3 Board Directors must approve').
 *   55. approvalEscalationRules ('approval_escalation_rules')
 *       - Automated timer escalations re-routing pending approvals if SLA breaches occur.
 *   56. approvalBypassRules ('approval_bypass_rules')
 *       - Standard-form contract fast-tracking exempting pre-approved low-risk agreements from legal review.
 *   57. approvalDelegations ('approval_delegations')
 *       - Out-of-office reassignments delegating approval authority during specified date windows.
 *   58. delegationOfAuthorityMatrix ('delegation_of_authority_matrix')
 *       - Enterprise corporate authority limits defining maximum monetary spend per management tier.
 *   59. tasks ('tasks')
 *       - Actionable checklist to-dos required before approval (e.g., 'Confirm tax clearance', 'Run Sanctions').
 *   60. taskAssignments ('task_assignments')
 *       - Assignment mapping of tasks to specific users or cross-functional team roles.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 5: CONTRACT EXECUTION & E-SIGNATURE (Envelopes, 2FA & Witnesses)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   End-to-end digital signature orchestration featuring native e-sign envelopes, multi-factor signer
 *   authentication, digital witnessing for statutory deeds, and cryptographic completion certificates.
 *
 * Tables & Relationships:
 *   61. signatures ('signatures')
 *       - Cryptographic signature records with PKI hashes, IP addresses, and timestamps.
 *   62. esignEnvelopes ('esign_envelopes')
 *       - Signature envelope lifecycle container: Created, Dispatched, Delivered, Signed, Completed, Voided.
 *   63. signers ('signers')
 *       - Signatory parties, designated signing orders, access codes, and execution statuses.
 *   64. esignFields ('esign_fields')
 *       - Coordinate-based form fields placed on documents (Signature, Initials, Date, Title, Text).
 *   65. signerVerificationFactors ('signer_verification_factors')
 *       - Enhanced 2FA verification requirements (SMS OTP, ID document scan, biometric selfie verify).
 *   66. signatureWitnesses ('signature_witnesses')
 *       - Statutory digital witnesses attesting to deed executions under Kenyan & Commonwealth law.
 *   67. signatureAuditCertificates ('signature_audit_certificates')
 *       - Tamper-evident summary certificates linking document SHA-256 hashes, signer audit logs, and PKI certs.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 6: CONTRACT MONITORING & OBLIGATION MANAGEMENT (SLAs & Financials)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Post-execution management of contractual commitments, SLA performance tracking, milestone
 *   deliverable acceptances, billing reconciliations, and automated calendar notifications.
 *
 * Tables & Relationships:
 *   68. obligations ('obligations')
 *       - Granular legal and operational duties extracted or assigned to internal teams and counterparties.
 *   69. obligationTypes ('obligation_types')
 *       - Categorization: Service Delivery, Payment, Financial Reporting, Audit, Compliance, Insurance.
 *   70. slas ('slas')
 *       - Defined service level commitments (e.g., 99.9% system uptime, 4-hour disaster recovery).
 *   71. slaIncidents ('sla_incidents')
 *       - Service failure logs recording downtime, breach severity, response times, and penalty credits.
 *   72. milestones ('milestones')
 *       - Key project delivery phases tied to contractual dates and progress reviews.
 *   73. deliverables ('deliverables')
 *       - Tangible outputs (technical blueprints, software builds, audit reports) required by contract.
 *   74. deliverableAcceptances ('deliverable_acceptances')
 *       - Formal sign-off and acceptance testing records with inspection periods and rejection notices.
 *   75. invoices ('invoices')
 *       - Commercial invoices linked to contract terms, payment milestones, and purchase orders.
 *   76. payments ('payments')
 *       - Payment ledger recording transaction references, receipts, and currency settlements.
 *   77. notices ('notices')
 *       - Formal legal notices issued under contract provisions (Cure Notices, Default, Force Majeure).
 *   78. reminders ('reminders')
 *       - Proactive notification schedules alerting contract managers of upcoming deadlines.
 *   79. performanceMetrics ('performance_metrics')
 *       - Quantitative performance monitoring indicators tracking vendor delivery consistency.
 *   80. calendarEvents ('calendar_events')
 *       - Calendar milestones synchronized with critical dates (option periods, payment due dates).
 *   81. calendarAttendees ('calendar_attendees')
 *       - Contract owners and stakeholders assigned to receive calendar event updates.
 *   82. calendarIntegrations ('calendar_integrations')
 *       - Sync connections with enterprise calendars (Google Workspace, Microsoft Outlook / Office 365).
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 7: CONTRACT AMENDMENTS & VARIATIONS (Clause Actions & Indexations)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Formal management of contract modifications, addenda, statement of work variations, granular
 *   clause-level operations, and economic indexation adjustments.
 *
 * Tables & Relationships:
 *   83. contractAmendments ('contract_amendments')
 *       - Formal amendment records tracking variation deeds, effective dates, and justification.
 *   84. amendmentClauseActions ('amendment_clause_actions')
 *       - Granular operations executed by the amendment: Added, Replaced, Revoked, or Restated clauses.
 *   85. priceIndexations ('price_indexations')
 *       - Automatic inflation benchmarking, Consumer Price Index (CPI) adjustments, and FX adjustments.
 *   86. contractTerms ('contract_terms')
 *       - Structured commercial terms (payment schedules, governing laws, liability caps) updated across versions.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 8: RENEWAL, EXPIRY & TERMINATION PROTOCOLS (Pipelines & IP Renewals)
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Proactive renewal pipeline tracking, opt-out notification windows, structured renewal decision
 *   audits, formal termination protocols, and intellectual property maintenance schedules.
 *
 * Tables & Relationships:
 *   87. renewals ('renewals')
 *       - Proactive renewal pipeline managing evergreen, automatic rollover, and fixed expiry dates.
 *   88. renewalDecisionRecords ('renewal_decision_records')
 *       - Documented business decisions: Renew, Renegotiate, Sunset, or Replace with alternative vendor.
 *   89. terminationProtocols ('termination_protocols')
 *       - Orderly exit management: Termination for convenience, breach/cause, transition wind-downs, and data wipe.
 *   90. trademarks ('trademarks')
 *       - Registered intellectual property assets, brand licenses, and patents governed by the contract.
 *   91. trademarkRenewals ('trademark_renewals')
 *       - Statutory trademark renewal deadlines and government patent office filing schedules.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 9: COMPLIANCE, RISK MANAGEMENT & STATUTORY GOVERNANCE
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Continuous risk assessment, regulatory compliance verification (Kenya DPA 2019, GDPR, Anti-Bribery),
 *   sanctions / AML screening, statutory legal checklists, and Certificate of Insurance (COI) tracking.
 *
 * Tables & Relationships:
 *   92. risks ('risks')
 *       - Risk register capturing contractual, counterparty, operational, and financial exposures.
 *   93. riskTypes ('risk_types')
 *       - Categorization: Regulatory, Counterparty Credit, Cyber Security, Liability, Geopolitical.
 *   94. riskAssessments ('risk_assessments')
 *       - Formal risk evaluations scoring likelihood, financial severity, and mitigation measures.
 *   95. riskScores ('risk_scores')
 *       - Aggregate composite risk scores continuously recomputed across the contract lifecycle.
 *   96. complianceRules ('compliance_rules')
 *       - Regulatory and statutory rules mapped to contract clauses (e.g., Mandatory Data Protection terms).
 *   97. complianceChecks ('compliance_checks')
 *       - Periodic or automated audit checks evaluating active contracts against compliance rules.
 *   98. complianceViolations ('compliance_violations')
 *       - Logged breaches of compliance rules with remediation plans and penalty exposures.
 *   99. complianceScreenings ('compliance_screenings')
 *       - Real-time Anti-Money Laundering (AML), Politically Exposed Persons (PEP), and Sanctions screenings.
 *   100. complianceStatutoryChecklists ('compliance_statutory_checklists')
 *        - Mandatory jurisdiction-specific legal requirements (e.g., Kenyan Stamp Duty, Tax Compliance).
 *   101. contractCertificatesOfInsurance ('contract_certificates_of_insurance')
 *        - Vendor Certificate of Insurance (COI) verification, coverage limits, policy numbers, and renewals.
 *   102. policies ('policies')
 *        - Enterprise corporate policies (Anti-Bribery, Information Security, Modern Slavery).
 *   103. policyAcknowledgements ('policy_acknowledgements')
 *        - Counterparty and employee attestations confirming acceptance of enterprise policies.
 *   104. auditFindings ('audit_findings')
 *        - Gaps and non-conformities identified during internal or external legal and financial audits.
 *
 * -----------------------------------------------------------------------------------------------------
 * STAGE 10: PERFORMANCE EVALUATION, FINANCIAL LEAKAGE & STORAGE GOVERNANCE
 * -----------------------------------------------------------------------------------------------------
 * Purpose:
 *   Vendor scorecard evaluations, detection and recovery of financial leakage (unclaimed rebates,
 *   unapplied penalties), litigation legal holds, statutory retention policies, and immutable audit logs.
 *
 * Tables & Relationships:
 *   105. vendorPerformanceScorecards ('vendor_performance_scorecards')
 *        - Weighted scorecard evaluations rating counterparty Quality, SLA Compliance, Pricing, and Responsiveness.
 *   106. contractFinancialLeakage ('contract_financial_leakage')
 *        - Identifies lost value: Unclaimed volume rebates, unapplied SLA penalty credits, overbilling errors.
 *   107. legalHolds ('legal_holds')
 *        - Litigation holds freezing contracts, drafts, and communications to prevent modification or deletion.
 *   108. retentionPolicies ('retention_policies')
 *        - Statutory document retention rules (e.g., 7-year tax records, permanent deed holds) and disposal queues.
 *   109. auditLogs ('audit_logs')
 *        - Comprehensive tamper-evident system audit trail capturing every user and system event across Mkataba.
 *
 * =====================================================================================================
 * PART 2: THE 6 SYSTEM FOUNDATION PILLARS & TABLE RELATIONSHIPS
 * =====================================================================================================
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 1: IDENTITY, AUTHENTICATION & ENTERPRISE IAM (Better Auth + SAP/Frappe User Governance)
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   110. organizations ('organizations') - Multi-tenant workspace partitions and billing entities.
 *   111. users ('users') - Canonical user identity records supporting Better Auth attributes.
 *   112. roles ('roles') - Enterprise RBAC roles (General Counsel, Procurement Lead, Finance Officer).
 *   113. permissions ('permissions') - Atomic functional permissions governing actions and data visibility.
 *   114. userRoles ('user_roles') - Many-to-many junction assigning roles to users across organizations.
 *   115. departments ('departments') - Organizational business units (Legal, HR, Procurement, Engineering).
 *   116. teams ('teams') - Functional squads within departments.
 *   117. sessions ('sessions') - Active Better Auth web and mobile user sessions.
 *   118. accounts ('accounts') - OAuth credentials and third-party login providers (Google, Microsoft).
 *   119. verifications ('verifications') - Magic link tokens, email verifications, and password reset codes.
 *   120. organizationMembers ('organization_members') - Tenant memberships, tenant roles, and join timestamps.
 *   121. organizationInvitations ('organization_invitations') - Pending workspace invitations.
 *   122. twoFactors ('two_factors') - Multi-factor authentication secrets, TOTP configurations, and backup keys.
 *   123. passkeys ('passkeys') - WebAuthn FIDO2 biometric and hardware key credentials.
 *   124. ssoProviders ('sso_providers') - Enterprise SAML 2.0 and OIDC single sign-on configurations.
 *   125. roleProfiles ('role_profiles') - Bundled composite roles for user management at scale (SAP Composite Roles & Frappe Role Profile).
 *   126. roleProfileRoles ('role_profile_roles') - Join table mapping atomic roles into composite Role Profiles.
 *   127. moduleProfiles ('module_profiles') - Desk & workspace access gating per module (Frappe Module Profile / SAP Work Centers).
 *   128. userSecurityProfiles ('user_security_profiles') - Multi-tenant assignment of Role Profiles & Module Profiles per user.
 *   129. userPermissionRestrictions ('user_permission_restrictions') - Row-level data security filters (Frappe User Permission / SAP Auth Objects).
 *   130. directoryGroupMappings ('directory_group_mappings') - Auto-provisioning mappings translating Active Directory / Entra ID / Okta groups to profiles.
 *   131. enterpriseSecurityPolicies ('enterprise_security_policies') - Tenant security governance (mandatory 2FA policies, session timeouts, IP allowlists).
 *   132. attachments ('attachments') - Polymorphic file attachments linked to any system entity.
 *   133. settings ('settings') - Organization-level and user-level configuration preferences.
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 2: PARTIES, COUNTERPARTIES & GEOGRAPHIC JURISDICTIONS
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   134. companies ('companies') - Vendors, customers, suppliers, and external legal entities.
 *   135. contacts ('contacts') - Individual business liaisons, signatory executives, and legal counsel.
 *   136. addresses ('addresses') - Physical headquarters, registered business addresses, and operational sites.
 *   137. partyRoles ('party_roles') - Role definitions: Buyer, Seller, Licensor, Licensee, Guarantor.
 *   138. contractParties ('contract_parties') - Junction binding companies and contacts to specific agreements.
 *   139. countries ('countries') - Sovereign nation database, ISO codes, and currency associations.
 *   140. administrativeDivisions ('administrative_divisions') - States, counties, and provinces (e.g., Nairobi, Texas).
 *   141. jurisdictions ('jurisdictions') - Governing law jurisdictions (Kenyan High Court, English Common Law, Delaware).
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 3: ARTIFICIAL INTELLIGENCE & VECTOR INTELLIGENCE ENGINE
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   142. aiModels ('ai_models') - Registry of LLMs and embedding models (Gemini 1.5 Pro, Flash, Custom models).
 *   143. aiModelVersions ('ai_model_versions') - Tracking specific model release versions and capabilities.
 *   144. aiPrompts ('ai_prompts') - Production prompt library for contract analysis, drafting, and redlining.
 *   145. aiPromptTemplates ('ai_prompt_templates') - Parameterized prompt templates with dynamic slot filling.
 *   146. aiRuns ('ai_runs') - Execution telemetry capturing model, prompt, tokens consumed, and execution duration.
 *   147. aiInferences ('ai_inferences') - Raw model inputs and outputs for auditing and quality control.
 *   148. aiExtractions ('ai_extractions') - Automated contract extraction jobs parsing raw PDF/Word documents.
 *   149. aiExtractedFields ('ai_extracted_fields') - Individual key-value extractions (Parties, Dates, Liabilities).
 *   150. aiEmbeddings ('ai_embeddings') - 1536-dimensional vector embeddings with pgvector HNSW indexing.
 *   151. aiDocumentChunks ('ai_document_chunks') - Semantic text chunks supporting vector RAG neural search.
 *   152. aiSummaries ('ai_summaries') - Executive abstracts, plain-English translations, and clause summaries.
 *   153. aiRiskScores ('ai_risk_scores') - AI-driven risk assessment ratings flagging unfavorable terms.
 *   154. aiClauseClassifications ('ai_clause_classifications') - Semantic classification mapping raw text to clause types.
 *   155. aiRecommendations ('ai_recommendations') - Prescriptive AI advice recommending fallback clauses.
 *   156. aiSuggestions ('ai_suggestions') - Inline redline rewrite recommendations presented during drafting.
 *   157. aiChatSessions ('ai_chat_sessions') - Conversational contract Q&A chat threads.
 *   158. aiChatMessages ('ai_chat_messages') - Individual user queries and AI responses in contract chats.
 *   159. aiFeedback ('ai_feedback') - Human-in-the-loop thumbs up/down feedback for model reinforcement.
 *   160. aiTrainingData ('ai_training_data') - Curated high-fidelity legal corpora used for prompt fine-tuning.
 *   161. aiEvaluationMetrics ('ai_evaluation_metrics') - Benchmarks measuring extraction precision, recall, and accuracy.
 *   162. aiTools ('ai_tools') - Function calling tool declarations available to autonomous AI agents.
 *   163. aiAgents ('ai_agents') - Autonomous AI agents executing multi-step review and redlining workflows.
 *   164. aiToolCalls ('ai_tool_calls') - Step-by-step trace logs of agent tool executions and parameters.
 *   165. aiWorkflowTriggers ('ai_workflow_triggers') - Event listeners triggering autonomous AI contract reviews.
 *   166. aiAuditLogs ('ai_audit_logs') - Regulatory AI governance log ensuring compliance and explainability.
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 4: ANALYTICS, BUSINESS INTELLIGENCE & FINANCIALS
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   167. kpis ('kpis') - Executive KPIs (Total Contract Value, Active Contracts, Renewal Pipeline).
 *   168. reports ('reports') - Standard and customized business intelligence reporting templates.
 *   169. dashboards ('dashboards') - Visual executive and departmental dashboard arrangements.
 *   170. reportSchedules ('report_schedules') - Automated email delivery schedules for periodic management reports.
 *   171. metrics ('metrics') - Quantitative time-series data measuring CLM throughput and productivity.
 *   172. cycleTimes ('cycle_times') - Velocity tracking measuring hours/days elapsed across every lifecycle stage.
 *   173. deviationAnalyses ('deviation_analyses') - Statistical tracking of clause deviations from standard playbooks.
 *   174. savedSearches ('saved_searches') - Persisted complex search queries and portfolio filter views.
 *   175. currencies ('currencies') - Multi-currency database supporting KES, USD, EUR, GBP, and regional currencies.
 *   176. exchangeRates ('exchange_rates') - Daily FX rates for unified corporate portfolio valuation.
 *   177. priceBooks ('price_books') - Master catalog of standard commercial rate cards and pricing tables.
 *   178. priceBookEntries ('price_book_entries') - Line-item pricing, unit costs, and volume discount tiers.
 *   179. taxRates ('tax_rates') - Jurisdictional tax rates (VAT, Withholding Tax, Sales Tax) applied to contract sums.
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 5: COMMUNICATIONS & NOTIFICATIONS
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   180. notificationTemplates ('notification_templates') - Email, SMS, and in-app alert formatting templates.
 *   181. notificationPreferences ('notification_preferences') - User-configured delivery preferences per event category.
 *   182. notifications ('notifications') - Actionable in-app alerts and notifications dispatched to users.
 *   183. notificationDeliveries ('notification_deliveries') - Delivery status logs tracking email/SMS delivery and opens.
 *
 * -----------------------------------------------------------------------------------------------------
 * PILLAR 6: INTEGRATIONS, SAAS PLATFORM & DISASTER RECOVERY
 * -----------------------------------------------------------------------------------------------------
 * Tables:
 *   184. externalSystems ('external_systems') - Enterprise connectors: Salesforce, SAP, NetSuite, Workday, HubSpot.
 *   185. integrations ('integrations') - Tenant-specific active integration instances and authentication settings.
 *   186. syncJobs ('sync_jobs') - Scheduled and on-demand synchronization execution runs between systems.
 *   187. webhooks ('webhooks') - Outbound webhook event subscriptions notifying external systems.
 *   188. apiKeys ('api_keys') - Secure REST / GraphQL API credentials for developer integration.
 *   189. oauthTokens ('oauth_tokens') - Stored OAuth access and refresh tokens for connected external applications.
 *   190. plans ('plans') - Commercial SaaS subscription tiers: Starter, Professional, Enterprise.
 *   191. subscriptions ('subscriptions') - Tenant subscription lifecycle, billing cycles, and seat quotas.
 *   192. subscriptionInvoices ('subscription_invoices') - Invoices generated for Mkataba platform usage.
 *   193. tenantUsage ('tenant_usage') - Real-time consumption metering (contracts processed, AI tokens, storage).
 *   194. tenantFeatureFlags ('tenant_feature_flags') - Granular feature flags and beta module toggles per tenant.
 *   195. platformAuditLogs ('platform_audit_logs') - Super-admin platform-level administrative and security logs.
 *   196. tenantBackups ('tenant_backups') - Automated database and document storage backup snapshots.
 *
 * =====================================================================================================
 * CONCLUSION: ZERO REDUNDANT TABLES
 * =====================================================================================================
 * All 196 tables documented above are tightly interconnected via relational foreign keys and indices.
 * None of these tables are redundant. Each table represents a specialized, mission-critical pillar of
 * modern enterprise Contract Lifecycle Management (CLM).
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as dotenv from 'dotenv';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  dotenv.config({ path: '.env.local' });
  dotenv.config({ path: '.env' });
}

const connectionString = process.env.DATABASE_URL || '';

// Connection for serverless environments (prevents connection leaks in development hot-reloads)
const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

const client = globalForDb.conn ?? postgres(connectionString, {
  prepare: false, // Required for Supabase Transaction Pooler (PgBouncer/Supavisor)
  max: 25,
  idle_timeout: 20,
  connect_timeout: 15,
});

if (process.env.NODE_ENV !== 'production') {
  globalForDb.conn = client;
}

export const db = drizzle(client, { schema });
export * from './schema';
