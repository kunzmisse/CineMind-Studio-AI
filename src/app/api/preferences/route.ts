import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const { data, error } = await supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ preferences: data });
}
export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const { data, error } = await supabase.from("user_preferences").upsert({ user_id: user.id, language: String(body.language ?? "fr").slice(0,12), default_tone: String(body.defaultTone ?? "Aventure").slice(0,80), default_voice_profile_id: body.defaultVoiceProfileId || null, preferences: body.preferences ?? {} }, { onConflict: "user_id" }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ preferences: data });
}