import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const r2Configured = Boolean(
    process.env.CLOUDFLARE_R2_ENDPOINT &&
    process.env.CLOUDFLARE_R2_BUCKET &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  );
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return NextResponse.json({
    status: "ok",
    app: "CineMind Studio AI",
    checks: {
      supabaseEnvironment: supabaseConfigured ? "configured" : "missing_environment",
      generationEngine: process.env.CINEMIND_GPU_ENGINE_URL || process.env.CINEMIND_ENGINE_URL ? "configured" : "not_connected",
      r2Storage: r2Configured ? "configured" : "missing_environment",
    },
    timestamp: new Date().toISOString(),
  }, { status: 200 });
}
