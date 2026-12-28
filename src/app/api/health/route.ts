import { NextResponse } from "next/server";
import { checkR2Connection } from "@/lib/storage/r2";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  let r2Storage = "missing_environment";
  const r2Configured = Boolean(
    process.env.CLOUDFLARE_R2_ENDPOINT &&
    process.env.CLOUDFLARE_R2_BUCKET &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY
  );
  if (r2Configured) {
    try {
      await checkR2Connection();
      r2Storage = "connected";
    } catch {
      r2Storage = "connection_failed";
    }
  }

  return NextResponse.json({
    status: "ok",
    app: "CineMind Studio AI",
    checks: {
      supabaseEnvironment: supabaseConfigured ? "configured" : "missing_environment",
      generationEngine: process.env.CINEMIND_GPU_ENGINE_URL || process.env.CINEMIND_ENGINE_URL ? "configured" : "not_connected",
      r2Storage,
      aiAssistant: process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_API_TOKEN ? "configured" : "missing_environment",
    },
    timestamp: new Date().toISOString(),
  }, { status: 200 });
}
