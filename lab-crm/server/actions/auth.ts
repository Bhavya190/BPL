"use server";

import prisma from "../../lib/db/prisma";
import { verifyPassword } from "../../lib/auth/password";
import { setSessionCookie, clearSessionCookie } from "../../lib/auth/session";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { z } from "zod";

const LoginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function loginAdmin(formData: any) {
  const validated = LoginSchema.parse(formData);

  const user = await prisma.user.findUnique({
    where: { email: validated.email },
  });

  if (!user || !user.isActive) {
    return { success: false, error: "Invalid email or inactive user" };
  }

  const isValid = verifyPassword(validated.password, user.passwordHash);
  if (!isValid) {
    return { success: false, error: "Invalid password" };
  }

  await setSessionCookie({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  await logActivity({
    actorId: user.id,
    entityType: ActivityEntityType.USER,
    entityId: user.id,
    action: "LOGIN",
  });

  return { success: true };
}

export async function logoutAdmin() {
  await clearSessionCookie();
  return { success: true };
}
