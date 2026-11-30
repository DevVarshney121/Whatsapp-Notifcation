import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/supabaseServer";
import { cleanPhoneNumber } from "@/lib/whatsapp";

/**
 * POST /api/students
 * Adds either 1 student ({ name, phone, room_no, monthly_fee })
 * or multiple students at once ({ students: [...] }).
 */
export async function POST(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App is locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const rawList = Array.isArray(body?.students) ? body.students : [body];

    const rowsToInsert = [];
    for (const item of rawList) {
      const name = String(item?.name || "").trim();
      const phone = cleanPhoneNumber(item?.phone);
      const room_no = String(item?.room_no || "").trim();
      const monthly_fee = Math.max(0, Number(item?.monthly_fee || 0) || 0);

      if (!name || phone.length < 10) continue;

      rowsToInsert.push({
        owner_id: userId,
        name,
        phone,
        room_no,
        monthly_fee,
        is_active: true,
      });
    }

    if (rowsToInsert.length === 0) {
      return NextResponse.json(
        { error: "Please enter a valid student name and at least a 10-digit WhatsApp number." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("students")
      .insert(rowsToInsert)
      .select("*");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ students: data, inserted: data.length });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to add student." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/students
 * Updates an existing student's name, phone, room_no, or monthly_fee.
 */
export async function PATCH(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App is locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;

  try {
    const body = await request.json();
    const id = Number(body?.id);
    if (!id) {
      return NextResponse.json({ error: "Missing student ID." }, { status: 400 });
    }

    const updates = { updated_at: new Date().toISOString() };
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return NextResponse.json({ error: "Student name cannot be empty." }, { status: 400 });
      updates.name = name;
    }
    if (body.phone !== undefined) {
      const phone = cleanPhoneNumber(body.phone);
      if (phone.length < 10) {
        return NextResponse.json({ error: "Please enter a valid 10-digit WhatsApp number." }, { status: 400 });
      }
      updates.phone = phone;
    }
    if (body.room_no !== undefined) updates.room_no = String(body.room_no).trim();
    if (body.monthly_fee !== undefined) {
      updates.monthly_fee = Math.max(0, Number(body.monthly_fee) || 0);
    }

    const { data, error } = await supabase
      .from("students")
      .update(updates)
      .eq("id", id)
      .eq("owner_id", userId)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ student: data });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || "Failed to update student." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/students?id=123
 * Removes a student from the PG list.
 */
export async function DELETE(request) {
  const auth = await getAuthenticatedContext();
  if (!auth) {
    return NextResponse.json({ error: "App is locked." }, { status: 401 });
  }

  const { supabase, userId } = auth;
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));

  if (!id) {
    return NextResponse.json({ error: "Missing student ID." }, { status: 400 });
  }

  const { error } = await supabase
    .from("students")
    .delete()
    .eq("id", id)
    .eq("owner_id", userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
