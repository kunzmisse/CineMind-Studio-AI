import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { deleteR2Object, getR2BucketName, isR2Enabled, signR2Object } from "@/lib/storage/r2";

export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configuration serveur Supabase incomplète.");
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const admin = adminClient();
  const { data, error } = await admin.from("assets")
    .select("id,project_id,generation_id,kind,mime_type,size_bytes,metadata,created_at,object_path,bucket")
    .eq("owner_id", user.id).order("created_at", { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const assets = await Promise.all((data ?? []).map(async (asset) => {
    try {
      if (asset.bucket === getR2BucketName() && isR2Enabled()) {
        return { ...asset, url: await signR2Object(asset.object_path, 3600) };
      }
      if (asset.bucket === "cinemind-assets") {
        const { data: signed, error: signedError } = await admin.storage
          .from("cinemind-assets").createSignedUrl(asset.object_path, 3600);
        return { ...asset, url: signedError ? null : signed.signedUrl };
      }
      return { ...asset, url: null };
    } catch {
      return { ...asset, url: null };
    }
  }));
  return NextResponse.json({ assets });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Connecte-toi." }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Identifiant manquant." }, { status: 400 });
  const admin = adminClient();
  const { data: asset, error: lookupError } = await admin.from("assets")
    .select("id,bucket,object_path").eq("id", id).eq("owner_id", user.id).single();
  if (lookupError || !asset) return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });

  if (asset.bucket === getR2BucketName()) {
    if (!isR2Enabled()) return NextResponse.json({ error: "Le stockage R2 est désactivé : active-le avec des identifiants valides avant suppression." }, { status: 503 });
    try { await deleteR2Object(asset.object_path); }
    catch { return NextResponse.json({ error: "Impossible de supprimer le fichier dans R2." }, { status: 502 }); }
  } else {
    const { error: storageError } = await admin.storage.from(asset.bucket).remove([asset.object_path]);
    if (storageError) return NextResponse.json({ error: storageError.message }, { status: 500 });
  }

  const { error } = await admin.from("assets").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
