import { NextRequest, NextResponse } from "next/server";
import { apiError, parseId, requireApiSession } from "@/lib/api";
import * as validate from "@/lib/validation";
import { getRoomTypeAvailability } from "@/lib/availability";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(); if (auth.error) return auth.error;
  try {
    const params = new URL(req.url).searchParams;
    const result = await getRoomTypeAvailability(parseId(params.get("roomTypeId") ?? "", "roomTypeId"), validate.dateValue(params.get("arrivalDate"), "arrivalDate"), validate.integer(Number(params.get("nights")), "nights", 1));
    if (!result) return NextResponse.json({ error: "Room type not found" }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) { return apiError(error); }
}
