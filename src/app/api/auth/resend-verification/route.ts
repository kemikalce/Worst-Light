import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createVerificationToken } from "@/lib/verification";
import { sendVerificationEmail } from "@/lib/email";
import { verifyEmailLimiter, checkRateLimit } from "@/lib/ratelimit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const userId = (session.user as { id: string }).id;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.email) {
    return NextResponse.json({ error: "No email on file." }, { status: 400 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }

  const rl = await checkRateLimit(verifyEmailLimiter, user.email);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Too many verification emails sent. Check your inbox or try again later." },
      { status: 429 }
    );
  }

  const token = await createVerificationToken(user.email);
  await sendVerificationEmail(user.email, token);

  return NextResponse.json({ ok: true });
}
