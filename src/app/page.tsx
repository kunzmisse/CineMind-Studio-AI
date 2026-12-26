"use client";

import { useState } from "react";

const nav = [
  { label: "Vue d’ensemble", icon: "⌂", section: "STUDIO" },
  { label: "Créer un film", icon: "✧", section: "STUDIO" },
  { label: "Mes projets", icon: "▤", section: "STUDIO" },
  { label: "Personnages", icon: "◉", section: "CRÉATION" },
  { label: "Studio vocal", icon: "♫", section: "CRÉATION" },
  { label: "Univers & décors", icon: "▧", section: "CRÉATION" },
  { label: "Bibliothèque", icon: "▣", section: "RESSOURCES" },
  { label: "Paramètres", icon: "⚙", section: "ESPACE" },
];

const starters = [
  { icon: "✧", title: "Film à partir d’un texte", desc: "Transforme une idée en véritable projet cinématographique.", prompt: "Créer un film à partir d’un texte" },
  { icon: "▤", title: "Écrire un scénario", desc: "Construis une histoire, ses scènes et ses dialogues.", prompt: "Écrire un scénario" },
  { icon: "◉", title: "Créer un personnage", desc: "Imagine un personnage cohérent pour ton univers.", prompt: "Créer un personnage" },
  { icon: "♫", title: "Créer une voix", desc: "Prépare les voix et dialogues de ton projet.", prompt: "Créer une voix" },
];

export default function Home() {
  const [active, setActive] = useState("Vue d’ensemble");
  const [showCreator, setShowCreator] = useState(false);
  const [idea, setIdea] = useState("");
  const [genre, setGenre] = useState("Science-fiction");
  const [duration, setDuration] = useState("3 à 5 minutes");
  const [notice, setNotice] = useState("");

  function startCreation() {
    if (!idea.trim()) {
      setNotice("Décris ton idée pour commencer.");
      return;
    }
    setNotice("Ton idée est prête. Le moteur de génération sera connecté dans la prochaine étape.");
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">C</div>
          <div><div className="brand-name">CineMind</div><div className="brand-sub">STUDIO AI</div></div>
        </div>
        {["STUDIO", "CRÉATION", "RESSOURCES", "ESPACE"].map((section) => (
          <div key={section}>
            <div className="nav-label">{section}</div>
            {nav.filter((item) => item.section === section).map((item) => (
              <button key={item.label} className={`nav-item ${active === item.label ? "active" : ""}`} onClick={() => { setActive(item.label); if (item.label === "Créer un film") setShowCreator(true); }}>
                <span className="nav-icon">{item.icon}</span>{item.label}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-bottom">
          <div className="credits">
            <div className="credits-title">Solde de crédits</div>
            <div className="credits-number">— <span style={{fontSize:11,color:"#8e8779"}}>crédits</span></div>
            <div className="credits-bar"><span /></div>
            <div className="credits-note">Le système de crédits arrive bientôt.</div>
          </div>
          <div className="profile"><div className="avatar">CM</div><div>Cinéaste<small>Espace personnel</small></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb"><span className="mobile-menu">☰　</span>Studio　/　<b>{active}</b></div>
          <div className="top-actions"><span className="status"><i /> Espace de création</span><button className="icon-btn" aria-label="Notifications">♧</button><button className="icon-btn" aria-label="Profil">CM</button></div>
        </header>

        <section className="hero">
          <div><div className="eyebrow">LE STUDIO CINÉMATOGRAPHIQUE IA</div><h1>Chaque idée mérite<br/>son <span>grand écran.</span></h1><p>Imagine ton histoire. CineMind t’accompagne pour lui donner vie,<br/>de la première phrase à la dernière scène.</p></div>
          <button className="primary-btn" onClick={() => { setShowCreator(true); setActive("Créer un film"); }}>＋　Créer un film</button>
        </section>

        <div className="section-head"><h2>Commencer une création</h2><span>TON STUDIO, TES HISTOIRES</span></div>
        <section className="quick-grid">
          {starters.map((item) => <button className="quick-card" key={item.title} onClick={() => { setShowCreator(true); setNotice(item.prompt); }}>
            <span className="quick-icon">{item.icon}</span><strong>{item.title}</strong><small>{item.desc}</small>
          </button>)}
        </section>

        <section className="feature">
          <div className="feature-copy"><div className="eyebrow">BIENTÔT DANS TON STUDIO</div><h2>De ton imagination<br/>à l’écran.</h2><p>Un seul espace pour développer ton scénario, créer tes personnages, concevoir tes scènes et préparer ton film. Le moteur de génération vidéo sera intégré progressivement.</p><button className="primary-btn" onClick={() => { setShowCreator(true); setActive("Créer un film"); }}>Découvrir le créateur　→</button></div>
          <div className="feature-visual"><div className="film-orb"><div className="orb-core">C</div></div></div>
        </section>

        <div className="section-head"><h2>Projets récents</h2><span>0 PROJET</span></div>
        <section className="project-list"><div className="empty-note">Ton prochain film commencera ici. Crée un projet pour le retrouver dans cet espace.</div></section>
        <div className="footer-note">CINEMIND STUDIO AI　·　IMAGINE. DIRECT. CREATE.</div>
      </main>

      {showCreator && <div role="dialog" aria-modal="true" aria-labelledby="creator-title" style={{position:"fixed",inset:0,zIndex:20,background:"rgba(0,0,0,.76)",display:"grid",placeItems:"center",padding:18}} onMouseDown={(e) => {if(e.target===e.currentTarget)setShowCreator(false);}}>
        <div style={{width:"min(560px,100%)",background:"#12110f",border:"1px solid rgba(216,180,106,.25)",borderRadius:16,padding:26,boxShadow:"0 24px 90px #000"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}><div><div className="eyebrow">NOUVEAU PROJET</div><h2 id="creator-title" style={{fontFamily:"Playfair Display,serif",fontSize:27,fontWeight:500,margin:0}}>Imagine ton prochain film.</h2></div><button className="icon-btn" onClick={()=>setShowCreator(false)} aria-label="Fermer">×</button></div>
          <label style={{display:"block",fontSize:12,color:"#c9c1b2",marginBottom:8}}>Ton idée de film</label>
          <textarea value={idea} onChange={(e)=>setIdea(e.target.value)} placeholder="Une exploratrice découvre une cité oubliée sous les glaces…" rows={5} style={{width:"100%",resize:"vertical",background:"#090909",border:"1px solid var(--line)",borderRadius:9,padding:13,color:"#f4f0e8",outline:"none",fontSize:13,lineHeight:1.6,marginBottom:17}}/>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}><div><label style={{display:"block",fontSize:11,color:"#9b9589",marginBottom:7}}>Genre</label><select value={genre} onChange={(e)=>setGenre(e.target.value)} style={{width:"100%",padding:11,background:"#090909",border:"1px solid var(--line)",borderRadius:8,color:"#eee"}}><option>Science-fiction</option><option>Fantastique</option><option>Aventure</option><option>Drame</option><option>Thriller</option><option>Comédie</option><option>Documentaire</option></select></div><div><label style={{display:"block",fontSize:11,color:"#9b9589",marginBottom:7}}>Durée souhaitée</label><select value={duration} onChange={(e)=>setDuration(e.target.value)} style={{width:"100%",padding:11,background:"#090909",border:"1px solid var(--line)",borderRadius:8,color:"#eee"}}><option>Moins de 1 minute</option><option>1 à 3 minutes</option><option>3 à 5 minutes</option><option>5 à 10 minutes</option></select></div></div>
          {notice && <p style={{fontSize:11,color:"#d8b46a",lineHeight:1.5}}>{notice}</p>}
          <button className="primary-btn" style={{width:"100%"}} onClick={startCreation}>Préparer mon film　→</button>
          <p style={{fontSize:10,color:"#6f6a60",textAlign:"center",margin:"12px 0 0"}}>La création de projet et la génération IA seront activées après la connexion du backend.</p>
        </div>
      </div>}
    </div>
  );
}
