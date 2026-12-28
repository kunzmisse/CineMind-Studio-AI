import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getR2ObjectUrl, uploadR2Object } from "@/lib/storage/r2";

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

  let body: { prompt?: unknown; format?: unknown };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (prompt.length < 8 || prompt.length > 2000) {
    return NextResponse.json({ error: "La description doit contenir entre 8 et 2 000 caractères." }, { status: 400 });
  }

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

    const objectPath = user.id + "/images/" + crypto.randomUUID() + ".jpg";
    const bucket = await uploadR2Object(objectPath, image, "image/jpeg");
    const admin = adminClient();
    const { data: asset, error: assetError } = await admin.from("assets").insert({
      owner_id: user.id,
      project_id: null,
      generation_id: null,
      kind: "image",
      bucket,
      object_path: objectPath,
      mime_type: "image/jpeg",
      size_bytes: image.byteLength,
      metadata: { prompt, model, width: size.width, height: size.height, provider: "cloudflare-workers-ai" },
    }).select("id,created_at").single();

    if (assetError || !asset) {
      return NextResponse.json({ error: "Image générée, mais impossible d’enregistrer sa fiche dans la médiathèque." }, { status: 500 });
    }

    const url = await getR2ObjectUrl(objectPath, 3600);
    return NextResponse.json({ image: { id: asset.id, url, prompt, createdAt: asset.created_at, width: size.width, height: size.height, model } });
  } catch {
    return NextResponse.json({ error: "Le service d’images ne répond pas pour le moment. Réessaie dans un instant." }, { status: 502 });
  }
}
