"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, Cpu, Gauge, Play, ShieldCheck, Zap } from "lucide-react";

type Result = {
  engine: string;
  shape: { m: number; k: number; n: number };
  tileSize: number;
  elapsedMs: number;
  operations: number;
  gigaOpsPerSecond: number;
  maxAbsoluteError: number;
  meanAbsoluteError: number;
  quantization: string;
};

export default function ComputePage() {
  const [size, setSize] = useState(48);
  const [tileSize, setTileSize] = useState(16);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function runBenchmark() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/compute/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size, tileSize }),
      });
      const payload = await response.json();
      if (!response.ok || payload.status !== "completed") throw new Error(payload.error || "Le benchmark a échoué.");
      setResult(payload.result as Result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible d'exécuter le benchmark.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", background: "#090909", color: "#f4f0e8", padding: "clamp(22px, 5vw, 64px)", fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <Link href="/studio" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "#c9a65a", textDecoration: "none", marginBottom: 34 }}><ArrowLeft size={16}/> Retour au studio</Link>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}><span style={{ width: 48, height: 48, display: "grid", placeItems: "center", border: "1px solid #6f592d", borderRadius: 14, color: "#d8b568" }}><Cpu size={24}/></span><div><div style={{ color: "#c9a65a", letterSpacing: 3, fontSize: 11 }}>CINEMIND LABS</div><h1 style={{ fontSize: "clamp(30px, 5vw, 48px)", margin: "5px 0", fontWeight: 600 }}>CineMind Compute</h1></div></div>
        <p style={{ color: "#a9a39a", lineHeight: 1.7, maxWidth: 700 }}>Notre premier noyau de calcul expérimental : quantification INT8 et multiplication matricielle par blocs, exécutées sur le CPU qui héberge le site.</p>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14, margin: "30px 0" }}>
          <div style={{ background: "#151515", border: "1px solid #292929", borderRadius: 16, padding: 20 }}><Cpu color="#d8b568"/><h2 style={{ fontSize: 16 }}>Backend CPU</h2><p style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6 }}>Aucun GPU ni fournisseur IA externe requis pour ce test.</p></div>
          <div style={{ background: "#151515", border: "1px solid #292929", borderRadius: 16, padding: 20 }}><Gauge color="#d8b568"/><h2 style={{ fontSize: 16 }}>Mesure réelle</h2><p style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6 }}>Temps d'exécution, opérations estimées et erreur numérique.</p></div>
          <div style={{ background: "#151515", border: "1px solid #292929", borderRadius: 16, padding: 20 }}><ShieldCheck color="#d8b568"/><h2 style={{ fontSize: 16 }}>Prototype transparent</h2><p style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6 }}>Pas de fausse génération : le test calcule et compare vraiment des matrices.</p></div>
        </section>

        <section style={{ background: "#111", border: "1px solid #34302a", borderRadius: 18, padding: "clamp(20px, 4vw, 32px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#d8b568", fontSize: 12, letterSpacing: 2 }}><Activity size={16}/> TEST DU MOTEUR CPU</div>
          <h2 style={{ fontSize: 23, margin: "12px 0 22px" }}>Lancer un benchmark</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 18 }}>
            <label style={{ display: "grid", gap: 8, color: "#bcb6ac", fontSize: 13 }}>Taille des matrices
              <select value={size} onChange={(e) => setSize(Number(e.target.value))} style={fieldStyle}>{[16, 32, 48, 64, 96, 128].map(v => <option key={v} value={v}>{v} × {v}</option>)}</select>
            </label>
            <label style={{ display: "grid", gap: 8, color: "#bcb6ac", fontSize: 13 }}>Taille des blocs
              <select value={tileSize} onChange={(e) => setTileSize(Number(e.target.value))} style={fieldStyle}>{[4, 8, 16, 32, 64, 128].map(v => <option key={v} value={v}>{v}</option>)}</select>
            </label>
          </div>
          <button onClick={runBenchmark} disabled={busy} style={{ marginTop: 24, border: 0, borderRadius: 10, padding: "13px 20px", background: busy ? "#625638" : "#c9a65a", color: "#100e09", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 10, cursor: busy ? "wait" : "pointer" }}><Play size={16}/>{busy ? "Calcul en cours…" : "Exécuter le calcul"}</button>
          {error && <p role="alert" style={{ color: "#ff9d91", marginTop: 18 }}>{error}</p>}
          {result && <div style={{ marginTop: 28, borderTop: "1px solid #333", paddingTop: 24 }}>
            <div style={{ color: "#d8b568", fontSize: 11, letterSpacing: 2, marginBottom: 14 }}>RÉSULTAT DU CALCUL</div>
            <h3 style={{ fontSize: 17, marginBottom: 18 }}>{result.engine}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
              <Metric label="Temps CPU" value={result.elapsedMs + " ms"}/>
              <Metric label="Débit estimé" value={result.gigaOpsPerSecond + " GOP/s"}/>
              <Metric label="Erreur max." value={String(result.maxAbsoluteError)}/>
              <Metric label="Erreur moyenne" value={String(result.meanAbsoluteError)}/>
              <Metric label="Opérations" value={result.operations.toLocaleString("fr-FR")}/>
              <Metric label="Dimensions" value={result.shape.m + " × " + result.shape.k + " × " + result.shape.n}/>
            </div>
            <p style={{ color: "#aaa", fontSize: 12, lineHeight: 1.6, marginTop: 18 }}>Précision : {result.quantization}. Ces mesures décrivent uniquement cette machine et ce test. Elles ne prouvent pas une supériorité face à un GPU ou à un autre moteur.</p>
          </div>}
        </section>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#8f887c", fontSize: 12, marginTop: 22 }}><Zap size={14} color="#c9a65a"/> Version expérimentale 0.1.0 — moteur CPU, pas encore un modèle génératif.</div>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div style={{ background: "#1a1a1a", borderRadius: 10, padding: 14 }}><div style={{ color: "#999", fontSize: 11, marginBottom: 8 }}>{label}</div><strong style={{ color: "#f3e7cb", fontSize: 20 }}>{value}</strong></div>;
}

const fieldStyle: React.CSSProperties = { background: "#1a1a1a", color: "#f4f0e8", border: "1px solid #484035", borderRadius: 9, padding: "12px 14px", fontSize: 15 };
