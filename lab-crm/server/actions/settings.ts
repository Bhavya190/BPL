"use server";

import { requireAdmin } from "../../lib/auth/require-admin";
import { getSettings, saveSettings } from "../../lib/settings/store";
import { storageService } from "../../lib/storage";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function updateLabProfile(data: { name: string; address: string; phone: string; email: string }) {
  const session = await requireAdmin();
  
  const current = getSettings();
  const before = { ...current.labProfile };
  
  current.labProfile = {
    name: data.name,
    address: data.address,
    phone: data.phone,
    email: data.email
  };
  
  saveSettings(current);
  
  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.SETTINGS,
    entityId: "LAB_PROFILE",
    action: "UPDATE_LAB_PROFILE",
    before,
    after: current.labProfile
  });
  
  revalidatePath("/settings");
  return { success: true, profile: current.labProfile };
}

export async function updateReportTemplate(data: { headerText: string; footerText: string; signatureText: string }) {
  const session = await requireAdmin();
  
  const current = getSettings();
  const before = { ...current.template };
  
  current.template = {
    headerText: data.headerText,
    footerText: data.footerText,
    signatureText: data.signatureText
  };
  
  saveSettings(current);
  
  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.SETTINGS,
    entityId: "REPORT_TEMPLATE",
    action: "UPDATE_REPORT_TEMPLATE",
    before,
    after: current.template
  });
  
  revalidatePath("/settings");
  return { success: true, template: current.template };
}

export async function checkStorageHealth() {
  await requireAdmin();
  try {
    const testKey = `healthcheck/test-${Date.now()}.txt`;
    const buffer = Buffer.from("MinIO Storage Health Check Verification Connection");
    
    // 1. Put object
    await storageService.putObject({
      key: testKey,
      body: buffer,
      contentType: "text/plain",
      originalName: "test-health.txt"
    });
    
    // 2. Check exists
    const isPresent = await storageService.exists(testKey);
    if (!isPresent) {
      throw new Error("Object uploaded but exists check returned false");
    }
    
    // 3. Delete object
    await storageService.deleteObject(testKey);
    
    return { success: true, message: "Storage service is healthy and online." };
  } catch (err: any) {
    return { success: false, message: `Storage health check failed: ${err.message}` };
  }
}
