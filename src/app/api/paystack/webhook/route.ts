import { headers } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma"; // Adjust this path to your Prisma client instance

/**
 * Paystack Webhook Handler




Cloud computers
New

import { headers } from "next/headers";
import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma"; // Adjust this path to your Prisma client instance

/**
 * Paystack Webhook Handler
 * Path: src/app/api/webhooks/paystack/route.ts
 */

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const signature = headers().get("x-paystack-signature");

    // 1. Verify the signature for security
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      console.error("PAYSTACK_SECRET_KEY is not defined in environment variables");
      return new Response("Configuration error", { status: 500 });
    }

    const hash = crypto
      .createHmac("sha512", secret)
      .update(body)
      .digest("hex");

    if (hash !== signature) {
      return new Response("Invalid signature", { status: 401 });
    }

    const event = JSON.parse(body);

    // 2. Handle different Paystack events
    switch (event.event) {
      case "charge.success":
      case "subscription.create": {
        const data = event.data;
        const customerEmail = data.customer.email;

        // Update user status and Paystack identifiers in Prisma
        await prisma.user.update({
          where: { email: customerEmail },
          data: {
            planStatus: "ACTIVE",
            paystackCustomerCode: data.customer.customer_code,
            paystackSubscriptionCode: data.subscription_code || null,
            paystackPlanCode: data.plan?.plan_code || null,
            paystackNextPaymentDate: data.next_payment_date 
              ? new Date(data.next_payment_date) 
              : null,
          },
        });
        console.log(`Payment success for user: ${customerEmail}`);
        break;
      }

      case "subscription.disable":
      case "subscription.not_renew": {
        const data = event.data;
        
        // Mark subscription as canceled
        await prisma.user.update({
          where: { paystackSubscriptionCode: data.subscription_code },
          data: {
            planStatus: "CANCELED",
          },
        });
        console.log(`Subscription disabled: ${data.subscription_code}`);
        break;
      }

      case "invoice.payment_failed": {
        const data = event.data;
        const customerEmail = data.customer.email;

        await prisma.user.update({
          where: { email: customerEmail },
          data: {
            planStatus: "PAST_DUE",
          },
        });
        console.log(`Payment failed for user: ${customerEmail}`);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.event}`);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error("Paystack Webhook Error:", error);
    return new Response("Webhook handler failed", { status: 500 });
  }
}
