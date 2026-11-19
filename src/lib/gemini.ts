/**
 * ============================================================================
 * SERVICE: Google Gemini Enterprise AI Engine
 * FILE: src/lib/gemini.ts
 * ============================================================================
 * 
 * WHY WE NEED THIS FILE:
 * Powers Mkataba's AI Studio:
 * 1. Automated contract summarization (Executive Summary & Deal Highlights).
 * 2. Key-value structured clause extraction (Parties, Effective Dates, Values, Governing Law).
 * 3. AI risk scoring and non-standard clause deviation detection.
 * 4. Interactive Q&A conversation over contract documents.
 * 
 * Zero external package dependency: Uses native Web fetch with Gemini 1.5/2.5 API.
 */

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-1.5-flash';

export interface SummaryResult {
  executiveSummary: string;
  keyObligations: string[];
  potentialRisks: string[];
  suggestedActionItems: string[];
}

export interface ExtractionResult {
  title: string;
  parties: Array<{ name: string; role: string; jurisdiction?: string }>;
  effectiveDate?: string;
  expirationDate?: string;
  contractValue?: string;
  governingLaw?: string;
  disputeResolution?: string;
  extractedClauses: Record<string, string>;
}

export interface RiskAnalysisResult {
  riskScore: number; // 0 (safest) to 100 (highest risk)
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  findings: Array<{
    category: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    clauseTitle: string;
    issueDescription: string;
    recommendation: string;
  }>;
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY environment variable is not configured. Set it in .env or .env.local.');
  }
  return key;
}

async function callGeminiApi(
  prompt: string,
  systemInstruction?: string,
  jsonMode: boolean = false,
  model: string = DEFAULT_MODEL
): Promise<string> {
  const apiKey = getApiKey();
  const url = `${GEMINI_API_URL}/${model}:generateContent?key=${apiKey}`;

  const requestBody: Record<string, unknown> = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: jsonMode ? 'application/json' : 'text/plain',
    },
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!textContent) {
    throw new Error('Gemini API returned an empty response.');
  }

  return textContent;
}

/**
 * Generates an executive summary and highlights for a contract document.
 */
export async function generateContractSummary(contractText: string): Promise<SummaryResult> {
  const systemPrompt = `You are a Senior Corporate Legal Counsel specializing in Contract Lifecycle Management (CLM). 
Analyze the provided contract text and output a JSON object adhering to this schema:
{
  "executiveSummary": "Concise 2-3 paragraph commercial overview",
  "keyObligations": ["List of core affirmative commitments"],
  "potentialRisks": ["List of potential financial, operational or legal exposures"],
  "suggestedActionItems": ["Recommended next steps for legal and procurement teams"]
}`;

  const prompt = `Please summarize the following contract document:\n\n${contractText.slice(0, 50000)}`;
  const jsonResponse = await callGeminiApi(prompt, systemPrompt, true);

  return JSON.parse(jsonResponse) as SummaryResult;
}

/**
 * Extracts structured contract metadata and key clause values.
 */
export async function extractContractFields(
  contractText: string,
  targetFields?: string[]
): Promise<ExtractionResult> {
  const systemPrompt = `You are an automated Contract Intelligence Extractor. 
Extract key metadata entities and clauses from the contract. Output a JSON object adhering to this schema:
{
  "title": "Document title",
  "parties": [{ "name": "Company name", "role": "buyer/seller/disclosing/receiving", "jurisdiction": "Country" }],
  "effectiveDate": "YYYY-MM-DD or null",
  "expirationDate": "YYYY-MM-DD or null",
  "contractValue": "Amount and currency string or null",
  "governingLaw": "Jurisdiction or null",
  "disputeResolution": "Arbitration/Litigation venue or null",
  "extractedClauses": { "clause_key": "Clause text summary" }
}
${targetFields ? `Prioritize extracting these fields: ${targetFields.join(', ')}` : ''}`;

  const prompt = `Extract all structured fields from this agreement:\n\n${contractText.slice(0, 50000)}`;
  const jsonResponse = await callGeminiApi(prompt, systemPrompt, true);

  return JSON.parse(jsonResponse) as ExtractionResult;
}

/**
 * Evaluates contract risks, liability exposures, and deviation from standard corporate playbooks.
 */
export async function evaluateContractRisk(
  contractText: string,
  playbookContext?: string
): Promise<RiskAnalysisResult> {
  const systemPrompt = `You are an Enterprise Risk Officer reviewing a commercial contract.
Score the contract risk from 0 (very low risk) to 100 (critical risk) and identify red flags. Output a JSON object:
{
  "riskScore": 45,
  "riskLevel": "medium",
  "findings": [
    {
      "category": "Liability / Indemnity / Termination / IP / Compliance",
      "severity": "low / medium / high / critical",
      "clauseTitle": "Clause name",
      "issueDescription": "Detailed analysis of why this poses risk",
      "recommendation": "Suggested fallback redline wording"
    }
  ]
}
${playbookContext ? `Incorporate corporate playbook rules:\n${playbookContext}` : ''}`;

  const prompt = `Assess the legal and commercial risk of this contract:\n\n${contractText.slice(0, 50000)}`;
  const jsonResponse = await callGeminiApi(prompt, systemPrompt, true);

  return JSON.parse(jsonResponse) as RiskAnalysisResult;
}

/**
 * Interactive multi-turn conversational Q&A over contract context.
 */
export async function chatWithContract(
  contractText: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  userMessage: string
): Promise<string> {
  const apiKey = getApiKey();
  const url = `${GEMINI_API_URL}/${DEFAULT_MODEL}:generateContent?key=${apiKey}`;

  const formattedContents = [
    {
      role: 'user',
      parts: [
        {
          text: `You are an AI Contract Assistant for Mkataba CLM. Use the following contract document as your ground-truth reference:\n\n--- CONTRACT START ---\n${contractText.slice(0, 60000)}\n--- CONTRACT END ---\n\nAnswer questions accurately, quoting relevant clauses when appropriate.`,
        },
      ],
    },
    ...history.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }],
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }],
    },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: formattedContents,
      generationConfig: { temperature: 0.3 },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
}
