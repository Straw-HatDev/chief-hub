import { NextRequest, NextResponse } from "next/server";
import {
  clearSampleUpdates,
  createUpdate,
  listUpdates,
} from "@/db/repository";
import {
  getNorthernIrelandTimeInfo,
  validateUpdatePayload,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listUpdates();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("GET /api/updates failed:", error);
    return NextResponse.json(
      { error: "Failed to load Sunday updates." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { isSunday } = getNorthernIrelandTimeInfo();
    if (!isSunday) {
      return NextResponse.json(
        { error: "ITS NOT SUNDAY, KEEP GRINDING SON!!" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = validateUpdatePayload(body);

    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const created = await createUpdate(parsed.data);
    return NextResponse.json({ update: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/updates failed:", error);
    return NextResponse.json(
      { error: "Failed to save Sunday update." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const scope = request.nextUrl.searchParams.get("scope");
    if (scope !== "samples") {
      return NextResponse.json(
        { error: "Unsupported delete scope." },
        { status: 400 }
      );
    }

    const deleted = await clearSampleUpdates();
    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("DELETE /api/updates failed:", error);
    return NextResponse.json(
      { error: "Failed to clear sample entries." },
      { status: 500 }
    );
  }
}
