"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUp, Bot, Check, ChevronDown, Clapperboard, Copy, LoaderCircle, MessageSquare, Plus, Sparkles, WandSparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };
const suggestions = [
  { title: "Développer une idée", prompt: "Aide-moi à transformer cette idée en concept solide, avec un pitch et un synopsis." },
  { title: "Écrire un scénario", prompt: "Aide-moi à construire un scénario avec une structure en trois actes et des scènes fortes." },
  { title: "Créer un personnage", prompt: "Aide-moi à créer un personnage mémorable avec ses objectifs, ses contradictions et son évolution." },
  { title: "Direction artistique", prompt: "Propose une direction artistique cohérente : ambiance, lumière, palette, cadrage et références visuelles originales." },
];

export default function AIWorkspacePage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(-1);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/ai/chat", { method: "GET", cache: "no-store" })
      .then(async (r) => { const data = await r.json(); setAvailable(Boolean(data.available)); if (!r.ok) setError(data.error || "Assistant indisponible."); })
      .catch(() => { setAvailable(false); setError("Impossible de vérifier le service IA."); });
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  async function sendMessage(event?: FormEvent, preset?: string) {
    event?.preventDefault();
    const text = (preset ?? input).trim();
    if (!text || busy) return;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "L’assistant n’a pas pu répondre.");
      setMessages((current) => [...current, { role: "assistant", content: String(payload.reply || "") }]);
      setAvailable(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Une erreur est survenue.");
    } finally { setBusy(false); }
  }

  function newConversation() { setMessages([]); setError(""); }
  async function copyMessage(text: string, index: number) {
    try { await navigator.clipboard.writeText(text); setCopied(index); window.setTimeout(() => setCopied(-1), 1500); } catch { setError("Copie impossible dans ce navigateur."); }
  }

  return (
    <main className="ai-workspace">
      <aside className="ai-rail">
        <Link href="/studio" className="ai-back"><ArrowLeft size={16}/> Retour au studio</Link>
        <div className="ai-brand"><span><Clapperboard size={20}/></span><div><b>CineMind</b><small>INTELLIGENCE STUDIO</small></div></div>
        <button className="ai-new-chat" onClick={newConversation}><Plus size={16}/> Nouvelle conversation</button>
        <div className="ai-rail-label">OUTILS DE L’ASSISTANT</div>
        {suggestions.map((item, index) => <button className="ai-tool-link" key={item.title} onClick={() => sendMessage(undefined, item.prompt)}><span>0{index + 1}</span>{item.title}</button>)}
        <div className="ai-rail-foot"><span className={available ? "ai-dot online" : "ai-dot"}/>{available ? "Moteur IA connecté" : "Moteur IA à configurer"}</div>
      </aside>

      <section className="ai-main">
        <header className="ai-topbar"><div><span className="ai-kicker">CINEMIND / INTELLIGENCE</span><h1>Assistant IA <ChevronDown size={17}/></h1></div><div className="ai-top-actions"><Link href="/images" className="ai-image-link"><Sparkles size={14}/> Créer une image</Link><Link href="/studio" className="ai-top-link">Mon espace créatif <ArrowLeft size={14}/></Link></div></header>
        <div className="ai-conversation">
          {messages.length === 0 ? (
            <div className="ai-welcome">
              <div className="ai-orb"><Sparkles size={26}/></div>
              <span className="ai-kicker">TON PARTENAIRE DE RÉFLEXION</span>
              <h2>Une idée en tête ?<br/><em>On la développe.</em></h2>
              <p>Échange avec CineMind pour explorer une idée, écrire, apprendre, organiser ton travail ou faire avancer un projet créatif.</p>
              <div className="ai-suggestions">{suggestions.map((item) => <button key={item.title} onClick={() => sendMessage(undefined, item.prompt)}><WandSparkles size={16}/><span><b>{item.title}</b><small>{item.prompt}</small></span><ArrowUp size={14}/></button>)}</div>
            </div>
          ) : (
            <div className="ai-messages">
              {messages.map((message, index) => <article className={"ai-message " + message.role} key={index}><div className="ai-message-avatar">{message.role === "assistant" ? <Bot size={17}/> : "M"}</div><div className="ai-message-body"><div className="ai-message-name">{message.role === "assistant" ? "CineMind AI" : "Vous"}</div><p>{message.content}</p>{message.role === "assistant" && <button className="ai-copy" onClick={() => copyMessage(message.content, index)}>{copied === index ? <Check size={13}/> : <Copy size={13}/>} {copied === index ? "Copié" : "Copier"}</button>}</div></article>)}
              {busy && <article className="ai-message assistant"><div className="ai-message-avatar"><Bot size={17}/></div><div className="ai-message-body"><div className="ai-message-name">CineMind AI</div><p className="ai-thinking"><LoaderCircle size={15}/> Réflexion en cours…</p></div></article>}
              <div ref={bottomRef}/>
            </div>
          )}
          {error && <div className="ai-error" role="alert">{error}</div>}
        </div>
        <form className="ai-composer" onSubmit={(event) => sendMessage(event)}>
          <textarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} placeholder="Écris ton message à CineMind…" rows={2} maxLength={6000}/>
          <div className="ai-composer-foot"><span><MessageSquare size={13}/> Entrée pour envoyer · Maj + Entrée pour un retour à la ligne</span><button type="submit" disabled={!input.trim() || busy}><ArrowUp size={17}/></button></div>
        </form>
        <p className="ai-disclaimer">CineMind peut se tromper. Vérifie les informations importantes avant de les utiliser.</p>
      </section>
    </main>
  );
}
