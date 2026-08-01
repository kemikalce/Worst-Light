"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError("Wrong email or password.");
      return;
    }
    router.push("/app");
  }

  return (
    <main className="bg-paper min-h-screen flex items-center justify-center px-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white/70 border border-ink/10 p-8">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted mb-2">Case file access</p>
        <h1 className="font-display text-2xl mb-6">Sign in</h1>

        <label className="block font-mono text-xs uppercase tracking-wide mb-1">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-ink/20 px-3 py-2 mb-4 bg-white"
        />

        <label className="block font-mono text-xs uppercase tracking-wide mb-1">Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-ink/20 px-3 py-2 mb-4 bg-white"
        />

        {error && <p className="text-alert text-sm mb-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-ink text-paper py-3 font-mono text-sm uppercase tracking-wide hover:bg-alert transition-colors disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>

        <p className="text-sm text-ink/60 mt-4">
          No account yet? <Link href="/signup" className="underline">Open a case file</Link>
        </p>
      </form>
    </main>
  );
}
