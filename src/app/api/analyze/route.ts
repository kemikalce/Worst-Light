import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { analyzeText } from "@/lib/analyze";
import { analyzeLimiter, checkRateLimit, getClientIp } from "@/lib/ratelimit";

const MAX_TEXT_LENGTH = 10000;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in to run an analysis." }, { status: 401 });
  }
  const userId = (session.user as { id: string }).id;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const hasActiveSub = user.planStatus === "ACTIVE" || user.planStatus === "TRIALING";

  // IP-level throttle, independent of which account is making the call — this is
  // what actually stops one operator farming free trials across many accounts.
  const ip = getClientIp(req);
  const rl = await checkRateLimit(analyzeLimiter, ip);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many analyses from this network. Please slow down and try again shortly.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  // Paying subscribers already completed Paystack checkout, so they're exempt.
  // Free-trial users must verify their email before they can burn trial credits.
  if (!hasActiveSub && !user.emailVerified) {
    return NextResponse.json(
      {
        error: "Verify your email to activate your free analyses.",
        code: "EMAIL_UNVERIFIED",
      },
      { status: 403 }
    );
  }

  const trialRemaining = user.freeAnalysesCap - user.freeAnalysesUsed;
  if (!hasActiveSub && trialRemaining <= 0) {
    return NextResponse.json(
      {
        error: "You've used all your free analyses. Subscribe to keep going.",
        code: "TRIAL_EXHAUSTED",
      },
      { status: 402 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const text = (body.text || "").toString();

  if (!text.trim()) {
    return NextResponse.json({ error: "No text provided." }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `Text too long. Maximum is ${MAX_TEXT_LENGTH} characters.` },
      { status: 400 }
    );
  }

  try {
    const report = await analyzeText(text);

    await prisma.$transaction([
      prisma.analysis.create({
        data: {
          userId,
          inputText: text,
          overallScore: report.overallScore,
          riskLevel: report.riskLevel,
          reportJson: report as unknown as object,
        },
      }),
      ...(!hasActiveSub
        ? [
            prisma.user.update({
              where: { id: userId },
              data: { freeAnalysesUsed: { increment: 1 } },
            }),
          ]
        : []),
    ]);

    return NextResponse.json({ report });
  } catch (err) {
    console.error("Analysis failed:", err);
    return NextResponse.json({ error: "Analysis failed. Please try again." }, { status: 500 });
  }
}
