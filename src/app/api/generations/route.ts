import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getR2BucketName, isR2Enabled, signR2Object, uploadR2Object } from "@/lib/storage/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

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

async function signedVideoUrl(admin: ReturnType<typeof adminClient>, objectPath: string, bucket: string) {
  if (bucket === getR2BucketName()) {
    if (!isR2Enabled()) throw new Error("Le stockage R2 est désactivé ou sa configuration est incomplète.");
    return signR2Object(objectPath, 60 * 60);
  }
  const { data, error } = await admin.storage.from(bucket).createSignedUrl(objectPath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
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

  const gpuEngineUrl = process.env.CINEMIND_GPU_ENGINE_URL?.replace(/\/$/, "");
  const cpuEngineUrl = process.env.CINEMIND_ENGINE_URL?.replace(/\/$/, "");
  const engineUrl = gpuEngineUrl || cpuEngineUrl;
  if (!engineUrl) {
    return NextResponse.json({ error: "Le moteur CineMind n'est pas encore configuré." }, { status: 503 });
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
    project_id: project.id, owner_id: user.id, kind: "video", status: "queued",
    prompt, provider: gpuEngineUrl ? "cinemind-wan-gpu" : "cinemind-cpu",
    model: gpuEngineUrl ? "wan2.2-ti2v-5b" : "storyboard-voice-ffmpeg-v2",
    progress: 0, usage: { scene_count: scenes.length, renderer: gpuEngineUrl ? "gpu" : "cpu", mode: "background" },
  }).select("id").single();

  if (insertError || !generation) {
    return NextResponse.json({ error: "Impossible de créer la tâche de génération." }, { status: 500 });
  }

  try {
    const engineResponse = await fetch(engineUrl + "/v1/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + session.access_token },
      body: JSON.stringify({ title: project.title, scenes }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const engineJob = await engineResponse.json() as { job_id?: string; status?: string; detail?: string };
    if (!engineResponse.ok || !engineJob.job_id) {
      throw new Error(engineJob.detail || "Le moteur CineMind n'a pas pu démarrer.");
    }
    await admin.from("generations").update({
      status: "processing", provider_job_id: engineJob.job_id, progress: 1,
    }).eq("id", generation.id);
    return NextResponse.json({
      generation: { id: generation.id, status: "processing", progress: 1 },
      message: "Ton film est en cours de création. Tu peux suivre sa progression ici.",
    }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de démarrer le rendu.";
    await admin.from("generations").update({
      status: "failed", error_code: "cpu_job_start_failed", error_message: message.slice(0, 500),
    }).eq("id", generation.id);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const [{ data: { user }, error: authError }, { data: { session } }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.auth.getSession(),
    ]);
    if (authError || !user || !session?.access_token) {
      return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });

    const admin = adminClient();
    const { data: generation, error } = await admin.from("generations")
      .select("id,status,progress,error_message,provider_job_id,project_id,owner_id,provider")
      .eq("id", id).eq("owner_id", user.id).single();

    if (error || !generation) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });

    const { data: existingAsset } = await admin.from("assets")
      .select("object_path,bucket").eq("generation_id", id).maybeSingle();
    if (existingAsset?.object_path) {
      const videoUrl = await signedVideoUrl(admin, existingAsset.object_path, existingAsset.bucket);
      return NextResponse.json({ generation: { id, status: "completed", progress: 100 }, videoUrl });
    }

    if (!generation.provider_job_id) {
      return NextResponse.json({ generation: { id, status: generation.status, progress: generation.progress }, error: generation.error_message });
    }

    const engineUrl = generation.provider === "cinemind-wan-gpu"
      ? process.env.CINEMIND_GPU_ENGINE_URL?.replace(/\/$/, "")
      : process.env.CINEMIND_ENGINE_URL?.replace(/\/$/, "");
    if (!engineUrl) return NextResponse.json({ error: "Moteur CineMind non configuré." }, { status: 503 });

    const statusResponse = await fetch(engineUrl + "/v1/jobs/" + encodeURIComponent(generation.provider_job_id), {
      headers: { Authorization: "Bearer " + session.access_token },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const job = await statusResponse.json() as { status?: string; progress?: number; error?: string; detail?: string };
    if (!statusResponse.ok) throw new Error(job.detail || "Impossible de consulter le moteur de rendu.");

    if (job.status === "failed") {
      const message = job.error || "Le rendu vidéo a échoué.";
      await admin.from("generations").update({
        status: "failed", error_code: "cpu_render_failed", error_message: message.slice(0, 500),
      }).eq("id", id);
      return NextResponse.json({ generation: { id, status: "failed", progress: 0 }, error: message });
    }

    if (job.status !== "completed") {
      const progress = Math.max(1, Math.min(95, Number(job.progress) || 1));
      await admin.from("generations").update({ status: "processing", progress }).eq("id", id);
      return NextResponse.json({ generation: { id, status: "processing", progress } });
    }

    const videoResponse = await fetch(engineUrl + "/v1/jobs/" + encodeURIComponent(generation.provider_job_id) + "/video", {
      headers: { Authorization: "Bearer " + session.access_token },
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    if (!videoResponse.ok) throw new Error("Le moteur a terminé, mais la vidéo n'a pas pu être récupérée.");

    const video = new Uint8Array(await videoResponse.arrayBuffer());
    if (video.byteLength < 1000) throw new Error("Le moteur a renvoyé un fichier vidéo invalide.");

    const objectPath = user.id + "/" + generation.project_id + "/" + id + ".mp4";
    const r2StorageEnabled = isR2Enabled();
    const bucket = r2StorageEnabled ? getR2BucketName() : "cinemind-assets";
    if (r2StorageEnabled) {
      await uploadR2Object(objectPath, video, "video/mp4");
    } else {
      const { error: uploadError } = await admin.storage.from(bucket)
        .upload(objectPath, video, { contentType: "video/mp4", upsert: true });
      if (uploadError) throw uploadError;
    }

    const { error: assetError } = await admin.from("assets").insert({
      project_id: generation.project_id, owner_id: user.id, generation_id: id,
      kind: "video", bucket, object_path: objectPath,
      mime_type: "video/mp4", size_bytes: video.byteLength,
      metadata: { renderer: generation.provider === "cinemind-wan-gpu" ? "Wan2.2-TI2V-5B GPU" : "CineMind CPU Engine", mode: "background", storage: r2StorageEnabled ? "cloudflare-r2" : "supabase-storage" },
    });
    if (assetError && !String(assetError.message).toLowerCase().includes("duplicate")) throw assetError;

    await admin.from("generations").update({
      status: "completed", progress: 100,
      usage: { renderer: generation.provider === "cinemind-wan-gpu" ? "gpu" : "cpu", model: generation.provider === "cinemind-wan-gpu" ? "wan2.2-ti2v-5b" : "storyboard-voice-ffmpeg-v2", size_bytes: video.byteLength, mode: "background" },
    }).eq("id", id);
    await admin.from("projects").update({ status: "completed" }).eq("id", generation.project_id);

    const videoUrl = await signedVideoUrl(admin, objectPath, bucket);
    return NextResponse.json({ generation: { id, status: "completed", progress: 100 }, videoUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Impossible de consulter la génération.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
