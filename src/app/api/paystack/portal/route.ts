import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildPaystackCustomerPortalUrl } from "@/lib/paystack";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const userId = (session.user as { id: string }).id;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.paystackCustomerCode) {
    return NextResponse.json({ error: "No billing account found." }, { status: 404 });
  }

  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "";
  const portalUrl = buildPaystackCustomerPortalUrl(user.paystackCustomerCode);

  return NextResponse.json({ url: origin ? `${portalUrl}?return_url=${encodeURIComponent(`${origin}/dashboard`)}` : portalUrl });
}
