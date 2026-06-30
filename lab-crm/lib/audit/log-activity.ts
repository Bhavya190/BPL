import prisma from "../db/prisma";
import { ActivityEntityType } from "@prisma/client";

export async function logActivity(params: {
  actorId?: string | null;
  entityType: ActivityEntityType;
  entityId: string;
  action: string;
  before?: any;
  after?: any;
  metadata?: any;
}) {
  try {
    return await prisma.activityLog.create({
      data: {
        actorId: params.actorId || null,
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        before: params.before ? JSON.parse(JSON.stringify(params.before)) : null,
        after: params.after ? JSON.parse(JSON.stringify(params.after)) : null,
        metadata: params.metadata ? JSON.parse(JSON.stringify(params.metadata)) : null,
      },
    });
  } catch (error) {
    console.error("Failed to write audit activity log:", error);
  }
}
