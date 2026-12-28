"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ImagePlus, LoaderCircle, Sparkles, WandSparkles } from "lucide-react";

type GeneratedImage = { id: string; url: string; prompt: string; createdAt: string; width?: number; height?: number; model?: string };
type Asset = { id: string; kind: string; url: string | null; metadata?: Record<string, unknown>; created_at: string };
type Project = { id: string; title: string };

const ideas = [
  "Un plan cinématographique d’une ville futuriste sous la pluie, reflets néon, composition grand angle",
  "Portrait éditorial d’un explorateur dans un désert monumental, lumière dorée et atmosphère épique",
  "Affiche de film indépendante, maison isolée au bord d’une falaise, ciel dramatique, photographie argentique",
];

export default function ImageStudioPage() {
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState("landscape");
  const [projectId, setProjectId] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [latest, setLatest] = useState<GeneratedImage | null>(null);
  const [gallery, setGallery] = useState<Asset[]>([]);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectIdea, setNewProjectIdea] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const [projectError, setProjectError] = useState("");

  async function loadGallery() {
    try {
      const response = await fetch("/api/assets", { cache: "no-store" });
      const data = await response.json();
      if (response.ok) setGallery((data.assets || []).filter((asset: Asset) => asset.kind === "image" && asset.url));
    } catch { /* The generator remains usable even if the gallery cannot load. */ }
  }

  useEffect(() => {
    fetch("/api/projects", { cache: "no-store" }).then(async response => {
      const data = await response.json();
      if (response.ok) {
        const list = (data.projects || []) as Project[];
        setProjects(list);
        if (list.length) setProjectId(list[0].id);
      }
    }).catch(() => undefined);
    void loadGallery();
  }, []);

  async function createProject(event: FormEvent) {
    event.preventDefault();
    if (newProjectIdea.trim().length < 12 || creatingProject) return;
    setCreatingProject(true);
    setProjectError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newProjectTitle.trim(), idea: newProjectIdea.trim() }),
      });
      const data = await response.json();
      if (!response.ok || !data.project?.id) throw new Error(data.error || "Impossible de créer le projet.");
      const created = data.project as Project;
      setProjects(current => [created, ...current]);
      setProjectId(created.id);
      setNewProjectTitle("");
      setNewProjectIdea("");
      setShowCreateProject(false);
    } catch (caught) {
      setProjectError(caught instanceof Error ? caught.message : "Erreur lors de la création du projet.");
    } finally { setCreatingProject(false); }
  }

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (prompt.trim().length < 8 || !projectId || busy) return;
    setBusy(true);
    setError("");
    setLatest(null);
    try {
      const response = await fetch("/api/images/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), format, projectId }),
      });
      const data = await response.json();
      if (!response.ok || !data.image) throw new Error(data.error || "La génération a échoué.");
      setLatest(data.image);
      await loadGallery();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Une erreur est survenue.");
    } finally { setBusy(false); }
  }

  return (
    <main className="image-studio">
      <header className="image-studio-top">
        <Link href="/studio"><ArrowLeft size={16}/> Retour au studio</Link>
        <span><Sparkles size={14}/> CINEMIND / IMAGE LAB</span>
      </header>
      <section className="image-studio-hero">
        <div className="image-studio-kicker">CRÉATION VISUELLE PAR IA</div>
        <h1>Donne une image à <em>tes idées.</em></h1>
        <p>Décris une scène, une ambiance ou une direction artistique. FLUX génère le visuel et CineMind le range dans la médiathèque de ton projet.</p>
      </section>
      <div className="image-studio-layout">
        <form className="image-prompt-panel" onSubmit={generate}>
          <label htmlFor="image-project">PROJET</label>
          <select id="image-project" value={projectId} onChange={event => setProjectId(event.target.value)} disabled={!projects.length}>
            {projects.length ? projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>) : <option value="">Aucun projet disponible</option>}
          </select>
          <button type="button" className="image-create-project-toggle" onClick={() => { setShowCreateProject(value => !value); setProjectError(""); }}>
            {showCreateProject ? "Fermer" : projects.length ? "+ Créer un autre projet" : "+ Créer mon premier projet"}
          </button>
          {showCreateProject && <div className="image-create-project">
            <label htmlFor="new-project-title">NOM DU PROJET</label>
            <input id="new-project-title" value={newProjectTitle} onChange={event => setNewProjectTitle(event.target.value)} placeholder="Ex. Les voyageurs du temps" maxLength={100}/>
            <label htmlFor="new-project-idea">DESCRIPTION DU PROJET</label>
            <textarea id="new-project-idea" value={newProjectIdea} onChange={event => setNewProjectIdea(event.target.value)} placeholder="Décris ton film ou ton idée en quelques phrases…" rows={3} maxLength={12000}/>
            <button type="button" onClick={() => void createProject()} disabled={creatingProject || newProjectIdea.trim().length < 12}>{creatingProject ? "Création…" : "Créer et sélectionner ce projet"}</button>
            {projectError && <p className="image-error" role="alert">{projectError}</p>}
          </div>}
          {!projects.length && <p className="image-project-hint">Crée un projet ici pour pouvoir y enregistrer les images générées.</p>}
          <label htmlFor="image-prompt">DESCRIPTION DE L’IMAGE</label>
          <textarea id="image-prompt" value={prompt} onChange={event => setPrompt(event.target.value)} placeholder="Décris précisément ce que tu veux voir : sujet, décor, lumière, cadrage, ambiance…" maxLength={2000} rows={7}/>
          <div className="image-prompt-count">{prompt.length}/2000</div>
          <label>FORMAT</label>
          <div className="image-format-options">
            <button type="button" className={format === "landscape" ? "selected" : ""} onClick={() => setFormat("landscape")}>Paysage</button>
            <button type="button" className={format === "square" ? "selected" : ""} onClick={() => setFormat("square")}>Carré</button>
            <button type="button" className={format === "portrait" ? "selected" : ""} onClick={() => setFormat("portrait")}>Portrait</button>
          </div>
          <button className="image-generate-button" type="submit" disabled={busy || prompt.trim().length < 8 || !projectId}>
            {busy ? <><LoaderCircle className="image-spin" size={17}/> Génération en cours…</> : <><WandSparkles size={17}/> Générer l’image</>}
          </button>
          {error && <p className="image-error" role="alert">{error}</p>}
          <div className="image-ideas"><b>POUR COMMENCER</b>{ideas.map(idea => <button type="button" key={idea} onClick={() => setPrompt(idea)}>{idea}</button>)}</div>
        </form>
        <section className="image-result-panel">
          <div className="image-result-heading"><span>APERÇU</span><small>FLUX · WORKERS AI</small></div>
          {latest ? <img className="image-result" src={latest.url} alt={latest.prompt}/> : <div className="image-result-empty"><div><ImagePlus size={30}/></div><b>Ton prochain visuel apparaîtra ici</b><span>Décris une image puis lance la génération.</span></div>}
          {latest && <p className="image-result-prompt">{latest.prompt}</p>}
        </section>
      </div>
      <section className="image-gallery-section">
        <div className="image-gallery-heading"><div><span>TA COLLECTION</span><h2>Médiathèque d’images</h2></div><small>{gallery.length} visuel{gallery.length > 1 ? "s" : ""}</small></div>
        {gallery.length ? <div className="image-gallery-grid">{gallery.map(asset => <article className="image-gallery-card" key={asset.id}><img src={asset.url || ""} alt={String(asset.metadata?.prompt || "Image générée")}/><p>{String(asset.metadata?.prompt || "Image CineMind")}</p></article>)}</div> : <div className="image-gallery-empty">Tes images générées seront conservées ici.</div>}
      </section>
    </main>
  );
}
