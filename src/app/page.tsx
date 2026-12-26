import Link from "next/link";
import {
  ArrowRight, Clapperboard, Film, BookOpen, Layers3,
  Play, ShieldCheck, FolderKanban, ChevronRight, MoveUpRight
} from "lucide-react";

const capabilities = [
  { number: "01", icon: Clapperboard, title: "De l’idée au film", text: "Pose les fondations de ton projet, définis son univers et organise les prochaines étapes de création." },
  { number: "02", icon: BookOpen, title: "Un récit qui tient debout", text: "Prépare la structure de ton histoire, ses scènes et sa direction narrative dans un espace dédié." },
  { number: "03", icon: Layers3, title: "Un univers cohérent", text: "Centralise les personnages, les références visuelles et les éléments qui donnent une identité à ton film." },
];

export default function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="landing-brand"><span className="brand-symbol"><Clapperboard size={21}/></span><span className="brand-copy"><strong>CineMind</strong><small>STUDIO <i>AI</i></small></span></Link>
        <nav className="landing-links" aria-label="Navigation du site"><a href="#atelier">L’atelier</a><a href="#methode">Notre approche</a><a href="#vision">La vision</a></nav>
        <div className="landing-nav-actions"><Link href="/login" className="landing-login">Connexion</Link><Link href="/login?mode=signup" className="landing-nav-cta">Créer mon studio <ArrowRight size={15}/></Link></div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-image"/>
        <div className="landing-hero-shade"/>
        <div className="landing-hero-copy">
          <div className="landing-eyebrow"><span/> LE STUDIO DES HISTOIRES QUI PRENNENT FORME</div>
          <h1>Imagine plus loin.<br/><em>Raconte autrement.</em></h1>
          <p>CineMind Studio AI réunit les outils pour imaginer, structurer et développer tes projets cinématographiques, de la première idée à un univers complet.</p>
          <div className="landing-hero-actions"><Link href="/login?mode=signup" className="landing-primary">Entrer dans le studio <ArrowRight size={17}/></Link><a href="#atelier" className="landing-secondary">Explorer l’atelier <ChevronRight size={15}/></a></div>
          <div className="landing-proof"><span><ShieldCheck size={15}/> Espace personnel sécurisé</span><i/><span><FolderKanban size={15}/> Projets centralisés</span></div>
        </div>
        <div className="landing-hero-side"><span>01 — 03</span><i/> UNE IDÉE PEUT TOUT CHANGER</div>
        <div className="landing-scroll">DÉFILER <span/></div>
      </section>

      <section className="landing-intro" id="vision">
        <div className="landing-intro-label"><span className="section-kicker">CINEMIND STUDIO AI</span><span className="landing-index">01 / L’INTENTION</span></div>
        <div className="landing-intro-copy"><h2>Le cinéma commence<br/>bien avant <em>le premier plan.</em></h2><p>Il commence par une idée, une émotion, une image que l’on n’arrive pas à oublier. CineMind est pensé pour transformer cette impulsion en projet clair, organisé et prêt à se développer.</p></div>
      </section>

      <section className="landing-workshop" id="atelier">
        <div className="landing-section-head"><div><span className="section-kicker">UN ESPACE, PLUSIEURS DISCIPLINES</span><h2>Tout commence dans <em>l’atelier.</em></h2></div><p>Un environnement de création pensé pour garder chaque pièce de ton univers à sa place.</p></div>
        <div className="landing-capabilities">
          {capabilities.map((item) => <article className="landing-capability" key={item.number}><div className="landing-cap-top"><span>{item.number}</span><item.icon size={22} strokeWidth={1.4}/></div><h3>{item.title}</h3><p>{item.text}</p><div className="landing-cap-line"/></article>)}
        </div>
        <div className="landing-feature"><div className="landing-feature-visual"><div className="landing-feature-photo"/><div className="landing-feature-stamp"><Film size={20}/><span>STORY<br/>DEVELOPMENT</span></div><div className="landing-feature-index">CM / 001</div></div><div className="landing-feature-copy"><span className="section-kicker">TON ESPACE DE TRAVAIL</span><h2>Un projet.<br/><em>Une vision.</em><br/>Un seul endroit.</h2><p>Retrouve tes projets, reprends une idée là où tu l’as laissée et garde une vue claire sur ton travail. Ton espace créatif évolue avec tes histoires.</p><Link href="/login?mode=signup" className="landing-text-link">Créer mon espace <MoveUpRight size={16}/></Link></div></div>
      </section>

      <section className="landing-method" id="methode">
        <div className="landing-method-art"><div className="landing-method-image"/><div className="landing-method-number">02<span> / LA MÉTHODE</span></div><div className="landing-play-mark"><Play size={17} fill="currentColor"/></div></div>
        <div className="landing-method-copy"><span className="section-kicker">DE L’INSPIRATION À LA STRUCTURE</span><h2>Avance à ton rythme.<br/><em>Garde le contrôle.</em></h2><div className="landing-steps"><div><b>01</b><span><strong>Décris ton idée</strong><small>Donne une première forme à ton histoire.</small></span></div><div><b>02</b><span><strong>Organise ton projet</strong><small>Retrouve tes choix et tes éléments créatifs.</small></span></div><div><b>03</b><span><strong>Développe ton univers</strong><small>Construis progressivement les fondations de ton film.</small></span></div></div><Link href="/login?mode=signup" className="landing-primary">Commencer maintenant <ArrowRight size={16}/></Link></div>
      </section>

      <section className="landing-quote"><span className="section-kicker">L’IMAGINATION N’A PAS DE FORMAT</span><p>« Les grandes histoires<br/>commencent par <em>une idée.</em> »</p><div className="landing-quote-rule"/><span>CINEMIND STUDIO AI</span></section>

      <footer className="landing-footer"><Link href="/" className="landing-brand"><span className="brand-symbol"><Clapperboard size={20}/></span><span className="brand-copy"><strong>CineMind</strong><small>STUDIO <i>AI</i></small></span></Link><span>IMAGINE · DÉVELOPPE · DIRIGE</span><span>© {new Date().getFullYear()} CINEMIND STUDIO AI</span></footer>
    </main>
  );
}
