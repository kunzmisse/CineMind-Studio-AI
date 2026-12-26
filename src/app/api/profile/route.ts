import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const [{ data: profile, error }, { data: balance }] = await Promise.all([
    supabase.from("profiles").select("id,display_name,avatar_url,created_at").eq("id", user.id).single(),
    supabase.from("credit_balances").select("balance").eq("user_id", user.id).maybeSingle(),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile, email: user.email, credits: balance?.balance ?? 0 });
}
export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0,80) : "";
  if (!displayName) return NextResponse.json({ error: "Le nom du profil est requis." }, { status: 400 });
  const { data, error } = await supabase.from("profiles").update({ display_name: displayName }).eq("id", user.id).select("id,display_name,avatar_url,created_at").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ profile: data });
}