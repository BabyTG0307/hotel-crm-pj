import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditInput = {
  staffId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

export async function writeAudit(input: AuditInput) {
  return prisma.auditLog.create({
    data: {
      staffId: input.staffId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId === undefined || input.entityId === null ? null : String(input.entityId),
      details: input.details,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

export async function safeAudit(input: AuditInput) {
  try { await writeAudit(input); } catch (error) { console.error("Audit write failed", error); }
}
