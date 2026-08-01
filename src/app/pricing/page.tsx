"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function PricingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function subscribe() {
    if (status === "loading") return;
    if (!session) {
      router.push("/signup");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/paystack/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 10000 }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      alert(data.error || "Unable to start checkout right now.");
    } catch (error) {
      alert("Unable to start checkout right now.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper px-6 py-16 text-ink">
      <div className="mx-auto mb-14 max-w-3xl text-center">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-muted">Pricing</p>
        <h1 className="mb-4 font-display text-4xl">Three free reads. Then unlimited.</h1>
        <p className="mx-auto max-w-xl text-ink/70">
          Every new account gets 3 free analyses, no card required. Upgrade when you need more.
        </p>
      </div>

      <div className="mx-auto grid max-w-3xl gap-8 md:grid-cols-2">
        <div className="border border-ink/15 bg-white/70 p-8 shadow-sm">
          <h2 className="mb-2 font-display text-2xl">Free</h2>
          <p className="mb-4 font-mono text-3xl">$0</p>
          <ul className="mb-8 space-y-2 text-sm text-ink/70">
            <li>· 3 total analyses</li>
            <li>· All six personas</li>
            <li>· Risk score + findings</li>
          </ul>
          <Link
            href="/signup"
            className="block border border-ink py-3 text-center font-mono text-sm uppercase tracking-wide transition-colors hover:bg-ink hover:text-paper"
          >
            Start free
          </Link>
        </div>

        <div className="relative border-2 border-alert bg-white/80 p-8 shadow-sm">
          <span className="absolute -top-3 right-6 bg-alert px-2 py-1 text-[10px] font-mono uppercase tracking-wide text-paper">
            Most popular
          </span>
          <h2 className="mb-2 font-display text-2xl">Monthly</h2>
          <p className="mb-4 font-mono text-3xl">₵100<span className="text-sm text-ink/50">/mo</span></p>
          <ul className="mb-8 space-y-2 text-sm text-ink/70">
            <li>· Unlimited analyses</li>
            <li>· Full analysis history</li>
            <li>· Cancel anytime</li>
          </ul>
          <button
            onClick={subscribe}
            disabled={loading}
            className="w-full bg-alert py-3 font-mono text-sm uppercase tracking-wide text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Redirecting…" : "Subscribe"}
          </button>
        </div>
      </div>
    </main>
  );
}
