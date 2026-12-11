import { NextRequest, NextResponse } from "next/server";
import { deleteUpdate, editUpdate } from "@/db/repository";
import { validateUpdatePayload } from "@/lib/format";

export const dynamic = "force-dynamic";

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const parsed = validateUpdatePayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await editUpdate(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }

    return NextResponse.json({ update: updated });
  } catch (error) {
    console.error("PATCH /api/updates/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to update Sunday entry." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid entry ID." }, { status: 400 });
    }

    const removed = await deleteUpdate(id);
    if (!removed) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/updates/[id] failed:", error);
    return NextResponse.json(
      { error: "Failed to delete Sunday entry." },
      { status: 500 }
    );
  }
}
