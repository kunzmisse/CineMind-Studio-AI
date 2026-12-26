import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration serveur Supabase incomplète.");
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Connecte-toi pour créer un film." }, { status: 401 });

    const workerUrl = process.env.CINEMIND_WORKER_URL;
    const workerToken = process.env.CINEMIND_WORKER_SECRET;
    if (!workerUrl || !workerToken) {
      return NextResponse.json({
        error: "Le moteur vidéo distant n'est pas encore connecté. Ton projet est sauvegardé, mais aucune vidéo n'a été générée."
      }, { status: 503 });
    }

    const body = await request.json() as Record<string, unknown>;
    const projectId = typeof body.projectId === "string" ? body.projectId : "";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    const duration = typeof body.duration === "string" ? body.duration : "1 à 3 minutes";
    if (!projectId || prompt.length < 12 || prompt.length > 12000) {
      return NextResponse.json({ error: "Projet ou scénario invalide." }, { status: 400 });
    }

    const admin = adminClient();
    const { data: project, error: projectError } = await admin
      .from("projects").select("id,title,genre,owner_id").eq("id", projectId).eq("owner_id", user.id).single();
    if (projectError || !project) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });

    const { data: generation, error: insertError } = await admin.from("generations").insert({
      project_id: projectId,
      owner_id: user.id,
      kind: "video",
      status: "queued",
      prompt,
      provider: "cinemind-worker",
      model: "configured-worker",
      progress: 0,
    }).select("id,status,progress,created_at").single();
    if (insertError || !generation) throw insertError ?? new Error("Impossible de créer la tâche.");

    let workerResponse: Response;
    try {
      workerResponse = await fetch(new URL("/jobs", workerUrl).toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${workerToken}` },
        body: JSON.stringify({
          generation_id: generation.id,
          project: { id: project.id, title: project.title, genre: project.genre, duration },
          prompt,
          pipeline: ["storyboard", "character_design", "scene_video", "character_voice", "sound_design", "music", "final_edit", "export"],
          outputs: ["final_video", "scene_videos", "character_images", "dialogue_audio", "soundtrack"],
          callback_url: new URL("/api/generations/callback", request.url).toString(),
          callback_token: workerToken,
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      await admin.from("generations").update({
        status: "failed", error_code: "WORKER_UNREACHABLE",
        error_message: "Le serveur de génération est injoignable."
      }).eq("id", generation.id);
      return NextResponse.json({ error: "Le serveur CineMind est injoignable. La tâche n'a pas pu démarrer." }, { status: 502 });
    }

    if (!workerResponse.ok) {
      const detail = await workerResponse.text().catch(() => "");
      await admin.from("generations").update({
        status: "failed", error_code: "WORKER_REJECTED",
        error_message: detail.slice(0, 500) || "Le serveur a refusé la tâche."
      }).eq("id", generation.id);
      return NextResponse.json({ error: "Le moteur vidéo a refusé la tâche." }, { status: 502 });
    }

    const workerPayload = await workerResponse.json().catch(() => ({})) as { job_id?: string; model?: string };
    if (!workerPayload.job_id) {
      await admin.from("generations").update({
        status: "failed", error_code: "INVALID_WORKER_RESPONSE",
        error_message: "Réponse invalide du moteur vidéo."
      }).eq("id", generation.id);
      return NextResponse.json({ error: "Réponse invalide du moteur vidéo." }, { status: 502 });
    }

    const { error: updateError } = await admin.from("generations").update({
      provider_job_id: workerPayload.job_id,
      model: workerPayload.model || "configured-worker",
      status: "processing",
      progress: 1,
    }).eq("id", generation.id);
    if (updateError) throw updateError;

    return NextResponse.json({ generation: { ...generation, status: "processing", progress: 1 } }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de démarrer la génération.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
    const { data, error } = await supabase.from("generations")
      .select("id,status,progress,error_message,created_at,updated_at")
      .eq("id", id).eq("owner_id", user.id).single();
    if (error || !data) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });
    return NextResponse.json({ generation: data });
  } catch {
    return NextResponse.json({ error: "Impossible de consulter la génération." }, { status: 500 });
  }
}
