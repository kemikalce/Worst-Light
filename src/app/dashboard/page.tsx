import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ManageBillingButton } from "./manage-billing-button";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const userId = (session!.user as { id: string }).id;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const analyses = await prisma.analysis.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const hasActiveSub = user?.planStatus === "ACTIVE" || user?.planStatus === "TRIALING";
  const trialRemaining = (user?.freeAnalysesCap || 0) - (user?.freeAnalysesUsed || 0);

  return (
    <main className="bg-paper min-h-screen">
      <header className="max-w-4xl mx-auto px-6 pt-8 flex items-center justify-between">
        <Link href="/" className="font-mono text-xs tracking-[0.25em] uppercase text-muted">
          Worst Light
        </Link>
        <Link
          href="/app"
          className="bg-ink text-paper px-4 py-2 font-mono text-xs uppercase tracking-wide hover:bg-alert transition-colors"
        >
          New analysis
        </Link>
      </header>

      <section className="max-w-4xl mx-auto px-6 pt-10 pb-24">
        <h1 className="font-display text-3xl mb-8">Dashboard</h1>

        <div className="border border-ink/15 bg-white/60 p-6 mb-10 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wide text-muted mb-1">Plan status</p>
            <p className="font-display text-xl">
              {hasActiveSub ? "Monthly — unlimited" : `Free — ${Math.max(trialRemaining, 0)} of ${user?.freeAnalysesCap} left`}
            </p>
          </div>
          {hasActiveSub ? (
            <ManageBillingButton />
          ) : (
            <Link
              href="/pricing"
              className="bg-alert text-paper px-4 py-2 font-mono text-xs uppercase tracking-wide hover:opacity-90 transition-opacity"
            >
              Upgrade
            </Link>
          )}
        </div>

        <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-muted mb-4">History</h2>
        {analyses.length === 0 && (
          <p className="text-ink/60 text-sm">No analyses yet. Run your first one.</p>
        )}
        <div className="space-y-3">
          {analyses.map((a) => (
            <div key={a.id} className="border border-ink/10 bg-white/50 p-4 flex items-center justify-between">
              <div className="min-w-0 pr-4">
                <p className="text-sm text-ink/80 truncate">{a.inputText.slice(0, 90)}…</p>
                <p className="font-mono text-xs text-muted mt-1">
                  {new Date(a.createdAt).toLocaleString()}
                </p>
              </div>
              <span className="font-mono text-xs uppercase tracking-wide shrink-0">
                {a.overallScore} · {a.riskLevel}
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
