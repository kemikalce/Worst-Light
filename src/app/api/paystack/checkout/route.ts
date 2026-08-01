import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { initializeTransaction } from "@/lib/paystack";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { planCode, amount, currency } = body as { planCode?: string; amount?: number; currency?: string };

  try {
    const paystackSession = await initializeTransaction(
      session.user.email ?? "",
      amount ?? Number(process.env.PAYSTACK_AMOUNT || 1900),
      planCode,
      currency
    );

    return NextResponse.json({
      url: paystackSession.data.authorization_url,
      reference: paystackSession.data.reference,
    });
  } catch (error) {
    console.error("Paystack checkout failed:", error);
    return NextResponse.json({ error: "Unable to start checkout right now." }, { status: 500 });
  }
}
