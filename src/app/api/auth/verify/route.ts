import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeVerificationToken } from "@/lib/verification";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  if (!token) {
    return NextResponse.redirect(`${appUrl}/app?verify=missing`);
  }

  const email = await consumeVerificationToken(token);
  if (!email) {
    return NextResponse.redirect(`${appUrl}/app?verify=invalid`);
  }

  await prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });

  return NextResponse.redirect(`${appUrl}/app?verify=success`);
}
