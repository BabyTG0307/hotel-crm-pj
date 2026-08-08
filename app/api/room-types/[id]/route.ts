import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, parseId, requireApiSession } from "@/lib/api";
import * as validate from "@/lib/validation";
import { writeAudit } from "@/lib/audit";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(["admin"]); if (auth.error) return auth.error;
  try {
    const { id: idParam } = await params;
    const id = parseId(idParam); const body = validate.object(await req.json());
    const room = await prisma.roomType.update({ where: { id }, data: { inventory: validate.integer(body.inventory, "inventory") } });
    await writeAudit({ staffId: Number(auth.session.user.id), action: "room_inventory.updated", entityType: "room_type", entityId: id, details: { inventory: room.inventory } });
    return NextResponse.json(room);
  } catch (error) { return apiError(error); }
}
