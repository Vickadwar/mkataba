/**
 * ============================================================================
 * DOMAIN: Embedded AI, Agentic Workflows & Vector Intelligence
 * FILE: src/db/schema/ai.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Modern contract management cannot rely on manual clause reading and rigid regex.
 * Enterprise CLM systems must possess deep semantic comprehension: automatically
 * extracting metadata from messy PDF contracts, indexing document passages into high-dimensional
 * vector spaces (pgvector HNSW) for sub-second semantic search, flagging risky liabilities,
 * rewriting clauses against corporate negotiation playbooks, powering conversational legal
 * copilots, and orchestrating autonomous agentic tool-calling workflows with continuous
 * evaluation, token cost tracking, and human-in-the-loop feedback.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Catalogs foundation models (Gemini 2.5 Flash/Pro, GPT-4o, Claude) (`ai_models`).
 * - Manages model version lifecycle and deprecations (`ai_model_versions`).
 * - Versions system prompts and few-shot examples (`ai_prompts`, `ai_prompt_templates`).
 * - Tracks runtime LLM invocations with latency, token usage, and cost (`ai_runs`, `ai_inferences`).
 * - Parses unstructured PDF/Word contracts into structured entities (`ai_extractions`, `ai_extracted_fields`).
 * - Houses 1536-dim vector embeddings with cosine HNSW indexes (`ai_embeddings`).
 * - Breaks long legal agreements into searchable chunks (`ai_document_chunks`).
 * - Generates executive summaries of 100+ page contracts (`ai_summaries`).
 * - Evaluates multi-factor agreement risk using ML heuristics (`ai_risk_scores`).
 * - Classifies clause taxonomy and deviations (`ai_clause_classifications`).
 * - Offers contextual legal negotiation guidance (`ai_recommendations`, `ai_suggestions`).
 * - Powers interactive Q&A copilots ("What is the governing law?") (`ai_chat_sessions`, `ai_chat_messages`).
 * - Gathers lawyer feedback to fine-tune prompts and models (`ai_feedback`, `ai_training_data`, `ai_evaluation_metrics`).
 * - Coordinates autonomous multi-agent tool execution (`ai_agents`, `ai_tools`, `ai_tool_calls`).
 * - Integrates AI decision triggers into automated pipelines (`ai_workflow_triggers`).
 * - Provides strict compliance traceability for AI decisions (`ai_audit_logs`).
 */

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  jsonb,
  timestamp,
  vector,
  index,
  uniqueIndex,
  primaryKey
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { primaryKeyId, timestamps, softDelete } from './helpers';
import { organizations, users } from './core';
import { agreements, contractDocuments } from './agreements';
import { clauses } from './templates';
import { workflows } from './workflows';

// ----------------------------------------------------------------------------
// 1. AI Models (Catalog of Configured Foundation Models)
// ----------------------------------------------------------------------------

export const aiModels = pgTable(
  'ai_models',
  {
    id: primaryKeyId(),
    name: varchar('name', { length: 150 }).notNull(), // e.g. "gemini-2.5-pro", "gemini-2.5-flash", "text-embedding-3-small"
    provider: varchar('provider', { length: 100 }).notNull(), // 'google', 'openai', 'anthropic', 'custom'
    version: varchar('version', { length: 50 }).notNull(),
    type: varchar('type', { length: 50 }).notNull(),
    config: jsonb('config').default({}).notNull(), // Temperature, max tokens, top-p, safety thresholds
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('ai_models_name_idx').on(table.name),
    index('ai_models_provider_idx').on(table.provider),
    index('ai_models_type_idx').on(table.type),
  ]
);

// ----------------------------------------------------------------------------
// 2. AI Model Versions (Tracking Checkpoints & Upstream Updates)
// ----------------------------------------------------------------------------

export const aiModelVersions = pgTable(
  'ai_model_versions',
  {
    id: primaryKeyId(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'cascade' })
      .notNull(),
    version: varchar('version', { length: 100 }).notNull(),
    releaseDate: timestamp('release_date', { withTimezone: true }),
    metadata: jsonb('metadata').default({}).notNull(), // Context window limits, benchmark scores
    ...timestamps,
  },
  (table) => [
    index('ai_model_versions_model_id_idx').on(table.modelId),
    uniqueIndex('ai_model_versions_unique').on(table.modelId, table.version),
  ]
);

// ----------------------------------------------------------------------------
// 3. AI Prompts (Central Prompt Catalog)
// ----------------------------------------------------------------------------

export const aiPrompts = pgTable(
  'ai_prompts',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable: null = System prompt, set = Tenant custom prompt
    name: varchar('name', { length: 150 }).notNull(), // e.g. "extract_contract_metadata", "redline_liability_clause"
    template: text('template').notNull(), // Prompt string with handlebars/mustache placeholders
    description: text('description'),
    variables: jsonb('variables').default([]).notNull(), // Array of variable schemas
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('ai_prompts_org_id_idx').on(table.organizationId),
    uniqueIndex('ai_prompts_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 4. AI Prompt Templates (Versioned Variants & Department-Specific Tunes)
// ----------------------------------------------------------------------------

export const aiPromptTemplates = pgTable(
  'ai_prompt_templates',
  {
    id: primaryKeyId(),
    promptId: uuid('prompt_id')
      .references(() => aiPrompts.id, { onDelete: 'cascade' })
      .notNull(),
    name: varchar('name', { length: 150 }).notNull(),
    content: text('content').notNull(),
    variables: jsonb('variables').default([]).notNull(),
    ...timestamps,
  },
  (table) => [
    index('ai_prompt_templates_prompt_id_idx').on(table.promptId),
  ]
);

// ----------------------------------------------------------------------------
// 5. AI Runs (Execution Trace & Cost Observability)
// ----------------------------------------------------------------------------

export const aiRuns = pgTable(
  'ai_runs',
  {
    // NOT partitioned: ai_runs is a parent entity referenced by inferences, extractions,
    // summaries, risk scores, classifications, recommendations and ai_audit_logs.
    // FKs require a unique constraint on `id` alone, which partitioned tables cannot have.
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'cascade' })
      .notNull(),
    promptId: uuid('prompt_id')
      .references(() => aiPrompts.id, { onDelete: 'set null' }),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'agreement', 'document', 'clause'
    entityId: uuid('entity_id').notNull(),
    status: varchar('status', { length: 50 }).default('queued').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    inputTokens: integer('input_tokens').default(0),
    outputTokens: integer('output_tokens').default(0),
    cost: numeric('cost', { precision: 10, scale: 6 }).default('0.000000'), // USD token cost
    ...timestamps,
  },
  (table) => [
    index('ai_runs_org_id_idx').on(table.organizationId),
    index('ai_runs_prompt_id_idx').on(table.promptId),
    index('ai_runs_org_started_idx').on(table.organizationId, table.startedAt),
    index('ai_runs_model_id_idx').on(table.modelId),
    index('ai_runs_entity_idx').on(table.entityType, table.entityId),
    index('ai_runs_status_idx').on(table.status),
    index('ai_runs_started_at_idx').on(table.startedAt),
  ]
);

// ----------------------------------------------------------------------------
// 6. AI Inferences (Raw Payload Capture for Audit & Debugging)
// ----------------------------------------------------------------------------

export const aiInferences = pgTable(
  'ai_inferences',
  {
    id: primaryKeyId(),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'cascade' })
      .notNull(),
    input: jsonb('input').notNull(), // Actual prompt sent to API
    output: jsonb('output').notNull(), // Raw LLM response payload
    confidence: numeric('confidence', { precision: 5, scale: 4 }), // 0.0000 - 1.0000
    latencyMs: integer('latency_ms').notNull(),
    ...timestamps,
  },
  (table) => [
    index('ai_inferences_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 7. AI Extractions (Structured Document Intelligence Job)
// ----------------------------------------------------------------------------

export const aiExtractions = pgTable(
  'ai_extractions',
  {
    id: primaryKeyId(),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).default('agreement').notNull(),
    entityId: uuid('entity_id').notNull(),
    extractedData: jsonb('extracted_data').notNull(), // Complete structured document object
    status: varchar('status', { length: 50 }).default('in_progress').notNull(),
    ...timestamps,
  },
  (table) => [
    index('ai_extractions_run_id_idx').on(table.runId),
    index('ai_extractions_entity_idx').on(table.entityType, table.entityId),
    index('ai_extractions_status_idx').on(table.status),
  ]
);

// ----------------------------------------------------------------------------
// 8. AI Extracted Fields (Atomic Field-Level Data with Page Coordinates)
// ----------------------------------------------------------------------------

export const aiExtractedFields = pgTable(
  'ai_extracted_fields',
  {
    id: primaryKeyId(),
    extractionId: uuid('extraction_id')
      .references(() => aiExtractions.id, { onDelete: 'cascade' })
      .notNull(),
    fieldName: varchar('field_name', { length: 100 }).notNull(), // e.g. "governing_law", "liability_cap", "effective_date"
    fieldValue: text('field_value').notNull(),
    confidence: numeric('confidence', { precision: 5, scale: 4 }).notNull(), // 0.0000 to 1.0000
    page: integer('page'), // Page number where clause occurs in PDF
    coordinates: jsonb('coordinates'), // Bounding box for in-browser visual PDF highlighting { x1, y1, x2, y2 }
    ...timestamps,
  },
  (table) => [
    index('ai_extracted_fields_extraction_id_idx').on(table.extractionId),
    index('ai_extracted_fields_name_idx').on(table.fieldName),
  ]
);

// ----------------------------------------------------------------------------
// 9. AI Embeddings (pgvector Semantic Search with HNSW Cosine Index)
// ----------------------------------------------------------------------------

export const aiEmbeddings = pgTable(
  'ai_embeddings',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'agreement', 'clause', 'template'
    entityId: uuid('entity_id').notNull(),
    chunkIndex: integer('chunk_index').default(0).notNull(),
    content: text('content').notNull(),
    embedding: vector('embedding', { dimensions: 1536 }).notNull(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'restrict' })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    index('ai_embeddings_org_id_idx').on(table.organizationId),
    index('ai_embeddings_entity_idx').on(table.entityType, table.entityId),
    index('ai_embeddings_model_id_idx').on(table.modelId),
    // HNSW index for high-speed approximate nearest neighbor cosine similarity search
    index('ai_embeddings_embedding_idx').using('hnsw', table.embedding.op('vector_cosine_ops')),
  ]
);

// ----------------------------------------------------------------------------
// 10. AI Document Chunks (RAG Document Splitting Hierarchy)
// ----------------------------------------------------------------------------

export const aiDocumentChunks = pgTable(
  'ai_document_chunks',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    documentId: uuid('document_id')
      .references(() => contractDocuments.id, { onDelete: 'cascade' })
      .notNull(),
    chunkIndex: integer('chunk_index').notNull(),
    content: text('content').notNull(),
    embeddingId: uuid('embedding_id')
      .references(() => aiEmbeddings.id, { onDelete: 'set null' }),
    pageNumber: integer('page_number'),
    tokenCount: integer('token_count'),
    ...timestamps,
  },
  (table) => [
    index('ai_doc_chunks_org_id_idx').on(table.organizationId),
    index('ai_doc_chunks_doc_id_idx').on(table.documentId),
    index('ai_doc_chunks_embedding_id_idx').on(table.embeddingId),
  ]
);

// ----------------------------------------------------------------------------
// 11. AI Summaries (Executive Plain-English Contract Digests)
// ----------------------------------------------------------------------------

export const aiSummaries = pgTable(
  'ai_summaries',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'agreement', 'clause'
    entityId: uuid('entity_id').notNull(),
    summary: text('summary').notNull(),
    keyPoints: jsonb('key_points').default([]).notNull(), // Bullet points for busy executives
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'set null' }),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ai_summaries_entity_idx').on(table.entityType, table.entityId),
    index('ai_summaries_model_id_idx').on(table.modelId),
    index('ai_summaries_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 12. AI Risk Scores (Machine Learning Risk Assessment)
// ----------------------------------------------------------------------------

export const aiRiskScores = pgTable(
  'ai_risk_scores',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    score: integer('score').notNull(), // 0 - 100
    factors: jsonb('factors').notNull(), // Detailed risk weights and flagged terms
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'set null' }),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ai_risk_scores_entity_idx').on(table.entityType, table.entityId),
    index('ai_risk_scores_score_idx').on(table.score),
    index('ai_risk_scores_model_id_idx').on(table.modelId),
    index('ai_risk_scores_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 13. AI Clause Classifications (Automated Legal Clause Categorization)
// ----------------------------------------------------------------------------

export const aiClauseClassifications = pgTable(
  'ai_clause_classifications',
  {
    id: primaryKeyId(),
    clauseId: uuid('clause_id')
      .references(() => clauses.id, { onDelete: 'cascade' })
      .notNull(),
    category: varchar('category', { length: 100 }).notNull(), // e.g., "limitation_of_liability", "indemnification"
    confidence: numeric('confidence', { precision: 5, scale: 4 }).notNull(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'set null' }),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ai_clause_class_clause_id_idx').on(table.clauseId),
    index('ai_clause_class_category_idx').on(table.category),
    index('ai_clause_class_model_id_idx').on(table.modelId),
    index('ai_clause_class_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 14. AI Recommendations (Contextual Legal Counsel Suggestions)
// ----------------------------------------------------------------------------

export const aiRecommendations = pgTable(
  'ai_recommendations',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    recommendation: text('recommendation').notNull(),
    rationale: text('rationale').notNull(),
    confidence: numeric('confidence', { precision: 5, scale: 4 }),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'set null' }),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ai_recommendations_entity_idx').on(table.entityType, table.entityId),
    index('ai_recommendations_model_id_idx').on(table.modelId),
    index('ai_recommendations_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 15. AI Suggestions (In-Editor Redlining & Counter-Language Prompts)
// ----------------------------------------------------------------------------

export const aiSuggestions = pgTable(
  'ai_suggestions',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 100 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    suggestionType: varchar('suggestion_type', { length: 50 }).notNull(),
    content: text('content').notNull(), // Proposed revised clause text
    status: varchar('status', { length: 50 }).default('pending').notNull(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'set null' }),
    runId: uuid('run_id')
      .references(() => aiRuns.id, { onDelete: 'set null' }),
    ...timestamps,
  },
  (table) => [
    index('ai_suggestions_entity_idx').on(table.entityType, table.entityId),
    index('ai_suggestions_status_idx').on(table.status),
    index('ai_suggestions_model_id_idx').on(table.modelId),
    index('ai_suggestions_run_id_idx').on(table.runId),
  ]
);

// ----------------------------------------------------------------------------
// 16. AI Chat Sessions (Conversational Q&A Legal Copilot)
// ----------------------------------------------------------------------------

export const aiChatSessions = pgTable(
  'ai_chat_sessions',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    agreementId: uuid('agreement_id')
      .references(() => agreements.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 255 }).default('New Legal Inquiry').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_chat_sessions_org_id_idx').on(table.organizationId),
    index('ai_chat_sessions_user_id_idx').on(table.userId),
    index('ai_chat_sessions_agreement_id_idx').on(table.agreementId),
  ]
);

// ----------------------------------------------------------------------------
// 17. AI Chat Messages (Individual Chat Messages in Legal Copilot)
// ----------------------------------------------------------------------------

export const aiChatMessages = pgTable(
  'ai_chat_messages',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    sessionId: uuid('session_id')
      .references(() => aiChatSessions.id, { onDelete: 'cascade' })
      .notNull(),
    role: varchar('role', { length: 50 }).notNull(),
    content: text('content').notNull(),
    citations: jsonb('citations').default([]), // Links to specific contract page/clause references
    tokens: integer('tokens'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_chat_messages_org_id_idx').on(table.organizationId),
    index('ai_chat_messages_session_id_idx').on(table.sessionId),
    index('ai_chat_messages_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// 18. AI Feedback (Continuous Human-in-the-Loop RLHF Feedback)
// ----------------------------------------------------------------------------

export const aiFeedback = pgTable(
  'ai_feedback',
  {
    id: primaryKeyId(),
    entityType: varchar('entity_type', { length: 100 }).notNull(), // 'ai_run', 'ai_suggestion', 'ai_chat_message'
    entityId: uuid('entity_id').notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'set null' }),
    rating: varchar('rating', { length: 50 }).notNull(),
    comments: text('comments'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_feedback_entity_idx').on(table.entityType, table.entityId),
    index('ai_feedback_user_id_idx').on(table.userId),
  ]
);

// ----------------------------------------------------------------------------
// 19. AI Training Data (Curated Dataset for Prompt Tuning & Fine-Tuning)
// ----------------------------------------------------------------------------

export const aiTrainingData = pgTable(
  'ai_training_data',
  {
    id: primaryKeyId(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'cascade' })
      .notNull(),
    input: text('input').notNull(),
    output: text('output').notNull(),
    source: varchar('source', { length: 100 }).notNull(), // 'accepted_redline', 'expert_annotation'
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_training_data_model_id_idx').on(table.modelId),
  ]
);

// ----------------------------------------------------------------------------
// 20. AI Evaluation Metrics (Accuracy, ROUGE, Precision & Recall)
// ----------------------------------------------------------------------------

export const aiEvaluationMetrics = pgTable(
  'ai_evaluation_metrics',
  {
    id: primaryKeyId(),
    modelId: uuid('model_id')
      .references(() => aiModels.id, { onDelete: 'cascade' })
      .notNull(),
    metric: varchar('metric', { length: 100 }).notNull(), // e.g. "extraction_accuracy", "rouge_l", "hallucination_rate"
    value: numeric('value', { precision: 8, scale: 4 }).notNull(),
    evaluatedAt: timestamp('evaluated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_eval_metrics_model_id_idx').on(table.modelId),
    index('ai_eval_metrics_metric_idx').on(table.metric),
  ]
);

// ----------------------------------------------------------------------------
// 21. AI Tools (Callable Tool Definitions for LLM Function Calling)
// ----------------------------------------------------------------------------

export const aiTools = pgTable(
  'ai_tools',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable: null = System tool, set = Tenant custom tool
    name: varchar('name', { length: 100 }).notNull(), // e.g., "query_clause_library", "calculate_contract_value", "send_slack_alert"
    description: text('description').notNull(),
    schema: jsonb('schema').notNull(), // JSON Schema describing function arguments
    endpoint: varchar('endpoint', { length: 255 }), // Internal or external API webhook
    ...timestamps,
  },
  (table) => [
    index('ai_tools_org_id_idx').on(table.organizationId),
    uniqueIndex('ai_tools_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 22. AI Agents (Autonomous Agent Blueprints)
// ----------------------------------------------------------------------------

export const aiAgents = pgTable(
  'ai_agents',
  {
    id: primaryKeyId(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' }), // Nullable: null = System agent, set = Tenant custom agent
    name: varchar('name', { length: 150 }).notNull(), // e.g., "ContractReviewAgent", "RenewalRiskAgent"
    description: text('description'),
    tools: jsonb('tools').default([]).notNull(), // Array of enabled tool IDs
    config: jsonb('config').default({}).notNull(), // Agent personality, system instructions, loop limits
    ...timestamps,
    ...softDelete,
  },
  (table) => [
    index('ai_agents_org_id_idx').on(table.organizationId),
    uniqueIndex('ai_agents_org_name_unique').on(table.organizationId, table.name),
  ]
);

// ----------------------------------------------------------------------------
// 23. AI Tool Calls (Audit Log of Agent Autonomous Function Invocations)
// ----------------------------------------------------------------------------

export const aiToolCalls = pgTable(
  'ai_tool_calls',
  {
    id: primaryKeyId(),
    agentId: uuid('agent_id')
      .references(() => aiAgents.id, { onDelete: 'cascade' })
      .notNull(),
    toolId: uuid('tool_id')
      .references(() => aiTools.id, { onDelete: 'cascade' })
      .notNull(),
    input: jsonb('input').notNull(), // Tool arguments passed by agent
    output: jsonb('output'), // Response received from execution
    status: varchar('status', { length: 50 }).default('invoked').notNull(),
    executedAt: timestamp('executed_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('ai_tool_calls_agent_id_idx').on(table.agentId),
    index('ai_tool_calls_tool_id_idx').on(table.toolId),
  ]
);

// ----------------------------------------------------------------------------
// 24. AI Workflow Triggers (AI-Driven Automated Workflow Transitions)
// ----------------------------------------------------------------------------

export const aiWorkflowTriggers = pgTable(
  'ai_workflow_triggers',
  {
    id: primaryKeyId(),
    workflowId: uuid('workflow_id')
      .references(() => workflows.id, { onDelete: 'cascade' })
      .notNull(),
    condition: jsonb('condition').notNull(), // e.g. { "risk_score_gt": 70, "missing_clause": "indemnification" }
    aiAction: jsonb('ai_action').notNull(), // e.g. { "assign_reviewer": "senior_counsel", "notify_slack": true }
    ...timestamps,
  },
  (table) => [
    index('ai_workflow_triggers_workflow_id_idx').on(table.workflowId),
  ]
);

// ----------------------------------------------------------------------------
// 25. AI Audit Logs (Immutable Regulatory Audit Trail for AI Decisions)
// ----------------------------------------------------------------------------

export const aiAuditLogs = pgTable(
  'ai_audit_logs',
  {
    id: uuid('id').defaultRandom().notNull(),
    organizationId: uuid('organization_id')
      .references(() => organizations.id, { onDelete: 'cascade' })
      .notNull(),
    aiRunId: uuid('ai_run_id')
      .references(() => aiRuns.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: varchar('action', { length: 150 }).notNull(), // e.g., "AI_RECOMMENDATION_ACCEPTED", "AI_SUGGESTION_DISMISSED"
    details: jsonb('details').default({}).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.id, table.createdAt], name: 'ai_audit_logs_pk' }),
    index('ai_audit_logs_org_id_idx').on(table.organizationId),
    index('ai_audit_logs_org_created_idx').on(table.organizationId, table.createdAt),
    index('ai_audit_logs_run_id_idx').on(table.aiRunId),
    index('ai_audit_logs_user_id_idx').on(table.userId),
    index('ai_audit_logs_created_at_idx').on(table.createdAt),
  ]
);

// ----------------------------------------------------------------------------
// Drizzle Relations Definitions
// ----------------------------------------------------------------------------

export const aiModelsRelations = relations(aiModels, ({ many }) => ({
  versions: many(aiModelVersions),
  runs: many(aiRuns),
  embeddings: many(aiEmbeddings),
  evaluations: many(aiEvaluationMetrics),
}));

export const aiModelVersionsRelations = relations(aiModelVersions, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiModelVersions.modelId],
    references: [aiModels.id],
  }),
}));

export const aiPromptsRelations = relations(aiPrompts, ({ many }) => ({
  templates: many(aiPromptTemplates),
  runs: many(aiRuns),
}));

export const aiPromptTemplatesRelations = relations(aiPromptTemplates, ({ one }) => ({
  prompt: one(aiPrompts, {
    fields: [aiPromptTemplates.promptId],
    references: [aiPrompts.id],
  }),
}));

export const aiRunsRelations = relations(aiRuns, ({ one, many }) => ({
  model: one(aiModels, {
    fields: [aiRuns.modelId],
    references: [aiModels.id],
  }),
  prompt: one(aiPrompts, {
    fields: [aiRuns.promptId],
    references: [aiPrompts.id],
  }),
  inferences: many(aiInferences),
  extractions: many(aiExtractions),
  auditLogs: many(aiAuditLogs),
}));

export const aiInferencesRelations = relations(aiInferences, ({ one }) => ({
  run: one(aiRuns, {
    fields: [aiInferences.runId],
    references: [aiRuns.id],
  }),
}));

export const aiExtractionsRelations = relations(aiExtractions, ({ one, many }) => ({
  run: one(aiRuns, {
    fields: [aiExtractions.runId],
    references: [aiRuns.id],
  }),
  fields: many(aiExtractedFields),
}));

export const aiExtractedFieldsRelations = relations(aiExtractedFields, ({ one }) => ({
  extraction: one(aiExtractions, {
    fields: [aiExtractedFields.extractionId],
    references: [aiExtractions.id],
  }),
}));

export const aiEmbeddingsRelations = relations(aiEmbeddings, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiEmbeddings.modelId],
    references: [aiModels.id],
  }),
}));

export const aiDocumentChunksRelations = relations(aiDocumentChunks, ({ one }) => ({
  document: one(contractDocuments, {
    fields: [aiDocumentChunks.documentId],
    references: [contractDocuments.id],
  }),
  embedding: one(aiEmbeddings, {
    fields: [aiDocumentChunks.embeddingId],
    references: [aiEmbeddings.id],
  }),
}));

export const aiSummariesRelations = relations(aiSummaries, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiSummaries.modelId],
    references: [aiModels.id],
  }),
  run: one(aiRuns, {
    fields: [aiSummaries.runId],
    references: [aiRuns.id],
  }),
}));

export const aiRiskScoresRelations = relations(aiRiskScores, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiRiskScores.modelId],
    references: [aiModels.id],
  }),
  run: one(aiRuns, {
    fields: [aiRiskScores.runId],
    references: [aiRuns.id],
  }),
}));

export const aiClauseClassificationsRelations = relations(aiClauseClassifications, ({ one }) => ({
  clause: one(clauses, {
    fields: [aiClauseClassifications.clauseId],
    references: [clauses.id],
  }),
  model: one(aiModels, {
    fields: [aiClauseClassifications.modelId],
    references: [aiModels.id],
  }),
  run: one(aiRuns, {
    fields: [aiClauseClassifications.runId],
    references: [aiRuns.id],
  }),
}));

export const aiRecommendationsRelations = relations(aiRecommendations, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiRecommendations.modelId],
    references: [aiModels.id],
  }),
  run: one(aiRuns, {
    fields: [aiRecommendations.runId],
    references: [aiRuns.id],
  }),
}));

export const aiSuggestionsRelations = relations(aiSuggestions, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiSuggestions.modelId],
    references: [aiModels.id],
  }),
  run: one(aiRuns, {
    fields: [aiSuggestions.runId],
    references: [aiRuns.id],
  }),
}));

export const aiChatSessionsRelations = relations(aiChatSessions, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [aiChatSessions.organizationId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [aiChatSessions.userId],
    references: [users.id],
  }),
  agreement: one(agreements, {
    fields: [aiChatSessions.agreementId],
    references: [agreements.id],
  }),
  messages: many(aiChatMessages),
}));

export const aiChatMessagesRelations = relations(aiChatMessages, ({ one }) => ({
  session: one(aiChatSessions, {
    fields: [aiChatMessages.sessionId],
    references: [aiChatSessions.id],
  }),
}));

export const aiFeedbackRelations = relations(aiFeedback, ({ one }) => ({
  user: one(users, {
    fields: [aiFeedback.userId],
    references: [users.id],
  }),
}));

export const aiTrainingDataRelations = relations(aiTrainingData, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiTrainingData.modelId],
    references: [aiModels.id],
  }),
}));

export const aiEvaluationMetricsRelations = relations(aiEvaluationMetrics, ({ one }) => ({
  model: one(aiModels, {
    fields: [aiEvaluationMetrics.modelId],
    references: [aiModels.id],
  }),
}));

export const aiAgentsRelations = relations(aiAgents, ({ many }) => ({
  toolCalls: many(aiToolCalls),
}));

export const aiToolsRelations = relations(aiTools, ({ many }) => ({
  calls: many(aiToolCalls),
}));

export const aiToolCallsRelations = relations(aiToolCalls, ({ one }) => ({
  agent: one(aiAgents, {
    fields: [aiToolCalls.agentId],
    references: [aiAgents.id],
  }),
  tool: one(aiTools, {
    fields: [aiToolCalls.toolId],
    references: [aiTools.id],
  }),
}));

export const aiWorkflowTriggersRelations = relations(aiWorkflowTriggers, ({ one }) => ({
  workflow: one(workflows, {
    fields: [aiWorkflowTriggers.workflowId],
    references: [workflows.id],
  }),
}));

export const aiAuditLogsRelations = relations(aiAuditLogs, ({ one }) => ({
  run: one(aiRuns, {
    fields: [aiAuditLogs.aiRunId],
    references: [aiRuns.id],
  }),
  user: one(users, {
    fields: [aiAuditLogs.userId],
    references: [users.id],
  }),
}));

// ----------------------------------------------------------------------------
// Type Inferences
// ----------------------------------------------------------------------------

export type AIModel = typeof aiModels.$inferSelect;
export type NewAIModel = typeof aiModels.$inferInsert;

export type AIModelVersion = typeof aiModelVersions.$inferSelect;
export type NewAIModelVersion = typeof aiModelVersions.$inferInsert;

export type AIPrompt = typeof aiPrompts.$inferSelect;
export type NewAIPrompt = typeof aiPrompts.$inferInsert;

export type AIPromptTemplate = typeof aiPromptTemplates.$inferSelect;
export type NewAIPromptTemplate = typeof aiPromptTemplates.$inferInsert;

export type AIRun = typeof aiRuns.$inferSelect;
export type NewAIRun = typeof aiRuns.$inferInsert;

export type AIInference = typeof aiInferences.$inferSelect;
export type NewAIInference = typeof aiInferences.$inferInsert;

export type AIExtraction = typeof aiExtractions.$inferSelect;
export type NewAIExtraction = typeof aiExtractions.$inferInsert;

export type AIExtractedField = typeof aiExtractedFields.$inferSelect;
export type NewAIExtractedField = typeof aiExtractedFields.$inferInsert;

export type AIEmbedding = typeof aiEmbeddings.$inferSelect;
export type NewAIEmbedding = typeof aiEmbeddings.$inferInsert;

export type AIDocumentChunk = typeof aiDocumentChunks.$inferSelect;
export type NewAIDocumentChunk = typeof aiDocumentChunks.$inferInsert;

export type AISummary = typeof aiSummaries.$inferSelect;
export type NewAISummary = typeof aiSummaries.$inferInsert;

export type AIRiskScore = typeof aiRiskScores.$inferSelect;
export type NewAIRiskScore = typeof aiRiskScores.$inferInsert;

export type AIClauseClassification = typeof aiClauseClassifications.$inferSelect;
export type NewAIClauseClassification = typeof aiClauseClassifications.$inferInsert;

export type AIRecommendation = typeof aiRecommendations.$inferSelect;
export type NewAIRecommendation = typeof aiRecommendations.$inferInsert;

export type AISuggestion = typeof aiSuggestions.$inferSelect;
export type NewAISuggestion = typeof aiSuggestions.$inferInsert;

export type AIChatSession = typeof aiChatSessions.$inferSelect;
export type NewAIChatSession = typeof aiChatSessions.$inferInsert;

export type AIChatMessage = typeof aiChatMessages.$inferSelect;
export type NewAIChatMessage = typeof aiChatMessages.$inferInsert;

export type AIFeedback = typeof aiFeedback.$inferSelect;
export type NewAIFeedback = typeof aiFeedback.$inferInsert;

export type AITrainingData = typeof aiTrainingData.$inferSelect;
export type NewAITrainingData = typeof aiTrainingData.$inferInsert;

export type AIEvaluationMetric = typeof aiEvaluationMetrics.$inferSelect;
export type NewAIEvaluationMetric = typeof aiEvaluationMetrics.$inferInsert;

export type AIAgent = typeof aiAgents.$inferSelect;
export type NewAIAgent = typeof aiAgents.$inferInsert;

export type AITool = typeof aiTools.$inferSelect;
export type NewAITool = typeof aiTools.$inferInsert;

export type AIToolCall = typeof aiToolCalls.$inferSelect;
export type NewAIToolCall = typeof aiToolCalls.$inferInsert;

export type AIWorkflowTrigger = typeof aiWorkflowTriggers.$inferSelect;
export type NewAIWorkflowTrigger = typeof aiWorkflowTriggers.$inferInsert;

export type AIAuditLog = typeof aiAuditLogs.$inferSelect;
export type NewAIAuditLog = typeof aiAuditLogs.$inferInsert;
