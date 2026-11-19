/**
 * ============================================================================
 * DOMAIN ROUTER: AI Studio & Vector Intelligence (Gemini & pgvector)
 * FILE: src/server/routes/ai.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Houses Mkataba's AI engine: prompt engineering catalogs, automated document
 * extraction jobs, pgvector 1536-dim embeddings for semantic neural search,
 * autonomous legal review agents, tool calling telemetry, and conversational Q&A.
 * 
 * WHAT THIS FILE DOES EXCLUSIVELY:
 * - Wires all 25 AI and vector intelligence tables to REST endpoints.
 * - Adds child sub-resource endpoints for chat messages, extracted fields, and tool calls.
 */

import { Hono } from 'hono';
import type { AppBindings } from '../types';
import { createCrudRouter } from '../crud/factory';
import * as schema from '@/db/schema';
import { db } from '@/db';
import { eq, asc } from 'drizzle-orm';

export const aiRouter = new Hono<AppBindings>();

// ----------------------------------------------------------------------------
// Mount Universal CRUD Routers for All 25 AI Tables
// ----------------------------------------------------------------------------

aiRouter.route('/models', createCrudRouter('aiModels', schema.aiModels, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/model-versions', createCrudRouter('aiModelVersions', schema.aiModelVersions, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/prompts', createCrudRouter('aiPrompts', schema.aiPrompts, { moduleName: 'ai_intelligence' }));
aiRouter.route('/prompt-templates', createCrudRouter('aiPromptTemplates', schema.aiPromptTemplates, { moduleName: 'ai_intelligence' }));

aiRouter.route(
  '/runs',
  createCrudRouter('aiRuns', schema.aiRuns, {
    moduleName: 'ai_intelligence',
    withRelations: {
      inferences: true,
      toolCalls: true,
    },
  })
);

aiRouter.route('/inferences', createCrudRouter('aiInferences', schema.aiInferences, { moduleName: 'ai_intelligence', tenantScoped: false }));

aiRouter.route(
  '/extractions',
  createCrudRouter('aiExtractions', schema.aiExtractions, {
    moduleName: 'ai_intelligence',
    withRelations: {
      extractedFields: true,
    },
  })
);

aiRouter.route('/extracted-fields', createCrudRouter('aiExtractedFields', schema.aiExtractedFields, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/embeddings', createCrudRouter('aiEmbeddings', schema.aiEmbeddings, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/document-chunks', createCrudRouter('aiDocumentChunks', schema.aiDocumentChunks, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/summaries', createCrudRouter('aiSummaries', schema.aiSummaries, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/risk-scores', createCrudRouter('aiRiskScores', schema.aiRiskScores, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/clause-classifications', createCrudRouter('aiClauseClassifications', schema.aiClauseClassifications, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/recommendations', createCrudRouter('aiRecommendations', schema.aiRecommendations, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/suggestions', createCrudRouter('aiSuggestions', schema.aiSuggestions, { moduleName: 'ai_intelligence', tenantScoped: false }));

aiRouter.route(
  '/chat-sessions',
  createCrudRouter('aiChatSessions', schema.aiChatSessions, {
    moduleName: 'ai_intelligence',
    withRelations: {
      messages: true,
    },
  })
);

aiRouter.route('/chat-messages', createCrudRouter('aiChatMessages', schema.aiChatMessages, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/feedback', createCrudRouter('aiFeedback', schema.aiFeedback, { moduleName: 'ai_intelligence' }));
aiRouter.route('/training-data', createCrudRouter('aiTrainingData', schema.aiTrainingData, { moduleName: 'ai_intelligence' }));
aiRouter.route('/evaluation-metrics', createCrudRouter('aiEvaluationMetrics', schema.aiEvaluationMetrics, { moduleName: 'ai_intelligence' }));
aiRouter.route('/tools', createCrudRouter('aiTools', schema.aiTools, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/agents', createCrudRouter('aiAgents', schema.aiAgents, { moduleName: 'ai_intelligence' }));
aiRouter.route('/tool-calls', createCrudRouter('aiToolCalls', schema.aiToolCalls, { moduleName: 'ai_intelligence', tenantScoped: false }));
aiRouter.route('/workflow-triggers', createCrudRouter('aiWorkflowTriggers', schema.aiWorkflowTriggers, { moduleName: 'ai_intelligence' }));
aiRouter.route('/audit-logs', createCrudRouter('aiAuditLogs', schema.aiAuditLogs, { moduleName: 'ai_intelligence' }));

// ----------------------------------------------------------------------------
// Child Sub-Resource Endpoints (AI Child Tables)
// ----------------------------------------------------------------------------

/**
 * GET /ai/chat-sessions/:id/messages
 * Returns the conversation transcript for a contract Q&A chat session.
 */
aiRouter.get('/chat-sessions/:id/messages', async (c) => {
  const sessionId = c.req.param('id');
  const messages = await db
    .select()
    .from(schema.aiChatMessages)
    .where(eq(schema.aiChatMessages.sessionId, sessionId))
    .orderBy(asc(schema.aiChatMessages.createdAt));

  return c.json({ success: true, sessionId, data: messages });
});

/**
 * GET /ai/extractions/:id/fields
 * Returns all structured key-value clauses extracted by AI from a contract document.
 */
aiRouter.get('/extractions/:id/fields', async (c) => {
  const extractionId = c.req.param('id');
  const fields = await db
    .select()
    .from(schema.aiExtractedFields)
    .where(eq(schema.aiExtractedFields.extractionId, extractionId));

  return c.json({ success: true, extractionId, data: fields });
});

/**
 * GET /ai/agents/:id/tool-calls
 * Returns execution traces of agent function calls.
 */
aiRouter.get('/agents/:id/tool-calls', async (c) => {
  const agentId = c.req.param('id');
  const toolCalls = await db
    .select()
    .from(schema.aiToolCalls)
    .where(eq(schema.aiToolCalls.agentId, agentId));

  return c.json({ success: true, agentId, data: toolCalls });
});

// ----------------------------------------------------------------------------
// Operational AI Execution Pipelines (Powered by Google Gemini)
// ----------------------------------------------------------------------------

import {
  generateContractSummary,
  evaluateContractRisk,
  chatWithContract,
} from '@/lib/gemini';

/**
 * POST /ai/runs/trigger
 * Launches end-to-end Gemini contract review: summarization, risk scoring, and persist traces.
 */
aiRouter.post('/runs/trigger', async (c) => {
  try {
    const body = await c.req.json();
    const { agreementId, documentText, modelId } = body;
    const orgId = c.get('organizationId');

    if (!documentText) {
      return c.json({ success: false, error: { message: 'documentText is required for AI review' } }, 400);
    }

    const startTime = Date.now();

    // 1. Resolve or create AI Model reference
    let resolvedModelId = modelId;
    if (!resolvedModelId) {
      const existingModel = await db.query.aiModels.findFirst({
        where: eq(schema.aiModels.name, 'gemini-1.5-flash'),
      });
      if (existingModel) {
        resolvedModelId = existingModel.id;
      } else {
        const [newModel] = await db
          .insert(schema.aiModels)
          .values({
            name: 'gemini-1.5-flash',
            provider: 'google',
            version: '1.5-flash',
            type: 'llm',
            config: {},
          })
          .returning();
        resolvedModelId = newModel.id;
      }
    }

    // 2. Create the AI Run record in queued/processing state
    const [run] = await db
      .insert(schema.aiRuns)
      .values({
        organizationId: orgId || '00000000-0000-0000-0000-000000000000',
        modelId: resolvedModelId,
        entityType: 'agreement',
        entityId: agreementId || '00000000-0000-0000-0000-000000000000',
        status: 'processing',
        startedAt: new Date(),
      })
      .returning();

    // 3. Execute Gemini Summarization and Risk Assessment in parallel
    const [summaryResult, riskResult] = await Promise.all([
      generateContractSummary(documentText),
      evaluateContractRisk(documentText),
    ]);

    const latencyMs = Date.now() - startTime;

    // 4. Save raw inference trace
    await db.insert(schema.aiInferences).values({
      runId: run.id,
      input: { promptLength: documentText.length, sampleText: documentText.slice(0, 500) },
      output: { summary: summaryResult, risk: riskResult },
      confidence: '0.9500',
      latencyMs,
    });

    // 5. Save structured summary
    const [summaryRecord] = await db
      .insert(schema.aiSummaries)
      .values({
        entityType: 'agreement',
        entityId: agreementId || run.id,
        summary: summaryResult.executiveSummary,
        keyPoints: summaryResult.keyObligations,
        modelId: resolvedModelId,
        runId: run.id,
      })
      .returning();

    // 6. Save risk assessment score
    const [riskRecord] = await db
      .insert(schema.aiRiskScores)
      .values({
        entityType: 'agreement',
        entityId: agreementId || run.id,
        score: Math.round(Number(riskResult.riskScore) || 0),
        factors: { riskLevel: riskResult.riskLevel, findings: riskResult.findings },
        modelId: resolvedModelId,
        runId: run.id,
      })
      .returning();

    // 7. Complete the AI Run
    await db
      .update(schema.aiRuns)
      .set({
        status: 'completed',
        completedAt: new Date(),
      })
      .where(eq(schema.aiRuns.id, run.id));

    return c.json({
      success: true,
      runId: run.id,
      latencyMs,
      summary: summaryRecord,
      riskAnalysis: riskRecord,
    });
  } catch (err: unknown) {
    console.error('[AI Trigger Error]:', err);
    return c.json(
      {
        success: false,
        error: {
          code: 'AI_EXECUTION_ERROR',
          message: err instanceof Error ? err.message : String(err),
        },
      },
      500
    );
  }
});

/**
 * POST /ai/chat-sessions/:id/messages/send
 * Sends a user message to Gemini Copilot and persists conversation history.
 */
aiRouter.post('/chat-sessions/:id/messages/send', async (c) => {
  try {
    const sessionId = c.req.param('id');
    const orgId = c.get('organizationId');
    const body = await c.req.json();
    const { message, contractText } = body;

    if (!message) {
      return c.json({ success: false, error: { message: 'Message content is required' } }, 400);
    }

    // 1. Fetch conversation history for this session
    const existingMessages = await db
      .select()
      .from(schema.aiChatMessages)
      .where(eq(schema.aiChatMessages.sessionId, sessionId))
      .orderBy(asc(schema.aiChatMessages.createdAt));

    const history = existingMessages.map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // 2. Save user message to database
    await db.insert(schema.aiChatMessages).values({
      organizationId: orgId || '00000000-0000-0000-0000-000000000000',
      sessionId,
      role: 'user',
      content: message,
    });

    // 3. Call Gemini
    const assistantReply = await chatWithContract(
      contractText || 'No contract context provided.',
      history,
      message
    );

    // 4. Save assistant response to database
    const [savedReply] = await db
      .insert(schema.aiChatMessages)
      .values({
        organizationId: orgId || '00000000-0000-0000-0000-000000000000',
        sessionId,
        role: 'assistant',
        content: assistantReply,
      })
      .returning();

    return c.json({
      success: true,
      sessionId,
      message: savedReply,
    });
  } catch (err: unknown) {
    console.error('[AI Chat Error]:', err);
    return c.json(
      {
        success: false,
        error: {
          code: 'CHAT_EXECUTION_ERROR',
          message: err instanceof Error ? err.message : String(err),
        },
      },
      500
    );
  }
});

