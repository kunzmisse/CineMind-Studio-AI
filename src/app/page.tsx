import Link from "next/link";
import {
  ArrowRight, Clapperboard, MessageSquare, FolderKanban, Image,
  Code2, Search, Layers3, ShieldCheck, ChevronRight, MoveUpRight
} from "lucide-react";

const capabilities = [
  { number: "01", icon: MessageSquare, title: "Une IA pour tout explorer", text: "Pose tes questions, apprends, réfléchis, écris et trouve de nouvelles idées dans une conversation naturelle." },
  { number: "02", icon: FolderKanban, title: "Des projets qui gardent le fil", text: "Rassemble tes conversations, tes consignes et tes fichiers dans des espaces de travail dédiés." },
  { number: "03", icon: Layers3, title: "De l’idée au résultat", text: "Passe de la discussion à un contenu concret : texte, code, recherche ou création, selon les outils disponibles." },
];

const tools = [
  { icon: MessageSquare, title: "Chat", text: "Comprendre, apprendre et réfléchir." },
  { icon: Image, title: "Create", text: "Imaginer et préparer des contenus visuels." },
  { icon: Code2, title: "Code", text: "Écrire, comprendre et corriger du code." },
  { icon: Search, title: "Research", text: "Structurer une recherche et ses sources." },
];

export default function LandingPage() {
  return (
    <main className="landing">
      <header className="landing-nav">
        <Link href="/" className="landing-brand"><span className="brand-symbol"><Clapperboard size={21}/></span><span className="brand-copy"><strong>CineMind</strong><small>AI <i>WORKSPACE</i></small></span></Link>
        <nav className="landing-links" aria-label="Navigation du site"><a href="#atelier">Fonctions</a><a href="#methode">Comment ça marche</a><a href="#offres">Offres</a></nav>
        <div className="landing-nav-actions"><Link href="/login" className="landing-login">Connexion</Link><Link href="/login?mode=signup" className="landing-nav-cta">Essayer gratuitement <ArrowRight size={15}/></Link></div>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-image"/>
        <div className="landing-hero-shade"/>
        <div className="landing-hero-copy">
          <div className="landing-eyebrow"><span/> TON ESPACE D’INTELLIGENCE ET DE CRÉATION</div>
          <h1>Une idée.<br/><em>Toutes les possibilités.</em></h1>
          <p>CineMind est une IA généraliste pour poser tes questions, développer tes idées et les transformer en projets concrets. Un assistant, plusieurs façons de créer.</p>
          <div className="landing-hero-actions"><Link href="/login?mode=signup" className="landing-primary">Commencer gratuitement <ArrowRight size={17}/></Link><a href="#atelier" className="landing-secondary">Découvrir CineMind <ChevronRight size={15}/></a></div>
          <div className="landing-proof"><span><ShieldCheck size={15}/> Espace personnel</span><i/><span><FolderKanban size={15}/> Projets organisés</span></div>
        </div>
        <div className="landing-hero-side"><span>01 — 04</span><i/> UNE CONVERSATION PEUT DEVENIR UN PROJET</div>
        <div className="landing-scroll">DÉFILER <span/></div>
      </section>

      <section className="landing-intro" id="vision">
        <div className="landing-intro-label"><span className="section-kicker">CINEMIND AI</span><span className="landing-index">01 / LA VISION</span></div>
        <div className="landing-intro-copy"><h2>Pas seulement des réponses.<br/><em>Des choses à accomplir.</em></h2><p>Une bonne IA ne devrait pas s’arrêter à une réponse dans une fenêtre de chat. CineMind aide à clarifier une idée, garder le contexte et avancer jusqu’à un résultat que tu peux réutiliser.</p></div>
      </section>

      <section className="landing-workshop" id="atelier">
        <div className="landing-section-head"><div><span className="section-kicker">UN ASSISTANT, PLUSIEURS DISCIPLINES</span><h2>Tout commence par <em>une conversation.</em></h2></div><p>Les outils sont réunis autour de tes besoins, sans perdre le fil de ton travail.</p></div>
        <div className="landing-capabilities">
          {capabilities.map((item) => <article className="landing-capability" key={item.number}><div className="landing-cap-top"><span>{item.number}</span><item.icon size={22} strokeWidth={1.4}/></div><h3>{item.title}</h3><p>{item.text}</p><div className="landing-cap-line"/></article>)}
        </div>
        <div className="landing-feature"><div className="landing-feature-visual"><div className="landing-feature-photo"/><div className="landing-feature-stamp"><Layers3 size={20}/><span>ONE<br/>WORKSPACE</span></div><div className="landing-feature-index">CM / AI</div></div><div className="landing-feature-copy"><span className="section-kicker">TES OUTILS AU MÊME ENDROIT</span><h2>Discute.<br/><em>Construis.</em><br/>Reprends.</h2><p>Du chat généraliste aux espaces de projets, CineMind est conçu pour accompagner plusieurs étapes d’un même travail. Les outils s’activent au fur et à mesure qu’ils sont réellement disponibles.</p><Link href="/login?mode=signup" className="landing-text-link">Créer mon espace <MoveUpRight size={16}/></Link></div></div>
        <div className="landing-capabilities">
          {tools.map((item, index) => <article className="landing-capability" key={item.title}><div className="landing-cap-top"><span>0{index + 4}</span><item.icon size={22} strokeWidth={1.4}/></div><h3>{item.title}</h3><p>{item.text}</p><div className="landing-cap-line"/></article>)}
        </div>
      </section>

      <section className="landing-method" id="methode">
        <div className="landing-method-art"><div className="landing-method-image"/><div className="landing-method-number">02<span> / LA MÉTHODE</span></div><div className="landing-play-mark"><ArrowRight size={17}/></div></div>
        <div className="landing-method-copy"><span className="section-kicker">SIMPLE POUR COMMENCER, PUISSANT POUR AVANCER</span><h2>Commence avec une question.<br/><em>Va plus loin avec un projet.</em></h2><div className="landing-steps"><div><b>01</b><span><strong>Parle naturellement</strong><small>Pose une question ou décris ce que tu veux faire.</small></span></div><div><b>02</b><span><strong>Garde le contexte</strong><small>Organise ton travail dans un projet dédié.</small></span></div><div><b>03</b><span><strong>Transforme ta réponse</strong><small>Fais-en un contenu, une recherche ou une création.</small></span></div></div><Link href="/login?mode=signup" className="landing-primary">Essayer gratuitement <ArrowRight size={16}/></Link></div>
      </section>

      <section className="landing-quote" id="offres"><span className="section-kicker">L’ESSENTIEL GRATUITEMENT, PLUS DE POSSIBILITÉS ENSUITE</span><p>Commence gratuitement.<br/><em>Évolue à ton rythme.</em></p><div className="landing-quote-rule"/><span>UNE OFFRE FREEMIUM, DES LIMITES TRANSPARENTES</span></section>

      <footer className="landing-footer"><Link href="/" className="landing-brand"><span className="brand-symbol"><Clapperboard size={20}/></span><span className="brand-copy"><strong>CineMind</strong><small>AI <i>WORKSPACE</i></small></span></Link><span>QUESTIONNE · IMAGINE · CONSTRUIS</span><span>© {new Date().getFullYear()} CINEMIND AI</span></footer>
    </main>
  );
}
