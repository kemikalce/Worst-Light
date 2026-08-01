import OpenAI from "openai";
import { PERSONAS, PERSONA_KEYS, PersonaKey } from "./personas";

const client = new OpenAI({
  apiKey: process.env.LLM_API_KEY,
  baseURL: process.env.LLM_BASE_URL || undefined, // e.g. https://api.groq.com/openai/v1
});
const MODEL = process.env.LLM_MODEL || "gpt-4o-mini";

export interface Finding {
  persona: string;
  personaIcon: string;
  personaKey: PersonaKey;
  problematicText: string;
  interpretation: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  explanation: string;
  fixSuggestion: string;
  extra: Record<string, unknown>;
  duplicateOf?: number;
  duplicatePersonas?: string[];
}

export interface AnalysisReport {
  originalText: string;
  wordCount: number;
  findings: Finding[];
  personaSummaries: Record<string, string>;
  overallScore: number;
  riskLevel: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
}

const SEVERITY_SCORE: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MODERATE: 2,
  LOW: 1,
};
const SEVERITY_WEIGHT: Record<string, number> = {
  CRITICAL: 15,
  HIGH: 8,
  MODERATE: 3,
  LOW: 1,
};

const CONTENT_POLICY_PATTERNS: RegExp[] = [
  /\b(kill|murder)\s+(myself|yourself)\b/i,
  /how to (make|build) a (bomb|weapon)/i,
];

export function checkContentPolicy(text: string): string | null {
  for (const pattern of CONTENT_POLICY_PATTERNS) {
    if (pattern.test(text)) {
      return "Content policy violation detected.";
    }
  }
  return null;
}

function robustJsonParse(raw: string): { findings: Record<string, unknown>[]; summary?: string } {
  try {
    return JSON.parse(raw);
  } catch {
    // Fallback: pull the first {...} block out of the response
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        /* fall through */
      }
    }
    return { findings: [], summary: "Could not parse model output." };
  }
}

function pickInterpretation(f: Record<string, unknown>): string {
  return (
    (f.worst_framing as string) ||
    (f.worst_interpretation as string) ||
    (f.competitor_response as string) ||
    (f.contradiction as string) ||
    (f.harm_reading as string) ||
    (f.attack_vector as string) ||
    "No interpretation provided"
  );
}

async function runPersona(personaKey: PersonaKey, text: string) {
  const persona = PERSONAS[personaKey];
  const response = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.7,
    messages: [
      { role: "system", content: persona.systemPrompt },
      { role: "user", content: `Analyze the following text:\n\n---\n${text}\n---` },
    ],
  });
  const raw = response.choices[0]?.message?.content || "{}";
  return robustJsonParse(raw);
}

export async function analyzeText(
  text: string,
  personas: PersonaKey[] = PERSONA_KEYS
): Promise<AnalysisReport> {
  const policyViolation = checkContentPolicy(text);
  const report: AnalysisReport = {
    originalText: text,
    wordCount: text.trim().split(/\s+/).filter(Boolean).length,
    findings: [],
    personaSummaries: {},
    overallScore: 0,
    riskLevel: "LOW",
  };

  if (policyViolation) {
    report.personaSummaries.policy = policyViolation;
    return report;
  }

  const results = await Promise.allSettled(
    personas.map((key) => runPersona(key, text))
  );

  results.forEach((result, i) => {
    const key = personas[i];
    const persona = PERSONAS[key];
    if (result.status === "rejected") {
      report.personaSummaries[key] = `Error: ${result.reason}`;
      return;
    }
    const data = result.value;
    report.personaSummaries[key] = data.summary || "No summary";
    for (const f of data.findings || []) {
      report.findings.push({
        persona: persona.name,
        personaIcon: persona.icon,
        personaKey: key,
        problematicText: (f.problematic_text as string) || (f.claim_a as string) || "",
        interpretation: pickInterpretation(f),
        severity: (f.severity as Finding["severity"]) || "MODERATE",
        explanation: (f.explanation as string) || "",
        fixSuggestion: (f.fix_suggestion as string) || "",
        extra: f,
      });
    }
  });

  deduplicate(report);
  calculateScore(report);
  report.findings.sort((a, b) => {
    const sevDiff = SEVERITY_SCORE[b.severity] - SEVERITY_SCORE[a.severity];
    if (sevDiff !== 0) return sevDiff;
    return (a.duplicateOf === undefined ? 0 : 1) - (b.duplicateOf === undefined ? 0 : 1);
  });

  return report;
}

function deduplicate(report: AnalysisReport) {
  const groups = new Map<string, number[]>();
  report.findings.forEach((f, i) => {
    const key = f.problematicText.trim().toLowerCase().slice(0, 100);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(i);
  });

  for (const indices of groups.values()) {
    if (indices.length <= 1) continue;
    const primaryIdx = indices[0];
    const primary = report.findings[primaryIdx];
    primary.duplicatePersonas = [];
    for (const dupIdx of indices.slice(1)) {
      const dup = report.findings[dupIdx];
      dup.duplicateOf = primaryIdx;
      primary.duplicatePersonas.push(dup.persona);
      if (SEVERITY_SCORE[dup.severity] > SEVERITY_SCORE[primary.severity]) {
        primary.severity = dup.severity;
      }
    }
  }
}

function calculateScore(report: AnalysisReport) {
  const active = report.findings.filter((f) => f.duplicateOf === undefined);
  if (active.length === 0) {
    report.overallScore = 0;
    report.riskLevel = "LOW";
    return;
  }
  const weightedSum = active.reduce((sum, f) => sum + (SEVERITY_WEIGHT[f.severity] || 0), 0);
  const lengthFactor = Math.min(1.0, 250 / Math.max(report.wordCount, 50));
  const raw = weightedSum * lengthFactor;
  report.overallScore = Math.min(100, Math.round(raw));

  if (report.overallScore >= 70) report.riskLevel = "CRITICAL";
  else if (report.overallScore >= 40) report.riskLevel = "HIGH";
  else if (report.overallScore >= 20) report.riskLevel = "MODERATE";
  else report.riskLevel = "LOW";
}
