const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM || "Worst Light <onboarding@resend.dev>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export async function sendVerificationEmail(to: string, token: string) {
  const verifyUrl = `${APP_URL}/api/auth/verify?token=${token}`;

  if (!RESEND_API_KEY) {
    // Dev fallback so the flow is testable without an email provider configured.
    console.log(`\n[dev] Verification link for ${to}:\n${verifyUrl}\n`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to,
      subject: "Confirm your Worst Light account",
      html: `
        <p>Confirm your email to activate your free analyses.</p>
        <p><a href="${verifyUrl}">Verify your email</a></p>
        <p>This link expires in 24 hours. If you didn't sign up, ignore this email.</p>
      `,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error("Failed to send verification email:", res.status, body);
  }
}
