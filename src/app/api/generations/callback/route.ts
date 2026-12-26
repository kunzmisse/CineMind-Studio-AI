import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const token = process.env.CINEMIND_VIDEO_WORKER_TOKEN;
  if (!token || request.headers.get("authorization") !== `Bearer ${token}`) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Configuration Supabase serveur manquante.");
    const body = await request.json() as Record<string, unknown>;
    const id = typeof body.generation_id === "string" ? body.generation_id : "";
    const status = body.status;
    const progress = typeof body.progress === "number" ? Math.max(0, Math.min(100, Math.round(body.progress))) : undefined;
    if (!id || !["processing", "completed", "failed"].includes(String(status))) {
      return NextResponse.json({ error: "Événement invalide." }, { status: 400 });
    }
    const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const update: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
    if (progress !== undefined) update.progress = progress;
    if (typeof body.error_message === "string") update.error_message = body.error_message.slice(0, 1000);
    if (typeof body.error_code === "string") update.error_code = body.error_code.slice(0, 100);
    const { error } = await admin.from("generations").update(update).eq("id", id);
    if (error) throw error;
    return NextResponse.json({ accepted: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Callback impossible." }, { status: 500 });
  }
}
