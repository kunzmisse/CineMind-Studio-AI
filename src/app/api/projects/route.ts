import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });

    const { data, error } = await supabase
      .from("projects")
      .select("id,title,idea,genre,target_duration,status,screenplay,created_at,updated_at")
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ projects: data ?? [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de charger les projets.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
    const { error } = await supabase.from("projects").delete().eq("id", id).eq("owner_id", user.id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de supprimer le projet.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });

    const body = await request.json() as Record<string, unknown>;
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const idea = typeof body.idea === "string" ? body.idea.trim() : "";
    const genre = typeof body.genre === "string" ? body.genre : "Autre";
    const targetDuration = typeof body.targetDuration === "string" ? body.targetDuration : "3 à 5 minutes";

    if (idea.length < 12 || idea.length > 12000 || title.length > 100) {
      return NextResponse.json({ error: "Vérifie le titre et la description de ton idée." }, { status: 400 });
    }

    const { data, error } = await supabase.from("projects").insert({
      owner_id: user.id,
      title: title || idea.split(/[.!?\n]/)[0].slice(0, 100) || "Nouveau projet",
      idea,
      genre,
      target_duration: targetDuration,
    }).select("id,title,idea,genre,target_duration,status,created_at,updated_at").single();

    if (error) throw error;
    return NextResponse.json({ project: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de créer le projet.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    const body = await request.json() as Record<string, unknown>;
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Projet manquant." }, { status: 400 });
    const updates: Record<string, string> = {};
    if (typeof body.screenplay === "string") updates.screenplay = body.screenplay.slice(0, 50000);
    if (typeof body.idea === "string") updates.idea = body.idea.slice(0, 12000);
    if (typeof body.title === "string" && body.title.trim()) updates.title = body.title.trim().slice(0, 100);
    if (!Object.keys(updates).length) return NextResponse.json({ error: "Aucune modification." }, { status: 400 });
    const { data, error } = await supabase.from("projects").update(updates).eq("id", id).eq("owner_id", user.id).select("id,title,idea,genre,target_duration,status,screenplay,updated_at").single();
    if (error) throw error;
    return NextResponse.json({ project: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible d'enregistrer le projet.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
