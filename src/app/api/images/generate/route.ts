import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { deleteR2Object, getR2ObjectUrl, uploadR2Object } from "@/lib/storage/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration serveur Supabase incomplète.");
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi pour créer une image." }, { status: 401 });

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_AI_API_TOKEN;
  if (!accountId || !apiToken) {
    return NextResponse.json({ error: "Le moteur d’images Cloudflare n’est pas configuré côté serveur." }, { status: 503 });
  }

  let body: { prompt?: unknown; format?: unknown; projectId?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  if (prompt.length < 8 || prompt.length > 2000) {
    return NextResponse.json({ error: "La description doit contenir entre 8 et 2 000 caractères." }, { status: 400 });
  }
  if (!projectId) return NextResponse.json({ error: "Choisis un projet pour classer cette image." }, { status: 400 });

  const admin = adminClient();
  const { data: project, error: projectError } = await admin.from("projects")
    .select("id").eq("id", projectId).eq("owner_id", user.id).single();
  if (projectError || !project) return NextResponse.json({ error: "Projet introuvable dans ton espace." }, { status: 404 });

  const dimensions: Record<string, { width: number; height: number }> = {
    square: { width: 1024, height: 1024 },
    landscape: { width: 1360, height: 768 },
    portrait: { width: 768, height: 1024 },
  };
  const size = dimensions[String(body.format || "square")] || dimensions.square;
  const model = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-4b";
  const endpoint = "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(accountId) + "/ai/run/" + model.split("/").map(encodeURIComponent).join("/");

  try {
    const form = new FormData();
    form.set("prompt", prompt);
    form.set("width", String(size.width));
    form.set("height", String(size.height));
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: "Bearer " + apiToken },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });
    const payload = await response.json() as { success?: boolean; result?: { image?: string }; errors?: Array<{ message?: string }> };
    if (!response.ok || !payload.success || typeof payload.result?.image !== "string") {
      return NextResponse.json({ error: "Le modèle d’images n’a pas pu générer le visuel. Vérifie les droits Workers AI de la clé Cloudflare." }, { status: 502 });
    }

    const image = Buffer.from(payload.result.image, "base64");
    if (image.byteLength < 1000 || image.byteLength > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "Le modèle a renvoyé un fichier image invalide." }, { status: 502 });
    }

    const { data: generation, error: generationError } = await admin.from("generations").insert({
      project_id: project.id,
      owner_id: user.id,
      kind: "image",
      status: "completed",
      prompt,
      provider: "cloudflare-workers-ai",
      model,
      progress: 100,
      usage: { width: size.width, height: size.height },
    }).select("id").single();
    if (generationError || !generation) throw new Error("Impossible d’enregistrer la génération.");

    const objectPath = user.id + "/images/" + crypto.randomUUID() + ".png";
    const bucket = await uploadR2Object(objectPath, image, "image/png");
    const { data: asset, error: assetError } = await admin.from("assets").insert({
      owner_id: user.id,
      project_id: project.id,
      generation_id: generation.id,
      kind: "image",
      bucket,
      object_path: objectPath,
      mime_type: "image/png",
      size_bytes: image.byteLength,
      metadata: { prompt, model, width: size.width, height: size.height, provider: "cloudflare-workers-ai" },
    }).select("id,created_at").single();

    if (assetError || !asset) {
      await deleteR2Object(objectPath).catch(() => undefined);
      await admin.from("generations").update({ status: "failed", error_code: "asset_save_failed" }).eq("id", generation.id);
      throw new Error("Image générée, mais impossible de l’enregistrer dans la médiathèque.");
    }

    const url = await getR2ObjectUrl(objectPath, 3600);
    return NextResponse.json({ image: { id: asset.id, url, prompt, createdAt: asset.created_at, width: size.width, height: size.height, model } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Le service d’images ne répond pas.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
