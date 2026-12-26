import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const projectId = new URL(request.url).searchParams.get("projectId");
  let query = supabase.from("characters").select("*").order("created_at", { ascending: false });
  if (projectId) query = query.eq("project_id", projectId);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ characters: data });
}
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.projectId !== "string" || typeof body.name !== "string" || !body.name.trim()) return NextResponse.json({ error: "Projet et nom requis." }, { status: 400 });
  const { data, error } = await supabase.from("characters").insert({ owner_id: user.id, project_id: body.projectId, name: body.name.trim().slice(0,80), description: String(body.description ?? "").slice(0,3000), appearance: String(body.appearance ?? "").slice(0,3000), personality: String(body.personality ?? "").slice(0,2000), voice_profile_id: body.voiceProfileId || null }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ character: data }, { status: 201 });
}
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.id !== "string") return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
  const updates: Record<string, unknown> = {};
  for (const key of ["name","description","appearance","personality","voice_profile_id"]) if (key in body) updates[key] = body[key];
  const { data, error } = await supabase.from("characters").update(updates).eq("id", body.id).eq("owner_id", user.id).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ character: data });
}
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
  const { error } = await supabase.from("characters").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}