import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type ChatMessage = { role: "user" | "assistant"; content: string };

async function authenticatedUser() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return error || !user ? null : user;
}

export async function GET() {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Connecte-toi pour utiliser ton assistant." }, { status: 401 });
  const available = Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_AI_API_TOKEN);
  return NextResponse.json({ available });
}

export async function POST(request: Request) {
  const user = await authenticatedUser();
  if (!user) return NextResponse.json({ error: "Connecte-toi pour utiliser ton assistant." }, { status: 401 });

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_AI_API_TOKEN;
  if (!accountId || !apiToken) {
    return NextResponse.json({ error: "Le moteur IA n’est pas encore relié. La clé Cloudflare Workers AI doit être configurée côté serveur dans Vercel." }, { status: 503 });
  }

  let body: { messages?: ChatMessage[] };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 12) {
    return NextResponse.json({ error: "Conversation invalide." }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const item of body.messages) {
    if (!item || (item.role !== "user" && item.role !== "assistant") || typeof item.content !== "string") {
      return NextResponse.json({ error: "Message invalide." }, { status: 400 });
    }
    const content = item.content.trim();
    if (!content || content.length > 6000) return NextResponse.json({ error: "Chaque message doit contenir au maximum 6 000 caractères." }, { status: 400 });
    messages.push({ role: item.role, content });
  }
  if (messages[messages.length - 1]?.role !== "user") return NextResponse.json({ error: "Le dernier message doit être une question." }, { status: 400 });

  const model = process.env.CLOUDFLARE_AI_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  const endpoint = "https://api.cloudflare.com/client/v4/accounts/" + encodeURIComponent(accountId) + "/ai/run/" + model.split("/").map(encodeURIComponent).join("/");
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiToken, "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: "Tu es CineMind AI, un assistant généraliste francophone, clair, utile et honnête. Tu aides à réfléchir, apprendre, écrire, coder, rechercher et développer des projets créatifs. Ne prétends jamais avoir exécuté une action ou vérifié une information si ce n'est pas le cas. Réponds dans la langue de l'utilisateur." },
          ...messages,
        ],
        max_tokens: 1200,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(50000),
    });
    const payload = await response.json() as { success?: boolean; result?: { response?: string }; errors?: Array<{ message?: string }> };
    if (!response.ok || !payload.success || typeof payload.result?.response !== "string") {
      return NextResponse.json({ error: "Le moteur IA a refusé la requête. Vérifie les droits Workers AI de la clé configurée." }, { status: 502 });
    }
    return NextResponse.json({ reply: payload.result.response });
  } catch {
    return NextResponse.json({ error: "Le moteur IA ne répond pas pour le moment. Réessaie dans un instant." }, { status: 502 });
  }
}
