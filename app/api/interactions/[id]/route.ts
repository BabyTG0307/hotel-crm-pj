import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession, ValidationError } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

const statuses = ["Open", "Escalated", "Resolved"] as const;
const priorities = ["Urgent", "High", "Normal", "Low"] as const;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession();
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const interaction = await prisma.interaction.findUnique({ where: { id: parseId(id) }, include: { guest: true, hotel: true, booking: true, assignedTo: { select: { id: true, name: true, email: true } } } });
    if (!interaction) return NextResponse.json({ error: "Interaction not found" }, { status: 404 });
    return NextResponse.json(interaction);
  } catch (error) { return apiError(error); }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["manager", "admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = validate.object(await req.json());
    const status = body.status === undefined ? undefined : validate.text(body.status, "status", 50);
    if (status && !statuses.includes(status as (typeof statuses)[number])) throw new ValidationError("status must be Open, Escalated, or Resolved");
    const priority = body.priority === undefined ? undefined : validate.text(body.priority, "priority", 20);
    if (priority && !priorities.includes(priority as (typeof priorities)[number])) throw new ValidationError("priority is invalid");
    const assignedToStaffId = body.assignedToStaffId === undefined ? undefined : validate.integer(body.assignedToStaffId, "assignedToStaffId", 1);
    if (assignedToStaffId && !(await prisma.staff.findUnique({ where: { id: assignedToStaffId } }))) throw new ValidationError("assignedToStaffId does not exist");
    if (status === "Resolved" && body.resolutionNotes === undefined) throw new ValidationError("resolutionNotes is required when resolving a case");
    const interaction = await prisma.interaction.update({
      where: { id: parseId(id) },
      data: {
        ...(status ? { status, resolvedAt: status === "Resolved" ? new Date() : null } : {}),
        ...(priority ? { priority } : {}),
        ...(assignedToStaffId ? { assignedToStaffId } : {}),
        ...(body.dueAt !== undefined ? { dueAt: validate.dateValue(body.dueAt, "dueAt") } : {}),
        ...(body.description !== undefined ? { description: validate.text(body.description, "description", 5000) } : {}),
        ...(body.resolutionNotes !== undefined ? { resolutionNotes: validate.text(body.resolutionNotes, "resolutionNotes", 5000) } : {}),
      },
    });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "interaction.updated", entityType: "interaction", entityId: interaction.id, details: { fields: Object.keys(body) } });
    return NextResponse.json(interaction);
  } catch (error) {
    return apiError(error);
  }
}
