"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Something went wrong.");
      return;
    }

    const signInRes = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (signInRes?.error) {
      setError("Account created — please sign in.");
      router.push("/login");
      return;
    }
    // Free analyses only activate once the confirmation email is clicked.
    router.push("/app?verify=pending");
  }

  return (
    <main className="bg-paper min-h-screen flex items-center justify-center px-6">
      <form onSubmit={onSubmit} className="w-full max-w-sm bg-white/70 border border-ink/10 p-8">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-muted mb-2">New case file</p>
        <h1 className="font-display text-2xl mb-6">Create your account</h1>

        <label className="block font-mono text-xs uppercase tracking-wide mb-1">Name</label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-ink/20 px-3 py-2 mb-4 bg-white"
        />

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
          minLength={8}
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
          {loading ? "Creating…" : "Start free — 3 analyses"}
        </button>

        <p className="text-sm text-ink/60 mt-4">
          Already have an account? <Link href="/login" className="underline">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
