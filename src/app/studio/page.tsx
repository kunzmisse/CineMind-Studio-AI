"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, Bell, BookOpen, Check, ChevronDown,
  Clapperboard, Clock3, Command, Film, FolderOpen, Gauge, Headphones,
  Image as ImageIcon, Layers3, LayoutDashboard, Library, Menu, MoreHorizontal,
  Plus, Search, Settings2, Sparkles, WandSparkles, X, Zap
} from "lucide-react";

type Project = { id: string; title: string; genre: string; duration: string; idea: string; updatedAt: string; status: "Brouillon" | "Prêt à développer" };

const navigation = [
  { section: "ESPACE DE TRAVAIL", items: [{ label: "Vue d’ensemble", icon: LayoutDashboard }, { label: "Mes projets", icon: FolderOpen }] },
  { section: "ATELIER CRÉATIF", items: [{ label: "Créer un film", icon: Clapperboard }, { label: "Scénarios", icon: BookOpen }, { label: "Personnages", icon: Layers3 }, { label: "Studio vocal", icon: Headphones }, { label: "Médiathèque", icon: Library }] },
  { section: "ESPACE PERSONNEL", items: [{ label: "Paramètres", icon: Settings2 }] },
];
const tools = [
  { title: "Film à partir d’une idée", desc: "Transforme un concept en projet cinématographique.", icon: Clapperboard, tag: "POPULAIRE", action: "Créer un film" },
  { title: "Écriture de scénario", desc: "Structure ton récit, tes scènes et tes dialogues.", icon: BookOpen, tag: "ÉCRITURE", action: "Scénarios" },
  { title: "Conception de personnages", desc: "Donne une identité claire à chaque personnage.", icon: Layers3, tag: "UNIVERS", action: "Personnages" },
  { title: "Direction artistique", desc: "Définis l’atmosphère et le langage visuel.", icon: ImageIcon, tag: "VISUEL", action: "Médiathèque" },
];

export default function Home() {
  const [active, setActive] = useState("Vue d’ensemble");
  const [showCreator, setShowCreator] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [idea, setIdea] = useState("");
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("Science-fiction");
  const [duration, setDuration] = useState("3 à 5 minutes");
  const [notice, setNotice] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tous");
  const [loaded, setLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [filmUrl, setFilmUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/projects", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Impossible de charger tes projets pour le moment.");
        return response.json();
      })
      .then((payload: { projects: Array<Record<string, unknown>> }) => {
        if (active) setProjects(payload.projects.map(mapProject));
      })
      .catch(() => {
        if (active) setNotice("La connexion à ton espace projets sera disponible dès que Supabase sera configuré.");
      })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  const visibleProjects = useMemo(() => projects.filter((project) => {
    const matchesQuery = (project.title + " " + project.genre + " " + project.idea).toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "Tous" || project.status === filter;
    return matchesQuery && matchesFilter;
  }), [projects, query, filter]);

  function openCreator() {
    setNotice("");
    setFilmUrl(null);
    setActive("Créer un film");
    setShowCreator(true);
  }

  async function createProject() {
    if (idea.trim().length < 12) {
      setNotice("Ajoute une idée un peu plus détaillée (12 caractères minimum) pour créer ton film.");
      return;
    }
    const cleanTitle = title.trim() || idea.trim().split(/[.!?\\n]/)[0].slice(0, 48) || "Nouveau projet";
    const project: Project = {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
      title: cleanTitle, genre, duration, idea: idea.trim(),
      updatedAt: new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date()),
      status: "Brouillon",
    };
    setIsSaving(true);
    let savedProjectId = "";
    try {
      const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: project.title, idea: project.idea, genre: project.genre, targetDuration: project.duration }) });
      const payload = await response.json() as { project?: Record<string, unknown>; error?: string };
      if (!response.ok || !payload.project) throw new Error(payload.error || "La sauvegarde a échoué.");
      const saved = mapProject(payload.project);
      savedProjectId = saved.id;
      setProjects((current) => [saved, ...current]);
      setShowCreator(false); setActive("Mes projets"); setTitle(""); setIdea("");
      const generationResponse = await fetch("/api/generations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: savedProjectId, prompt: project.idea, duration: project.duration }) });
      const generationPayload = await generationResponse.json() as { generation?: { id: string; status?: string; progress?: number }; videoUrl?: string | null; error?: string; message?: string };
      if (!generationResponse.ok || !generationPayload.generation) throw new Error(generationPayload.error || "Le moteur vidéo n’a pas pu démarrer.");

      const generationId = generationPayload.generation.id;
      setNotice("Génération lancée. Le moteur prépare les scènes et la narration…");
      let completed = false;
      for (let attempt = 0; attempt < 300; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 3000));
        const statusResponse = await fetch("/api/generations?id=" + encodeURIComponent(generationId), { cache: "no-store" });
        const statusPayload = await statusResponse.json() as { generation?: { status?: string; progress?: number }; videoUrl?: string; error?: string };
        if (!statusResponse.ok) throw new Error(statusPayload.error || "Impossible de suivre la génération.");
        if (statusPayload.generation?.status === "failed") throw new Error(statusPayload.error || "Le rendu vidéo a échoué.");
        if (statusPayload.generation?.status === "completed" && statusPayload.videoUrl) {
          setFilmUrl(statusPayload.videoUrl);
          setProjects((current) => current.map((item) => item.id === savedProjectId ? { ...item, status: "Prêt à développer" } : item));
          setNotice("Ton montage vidéo est prêt. Tu peux le regarder ci-dessous.");
          completed = true;
          break;
        }
        const progress = Math.max(1, Math.min(99, Number(statusPayload.generation?.progress) || 1));
        setNotice("Création du film en cours : " + progress + "% · Garde cette page ouverte.");
      }
      if (!completed) throw new Error("Le rendu prend plus de temps que prévu. Ton projet est conservé ; réessaie de consulter son état un peu plus tard.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Impossible de lancer la création du film.";
      setNotice(savedProjectId ? "Ton projet est bien sauvegardé. " + message : message);
    } finally { setIsSaving(false); }
  }

  async function removeProject(id: string) {
    try {
      const response = await fetch("/api/projects?id=" + encodeURIComponent(id), { method: "DELETE" });
      if (!response.ok) throw new Error("La suppression du projet a échoué.");
      setProjects((current) => current.filter((project) => project.id !== id));
    } catch {
      setNotice("Impossible de supprimer ce projet. Réessaie dans un instant.");
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setActive("Vue d’ensemble"); setMobileNav(false); }}>
          <span className="brand-symbol"><Clapperboard size={21} strokeWidth={1.5} /></span>
          <span className="brand-copy"><strong>CineMind</strong><small>STUDIO <i>AI</i></small></span>
        </a>
        <div className="workspace-switch"><span className="workspace-avatar">C</span><span><b>Mon studio</b><small>Espace personnel</small></span><ChevronDown size={15} /></div>
        <nav className="side-nav" aria-label="Navigation principale">
          {navigation.map((group) => <div className="nav-group" key={group.section}>
            <p className="nav-heading">{group.section}</p>
            {group.items.map(({ label, icon: Icon }) => <button key={label} className={`nav-link ${active === label ? "is-active" : ""}`} onClick={() => { setActive(label); setMobileNav(false); if (label === "Créer un film") openCreator(); }}>
              <Icon size={17} strokeWidth={1.7} /><span>{label}</span>{label === "Mes projets" && projects.length > 0 && <em>{projects.length}</em>}
            </button>)}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-top"><span className="plan-icon"><Zap size={14} /></span><span>ESPACE CRÉATEUR</span><span className="plan-pill">BETA</span></div>
            <strong>Ton studio prend forme.</strong>
            <p>Les outils de création se construisent ici, dans un seul espace.</p>
            <div className="plan-line"><span /></div>
            <small>Configuration du moteur à venir</small>
          </div>
          <button className="account-row" onClick={() => setActive("Paramètres")}><span className="account-avatar">CM</span><span><b>Mon compte</b><small>Profil créateur</small></span><MoreHorizontal size={18} /></button>
        </div>
      </aside>

      {mobileNav && <button className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMobileNav(false)} />}
      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNav(!mobileNav)} aria-label="Ouvrir le menu"><Menu size={19} /></button><div className="crumb">CineMind Studio <span>/</span> <b>{active}</b></div></div>
          <div className="topbar-right"><div className="system-status"><i /> Studio opérationnel</div><button className="top-icon" aria-label="Notifications"><Bell size={17} /></button><span className="top-avatar">CM</span></div>
        </header>

        {active === "Vue d’ensemble" && <div className="page-content">
          <section className="hero-panel">
            <div className="hero-backdrop" />
            <div className="hero-content">
              <div className="eyebrow"><span /> L’ATELIER DES HISTOIRES</div>
              <h1>Les grandes histoires<br />commencent par <em>une idée.</em></h1>
              <p>Un espace de création pensé pour donner une forme à ton imagination.<br className="desktop-break" /> Imagine, développe, dirige. Le reste prend vie scène après scène.</p>
              <div className="hero-actions"><button className="btn-gold" onClick={openCreator}><Sparkles size={16} /> Commencer un film <ArrowRight size={16} /></button><button className="btn-quiet" onClick={() => setActive("Mes projets")}>Explorer mes projets <ArrowDownRight size={15} /></button></div>
            </div>
            <div className="hero-caption"><span>01</span><i /> L’IMAGINATION N’A PAS DE LIMITE</div>
          </section>

          <section className="metrics-row">
            <div className="metric"><span className="metric-icon"><Film size={17} /></span><div><small>MES PROJETS</small><strong>{projects.length.toString().padStart(2, "0")}</strong></div><span className="metric-foot">dans ton studio</span></div>
            <div className="metric"><span className="metric-icon"><Clock3 size={17} /></span><div><small>EN COURS</small><strong>{projects.filter((p) => p.status === "Brouillon").length.toString().padStart(2, "0")}</strong></div><span className="metric-foot">à développer</span></div>
            <div className="metric"><span className="metric-icon"><Gauge size={17} /></span><div><small>ESPACE CRÉATIF</small><strong>∞</strong></div><span className="metric-foot">tes idées, ton rythme</span></div>
          </section>

          <section className="section-block">
            <div className="section-title"><div><span className="section-kicker">TON POINT DE DÉPART</span><h2>Que souhaites-tu créer ?</h2></div><span className="section-aside">CHOISIS TON ATELIER <ArrowRight size={13} /></span></div>
            <div className="tool-grid">{tools.map(({ title: toolTitle, desc, icon: Icon, tag, action }, index) => <button className="tool-card" key={toolTitle} onClick={() => { if (index === 0) openCreator(); else setActive(action); }}>
              <div className="tool-card-top"><span className="tool-icon"><Icon size={20} strokeWidth={1.5} /></span><span className="tool-tag">{tag}</span></div><h3>{toolTitle}</h3><p>{desc}</p><span className="tool-arrow"><ArrowRight size={16} /></span>
            </button>)}</div>
          </section>

          <section className="section-block recent-block">
            <div className="section-title"><div><span className="section-kicker">REPRENDRE LE FIL</span><h2>Projets récents</h2></div><button className="text-link" onClick={() => setActive("Mes projets")}>Voir tous les projets <ArrowRight size={14} /></button></div>
            <ProjectList projects={projects.slice(0, 2)} onRemove={removeProject} onOpen={() => setActive("Mes projets")} />
          </section>
          <footer className="page-footer"><span>CINEMIND STUDIO AI</span><span>IMAGINE · DÉVELOPPE · DIRIGE</span><span>VERSION BÊTA</span></footer>
        </div>}

        {active === "Mes projets" && <div className="page-content inner-page">
          <div className="page-heading"><div><span className="section-kicker">TON UNIVERS CRÉATIF</span><h1>Mes projets<span>.</span></h1><p>Retrouve tes idées et poursuis leur développement.</p></div><button className="btn-gold" onClick={openCreator}><Plus size={17} /> Nouveau projet</button></div>
          {notice && <p className="form-error" role="status">{notice}</p>}
          {filmUrl && <div className="generated-film"><video controls playsInline src={filmUrl} style={{ width: "100%", maxWidth: 760, borderRadius: 12, background: "#08090d" }} /><p><a href={filmUrl} target="_blank" rel="noreferrer">Ouvrir ou télécharger le film MP4</a></p></div>}
          <div className="library-toolbar"><label className="search-field"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un projet..." /></label><div className="filter-pills">{["Tous", "Brouillon", "Prêt à développer"].map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
          <ProjectList projects={visibleProjects} onRemove={removeProject} onOpen={() => {}} emptyText="Aucun projet ne correspond à cette recherche." />
        </div>}

        {active !== "Vue d’ensemble" && active !== "Mes projets" && <div className="page-content inner-page">
          <div className="page-heading"><div><span className="section-kicker">ATELIER CINEMIND</span><h1>{active}<span>.</span></h1><p>Un espace dédié pour construire chaque élément de ton prochain univers.</p></div>{active === "Créer un film" && <button className="btn-gold" onClick={openCreator}><Plus size={17} /> Nouveau film</button>}</div>
          <div className="coming-panel"><div className="coming-art"><div className="coming-ring"><WandSparkles size={31} /></div></div><span className="section-kicker">EN COURS DE CONSTRUCTION</span><h2>Chaque détail compte.</h2><p>Cet atelier sera relié à ton espace de projets et au moteur CineMind. Les outils seront activés avec leurs vraies fonctions, pas avec de simples boutons de décoration.</p>{active === "Paramètres" ? <div className="settings-note"><Activity size={16} /> Les réglages du compte et les connexions sécurisées seront disponibles après l’activation de Supabase.</div> : <button className="btn-outline" onClick={() => setActive("Vue d’ensemble")}>Retour à la vue d’ensemble <ArrowRight size={15} /></button>}</div>
        </div>}
      </main>

      {showCreator && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreator(false); }}>
        <section className="creator-modal" role="dialog" aria-modal="true" aria-labelledby="creator-title">
          <div className="modal-head"><div><span className="section-kicker">NOUVEAU PROJET · ÉTAPE 01</span><h2 id="creator-title">Préparons ton prochain film.</h2><p>Pose les premières bases de ton prochain film.</p></div><button className="modal-close" onClick={() => setShowCreator(false)} aria-label="Fermer"><X size={19} /></button></div>
          <div className="form-field"><label htmlFor="project-title">Nom du projet <span>FACULTATIF</span></label><input id="project-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Les voyageurs de l’aube" maxLength={70} /></div>
          <div className="form-field"><label htmlFor="project-idea">Décris ton idée <span>OBLIGATOIRE</span></label><textarea id="project-idea" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="Imagine une histoire, un personnage, un monde… Décris librement ce que tu aimerais voir à l’écran." rows={5} maxLength={3000} /><small className="field-hint">{idea.length}/3000 caractères · Minimum 12 caractères</small></div>
          <div className="form-grid"><div className="form-field"><label htmlFor="project-genre">Genre cinématographique</label><select id="project-genre" value={genre} onChange={(e) => setGenre(e.target.value)}><option>Science-fiction</option><option>Fantastique</option><option>Aventure</option><option>Drame</option><option>Thriller</option><option>Comédie</option><option>Documentaire</option><option>Animation</option></select></div><div className="form-field"><label htmlFor="project-duration">Durée envisagée</label><select id="project-duration" value={duration} onChange={(e) => setDuration(e.target.value)}><option>Moins de 1 minute</option><option>1 à 3 minutes</option><option>3 à 5 minutes</option><option>5 à 10 minutes</option><option>Plus de 10 minutes</option></select></div></div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          <div className="modal-foot"><span><Check size={14} /> {isSaving ? "Enregistrement en cours…" : "Création automatique du film"}</span><button className="btn-gold" onClick={createProject} disabled={isSaving}>{isSaving ? "Démarrage…" : "Créer le film"} <ArrowRight size={16} /></button></div>
          <p className="modal-disclaimer">Le moteur CPU crée un premier montage avec scènes illustrées et narration française. Les images cinématographiques générées par IA viendront dans une prochaine version.</p>
        </section>
      </div>}
    </div>
  );
}

function mapProject(row: Record<string, unknown>): Project {
  const date = typeof row.updated_at === "string" ? new Date(row.updated_at) : new Date();
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? "Sans titre"),
    genre: String(row.genre ?? "Autre"),
    duration: String(row.target_duration ?? "3 à 5 minutes"),
    idea: String(row.idea ?? ""),
    updatedAt: new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date),
    status: row.status === "completed" ? "Prêt à développer" : "Brouillon",
  };
}

function ProjectList({ projects, onRemove, onOpen, emptyText = "Aucun projet pour le moment. Ta prochaine idée peut commencer ici." }: { projects: Project[]; onRemove: (id: string) => void; onOpen: () => void; emptyText?: string }) {
  if (!projects.length) return <div className="empty-state"><span><FolderOpen size={23} /></span><h3>La page est encore à écrire.</h3><p>{emptyText}</p></div>;
  return <div className="project-grid">{projects.map((project, index) => <article className="project-card" key={project.id}><button className={`project-art art-${index % 3}`} onClick={onOpen} aria-label={`Ouvrir ${project.title}`}><span className="art-mark"><Film size={27} strokeWidth={1.2} /></span><span className="art-number">FILM N°{String(index + 1).padStart(2, "0")}</span><span className="art-title">{project.title}</span></button><div className="project-card-body"><div className="project-meta"><span>{project.genre}</span><span>{project.duration}</span></div><h3>{project.title}</h3><p>{project.idea}</p><div className="project-card-foot"><span><i /> {project.status}</span><button onClick={() => onRemove(project.id)} aria-label={`Supprimer ${project.title}`}><MoreHorizontal size={18} /></button></div></div></article>)}</div>;
}
