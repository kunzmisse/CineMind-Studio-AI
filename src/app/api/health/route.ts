import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );

  return NextResponse.json({
    status: "ok",
    app: "CineMind Studio AI",
    checks: {
      supabaseEnvironment: supabaseConfigured ? "configured" : "missing_environment",
      generationEngine: "not_connected",
    },
    timestamp: new Date().toISOString(),
  }, { status: 200 });
}
