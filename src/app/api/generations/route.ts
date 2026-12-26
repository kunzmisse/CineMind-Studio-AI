import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration serveur Supabase incomplète.");
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function buildScenes(prompt: string) {
  const cleaned = prompt.replace(/\s+/g, " ").trim();
  const sentences = cleaned.match(/[^.!?]+[.!?]?/g)?.map((part) => part.trim()).filter(Boolean) ?? [];
  const scenes: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length > 680 && current) {
      scenes.push(current);
      current = sentence;
    } else {
      current = (current + " " + sentence).trim();
    }
  }
  if (current) scenes.push(current);
  if (!scenes.length) scenes.push(cleaned.slice(0, 680));
  return scenes.slice(0, 8).map((scene) => scene.slice(0, 700));
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const [{ data: { user }, error: authError }, { data: { session } }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);
  if (authError || !user || !session?.access_token) {
    return NextResponse.json({ error: "Connecte-toi pour créer ton film." }, { status: 401 });
  }

  const engineUrl = process.env.CINEMIND_ENGINE_URL?.replace(/\/$/, "");
  if (!engineUrl) {
    return NextResponse.json({ error: "Le moteur CPU CineMind n'est pas encore configuré." }, { status: 503 });
  }

  let body: { projectId?: string; prompt?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (!projectId) return NextResponse.json({ error: "Projet introuvable." }, { status: 400 });

  const admin = adminClient();
  const { data: project, error: projectError } = await admin
    .from("projects").select("id,title,idea,owner_id")
    .eq("id", projectId).eq("owner_id", user.id).single();

  if (projectError || !project) {
    return NextResponse.json({ error: "Ce projet n'existe pas dans ton espace." }, { status: 404 });
  }

  const prompt = typeof body.prompt === "string" && body.prompt.trim().length >= 12
    ? body.prompt.trim() : project.idea;
  if (prompt.length > 12000) return NextResponse.json({ error: "Le scénario est trop long." }, { status: 400 });
  const scenes = buildScenes(prompt);

  const { data: generation, error: insertError } = await admin.from("generations").insert({
    project_id: project.id, owner_id: user.id, kind: "video", status: "processing",
    prompt, provider: "cinemind-cpu", model: "storyboard-voice-ffmpeg-v1",
    progress: 10, usage: { scene_count: scenes.length, renderer: "cpu" },
  }).select("id").single();

  if (insertError || !generation) {
    return NextResponse.json({ error: "Impossible de créer la tâche de génération." }, { status: 500 });
  }

  try {
    const engineResponse = await fetch(engineUrl + "/v1/render", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
      body: JSON.stringify({ title: project.title, scenes }),
      cache: "no-store",
      signal: AbortSignal.timeout(52000),
    });
    if (!engineResponse.ok) {
      const detail = await engineResponse.text();
      throw new Error(detail.slice(0, 400) || "Le moteur CPU a refusé la génération.");
    }

    const video = new Uint8Array(await engineResponse.arrayBuffer());
    if (video.byteLength < 1000) throw new Error("Le moteur a renvoyé un fichier vidéo invalide.");

    const objectPath = user.id + "/" + project.id + "/" + generation.id + ".mp4";
    const { error: uploadError } = await admin.storage.from("cinemind-assets")
      .upload(objectPath, video, { contentType: "video/mp4", upsert: false });
    if (uploadError) throw uploadError;

    const { error: assetError } = await admin.from("assets").insert({
      project_id: project.id, owner_id: user.id, generation_id: generation.id,
      kind: "video", bucket: "cinemind-assets", object_path: objectPath,
      mime_type: "video/mp4", size_bytes: video.byteLength,
      metadata: { renderer: "CineMind CPU Engine", scenes: scenes.length },
    });
    if (assetError) throw assetError;

    await admin.from("generations").update({
      status: "completed", progress: 100,
      usage: { scene_count: scenes.length, renderer: "cpu", size_bytes: video.byteLength },
    }).eq("id", generation.id);
    await admin.from("projects").update({ status: "completed" }).eq("id", project.id);

    const { data: signed } = await admin.storage.from("cinemind-assets")
      .createSignedUrl(objectPath, 60 * 60);

    return NextResponse.json({
      generation: { id: generation.id, status: "completed" },
      videoUrl: signed?.signedUrl ?? null,
      message: "Ton premier film CineMind a été généré.",
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "La génération a échoué.";
    await admin.from("generations").update({
      status: "failed", error_code: "cpu_render_failed", error_message: message.slice(0, 500),
    }).eq("id", generation.id);
    return NextResponse.json({ error: message }, { status: 502 });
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
