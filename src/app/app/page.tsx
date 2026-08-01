"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

interface Finding {
  persona: string;
  personaIcon: string;
  problematicText: string;
  interpretation: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  explanation: string;
  fixSuggestion: string;
  duplicateOf?: number;
  duplicatePersonas?: string[];
}

interface Report {
  overallScore: number;
  riskLevel: "CRITICAL" | "HIGH" | "MODERATE" | "LOW";
  findings: Finding[];
  personaSummaries: Record<string, string>;
  wordCount: number;
}

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "text-alert border-alert",
  HIGH: "text-alert/80 border-alert/60",
  MODERATE: "text-moderate border-moderate",
  LOW: "text-stamp border-stamp",
};

export default function AppPage() {
  return (
    <Suspense fallback={null}>
      <AppPageInner />
    </Suspense>
  );
}

function AppPageInner() {
  const searchParams = useSearchParams();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    const verify = searchParams.get("verify");
    if (verify === "success") setVerifyNotice("Email verified — you're all set.");
    else if (verify === "invalid") setVerifyNotice("That verification link is invalid or expired. Resend below.");
    else if (verify === "missing") setVerifyNotice("Missing verification token.");
    else if (verify === "pending")
      setVerifyNotice("Check your inbox to confirm your email — that's what activates your 3 free analyses.");
  }, [searchParams]);

  async function runAnalysis() {
    setLoading(true);
    setError(null);
    setErrorCode(null);
    setReport(null);

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setErrorCode(data.code || null);
      setError(data.error || "Something went wrong.");
      return;
    }
    setReport(data.report);
  }

  async function resendVerification() {
    setResending(true);
    const res = await fetch("/api/auth/resend-verification", { method: "POST" });
    setResending(false);
    if (res.ok) setResent(true);
  }

  const activeFindings = report?.findings.filter((f) => f.duplicateOf === undefined) || [];

  return (
    <main className="bg-paper min-h-screen">
      <header className="max-w-4xl mx-auto px-6 pt-8 flex items-center justify-between">
        <Link href="/" className="font-mono text-xs tracking-[0.25em] uppercase text-muted">
          Worst Light
        </Link>
        <Link href="/dashboard" className="font-mono text-xs uppercase tracking-wide hover:text-alert">
          Dashboard
        </Link>
      </header>

      <section className="max-w-4xl mx-auto px-6 pt-10 pb-24">
        <h1 className="font-display text-3xl mb-2">New analysis</h1>
        <p className="text-ink/60 mb-6 text-sm">
          Paste the text below. Six adversarial readers will each pass judgment.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={10000}
          placeholder="Paste your announcement, memo, or post here…"
          className="w-full min-h-[240px] border border-ink/20 bg-white/70 p-4 font-body text-sm leading-relaxed mb-2"
        />
        <div className="flex items-center justify-between mb-6">
          <span className="font-mono text-xs text-muted">{text.length}/10000</span>
          <button
            onClick={runAnalysis}
            disabled={loading || !text.trim()}
            className="bg-ink text-paper px-6 py-3 font-mono text-sm uppercase tracking-wide hover:bg-alert transition-colors disabled:opacity-40"
          >
            {loading ? "Reading in worst light…" : "Run analysis"}
          </button>
        </div>

        {verifyNotice && (
          <div className="border border-ink/20 bg-white/60 p-4 mb-6 text-sm flex items-center justify-between gap-4">
            <span>{verifyNotice}</span>
            {verifyNotice.startsWith("Check your inbox") || verifyNotice.startsWith("That verification") ? (
              resent ? (
                <span className="font-semibold shrink-0">Sent</span>
              ) : (
                <button onClick={resendVerification} disabled={resending} className="underline font-semibold shrink-0">
                  {resending ? "Sending…" : "Resend"}
                </button>
              )
            ) : null}
          </div>
        )}

        {error && (
          <div className="border border-alert text-alert p-4 mb-6 text-sm">
            {error}
            {errorCode === "TRIAL_EXHAUSTED" && (
              <>
                {" "}
                <Link href="/pricing" className="underline font-semibold">
                  See plans →
                </Link>
              </>
            )}
            {errorCode === "EMAIL_UNVERIFIED" && (
              <>
                {" "}
                {resent ? (
                  <span className="font-semibold">Verification email sent — check your inbox.</span>
                ) : (
                  <button onClick={resendVerification} disabled={resending} className="underline font-semibold">
                    {resending ? "Sending…" : "Resend verification email"}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {report && (
          <div>
            <div className="case-divider mb-8" />
            <div className="flex items-center gap-6 mb-10">
              <div
                className={`stamp w-28 h-28 flex-col text-center leading-tight ${SEVERITY_COLOR[report.riskLevel]}`}
              >
                <span className="text-2xl">{report.overallScore}</span>
                <span className="text-[9px]">{report.riskLevel} risk</span>
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-wide text-muted mb-1">
                  {activeFindings.length} finding{activeFindings.length === 1 ? "" : "s"} ·{" "}
                  {report.wordCount} words analyzed
                </p>
                <p className="text-ink/70 text-sm max-w-md">
                  Sorted by severity. Duplicate findings across personas are merged.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {activeFindings.length === 0 && (
                <p className="text-stamp font-mono text-sm">No significant findings. Clean read.</p>
              )}
              {activeFindings.map((f, i) => (
                <article key={i} className={`border-l-4 pl-5 py-2 ${SEVERITY_COLOR[f.severity]}`}>
                  <div className="flex items-center gap-2 mb-1 font-mono text-xs uppercase tracking-wide">
                    <span>{f.personaIcon}</span>
                    <span>{f.persona}</span>
                    <span className="opacity-60">· {f.severity}</span>
                    {f.duplicatePersonas && f.duplicatePersonas.length > 0 && (
                      <span className="opacity-60">
                        · also flagged by {f.duplicatePersonas.join(", ")}
                      </span>
                    )}
                  </div>
                  <blockquote className="font-display text-lg mb-2">&ldquo;{f.problematicText}&rdquo;</blockquote>
                  <p className="text-sm text-ink/80 mb-1">
                    <strong>Worst reading:</strong> {f.interpretation}
                  </p>
                  <p className="text-sm text-ink/70 mb-1">{f.explanation}</p>
                  <p className="text-sm text-stamp">
                    <strong>Fix:</strong> {f.fixSuggestion}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
