import Link from "next/link";

const PERSONA_PREVIEW = [
  { icon: "⛏️", name: "The Quote-Miner", line: "hunts for the sentence that becomes the headline" },
  { icon: "😈", name: "The Worst-Faith Reader", line: "finds the interpretation you didn't intend" },
  { icon: "🔍", name: "The Pattern Detector", line: "cross-checks every claim against every other claim" },
  { icon: "🏢", name: "The Competitor", line: "reads it like ammunition for a rival pitch" },
  { icon: "🎭", name: "The Identity-Attacker", line: "checks who the text quietly leaves out" },
  { icon: "🕵️", name: "The Dogwhistle Detective", line: "checks coded language against known usage" },
];

export default function LandingPage() {
  return (
    <main className="bg-paper min-h-screen">
      <header className="max-w-5xl mx-auto px-6 pt-8 flex items-center justify-between">
        <span className="font-mono text-xs tracking-[0.25em] uppercase text-muted">
          Case File · Worst Light
        </span>
        <nav className="flex gap-6 font-mono text-xs uppercase tracking-wide">
          <Link href="/pricing" className="hover:text-alert">Pricing</Link>
          <Link href="/login" className="hover:text-alert">Sign in</Link>
        </nav>
      </header>

      <section className="max-w-5xl mx-auto px-6 pt-16 pb-20">
        <div className="flex items-start justify-between gap-10 flex-wrap">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-alert mb-4">
              Before you publish, read it in the &nbsp;<span className="redact-bar">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>
            </p>
            <h1 className="font-display text-5xl md:text-6xl leading-[1.05] mb-6">
              See your text the way your worst critic will.
            </h1>
            <p className="text-lg text-ink/80 leading-relaxed mb-8 max-w-xl">
              Paste an announcement, memo, or post. Six adversarial readers —
              a quote-miner, a plaintiff&rsquo;s attorney, a rival comms team —
              take it apart before your audience does. You get a risk score,
              the exact lines at fault, and a fix for each.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/signup"
                className="bg-ink text-paper px-6 py-3 font-mono text-sm uppercase tracking-wide hover:bg-alert transition-colors"
              >
                Open a case file — free
              </Link>
              <span className="font-mono text-xs text-muted">3 free analyses, no card required</span>
            </div>
          </div>

          <div
            className="stamp text-alert w-40 h-40 shrink-0 flex-col text-center leading-tight"
            aria-hidden="true"
          >
            <span className="text-3xl">73</span>
            <span className="text-[10px]">risk score</span>
          </div>
        </div>
      </section>

      <div className="case-divider max-w-5xl mx-auto" />

      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-muted mb-8">
          The panel
        </h2>
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-8">
          {PERSONA_PREVIEW.map((p) => (
            <div key={p.name} className="flex gap-4 items-start">
              <span className="text-2xl leading-none">{p.icon}</span>
              <div>
                <div className="font-display text-lg">{p.name}</div>
                <div className="text-ink/70 text-sm">{p.line}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="case-divider max-w-5xl mx-auto" />

      <section className="max-w-5xl mx-auto px-6 py-16 text-center">
        <h2 className="font-display text-3xl mb-4">Three reads, free. Then $19/mo.</h2>
        <p className="text-ink/70 mb-8 max-w-md mx-auto">
          Unlimited analyses, full history, and PDF exports on the paid plan.
        </p>
        <Link
          href="/signup"
          className="inline-block bg-ink text-paper px-6 py-3 font-mono text-sm uppercase tracking-wide hover:bg-alert transition-colors"
        >
          Start free
        </Link>
      </section>

      <footer className="max-w-5xl mx-auto px-6 pb-10 pt-4 text-xs text-muted font-mono">
        Worst Light — internal review tool. Not legal advice.
      </footer>
    </main>
  );
}
