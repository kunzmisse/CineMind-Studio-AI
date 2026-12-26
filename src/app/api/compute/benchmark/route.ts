import { NextRequest, NextResponse } from "next/server";
import { runComputeBenchmark } from "@/lib/cinemind-compute";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    name: "CineMind Compute",
    version: "0.2.0-experimental",
    runtime: "CPU",
    capabilities: ["symmetric-int8-quantization", "tiled-matrix-multiplication", "accuracy-benchmark"],
    limitations: [
      "This is a compute-kernel prototype, not a trained generative AI model.",
      "Performance depends on the host CPU and has not been compared against GPU systems.",
    ],
  });
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const size = Number(body.size ?? 48);
    const tileSize = Number(body.tileSize ?? 16);
    const result = runComputeBenchmark(size, tileSize);
    return NextResponse.json({ status: "completed", result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Benchmark failed";
    const status = message.includes("Supabase n'est pas configuré") ? 503 : 400;
    return NextResponse.json({ status: "error", error: message }, { status });
  }
}
