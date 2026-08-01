import crypto from "crypto";
import { prisma } from "./prisma";

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export async function createVerificationToken(email: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + TOKEN_TTL_MS);

  // Clear any previous unused tokens for this email first.
  await prisma.verificationToken.deleteMany({ where: { identifier: email } });
  await prisma.verificationToken.create({
    data: { identifier: email, token, expires },
  });

  return token;
}

export async function consumeVerificationToken(token: string): Promise<string | null> {
  const record = await prisma.verificationToken.findUnique({ where: { token } });
  if (!record) return null;

  await prisma.verificationToken.delete({ where: { token } }).catch(() => {});

  if (record.expires < new Date()) return null;
  return record.identifier; // the email address
}
