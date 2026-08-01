const PAYSTACK_BASE_URL = "https://api.paystack.co";
const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY || "";

export async function initializeTransaction(email: string, amount: number, planCode?: string, currency?: string) {
  if (!paystackSecretKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured.");
  }

  const payload = {
    email,
    amount,
    ...(currency ? { currency } : {}),
    ...(planCode ? { plan: planCode } : {}),
  };

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${paystackSecretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok || !data.status) {
    throw new Error(data.message || "Unable to initialize Paystack checkout.");
  }

  return data;
}

export function buildPaystackCustomerPortalUrl(customerCode: string) {
  const baseUrl = process.env.PAYSTACK_CUSTOMER_PORTAL_URL || "https://dashboard.paystack.com/#/customer";
  return `${baseUrl}/${customerCode}`;
}
