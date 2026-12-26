import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const { data, error } = await supabase.from("voice_profiles").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ voices: data });
}
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ error: "Nom requis." }, { status: 400 });
  const { data, error } = await supabase.from("voice_profiles").insert({ owner_id: user.id, name: body.name.trim().slice(0,80), language: String(body.language ?? "fr").slice(0,12), provider: "local", voice_key: String(body.voiceKey ?? "fr").slice(0,80), settings: body.settings ?? {} }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ voice: data }, { status: 201 });
}
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
  const { error } = await supabase.from("voice_profiles").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}