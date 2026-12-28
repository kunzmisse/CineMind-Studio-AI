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
  const r2CredentialsPresent = Boolean(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    process.env.CLOUDFLARE_R2_BUCKET &&
    process.env.CLOUDFLARE_R2_ENDPOINT
  );
  const r2Enabled = process.env.CINEMIND_R2_ENABLED === "true" && r2CredentialsPresent;

  return NextResponse.json({
    status: supabaseConfigured ? "ok" : "degraded",
    app: "CineMind Studio AI",
    checks: {
      supabaseEnvironment: supabaseConfigured ? "configured" : "missing_environment",
      generationEngine: generationEngineConfigured ? "configured" : "not_configured",
      mediaStorage: r2Enabled ? "cloudflare_r2_enabled" : "supabase_storage_active",
      r2Credentials: r2CredentialsPresent ? "present" : "incomplete",
    },
    timestamp: new Date().toISOString(),
  }, { status: supabaseConfigured ? 200 : 503 });
}
