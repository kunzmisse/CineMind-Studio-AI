import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
  const generationEngineConfigured = Boolean(
    process.env.CINEMIND_GPU_ENGINE_URL || process.env.CINEMIND_ENGINE_URL
  );
  const r2StorageConfigured = Boolean(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    process.env.CLOUDFLARE_R2_BUCKET &&
    process.env.CLOUDFLARE_R2_ENDPOINT
  );

  const ready = supabaseConfigured;
  return NextResponse.json({
    status: ready ? "ok" : "degraded",
    app: "CineMind Studio AI",
    checks: {
      supabaseEnvironment: supabaseConfigured ? "configured" : "missing_environment",
      generationEngine: generationEngineConfigured ? "configured" : "not_configured",
      mediaStorage: r2StorageConfigured ? "cloudflare_r2_configured" : "supabase_storage_fallback",
    },
    timestamp: new Date().toISOString(),
  }, { status: ready ? 200 : 503 });
}
