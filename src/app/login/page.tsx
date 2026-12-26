"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clapperboard, Eye, EyeOff, LoaderCircle, Mail, LockKeyhole, ArrowRight, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  useEffect(() => { if (new URLSearchParams(window.location.search).get("mode") === "signup") setMode("signup"); }, []);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (authError) throw authError;
        if (!data.session) {
          setMessage("Compte créé. Vérifie ta boîte mail pour confirmer ton adresse avant de te connecter.");
        } else {
          router.replace("/studio");
          router.refresh();
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.replace("/studio");
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Une erreur est survenue. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-visual">
        <div className="auth-film-grain" />
        <a className="auth-brand" href="/"><span className="brand-symbol"><Clapperboard size={21} /></span><span className="brand-copy"><strong>CineMind</strong><small>STUDIO <i>AI</i></small></span></a>
        <div className="auth-visual-copy">
          <span className="eyebrow"><span /> L’ATELIER DES HISTOIRES</span>
          <h1>Chaque idée mérite<br />son <em>grand écran.</em></h1>
          <p>Imagine des univers. Construis des histoires. Donne vie à tes projets cinématographiques.</p>
          <div className="auth-visual-foot"><Sparkles size={15} /> TON IMAGINATION, SANS FRONTIÈRES</div>
        </div>
        <div className="auth-visual-index">CINEMIND STUDIO AI <span>—</span> 001</div>
      </div>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Clapperboard size={20} /> CINEMIND <i>STUDIO AI</i></div>
          <span className="section-kicker">{mode === "signin" ? "HEUREUX DE TE REVOIR" : "REJOINS LE STUDIO"}</span>
          <h2>{mode === "signin" ? "Bienvenue dans ton studio." : "Crée ton espace créatif."}</h2>
          <p className="auth-subtitle">{mode === "signin" ? "Connecte-toi pour retrouver tes projets et poursuivre tes créations." : "Quelques instants suffisent pour ouvrir ton espace CineMind."}</p>
          <div className="auth-tabs"><button className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Connexion</button><button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>Créer un compte</button></div>
          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="auth-email">Adresse e-mail</label>
            <div className="auth-input"><Mail size={17} /><input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nom@exemple.com" /></div>
            <label htmlFor="auth-password">Mot de passe</label>
            <div className="auth-input"><LockKeyhole size={17} /><input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8 caractères minimum" /><button type="button" aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {message && <p className="auth-message" role="status">{message}</p>}
            <button className="btn-gold auth-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : null}{mode === "signin" ? "Accéder à mon studio" : "Créer mon compte"}{!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-legal">En continuant, tu acceptes les conditions d’utilisation et la politique de confidentialité de CineMind Studio AI.</p>
        </div>
        <div className="auth-bottom"><span>© {new Date().getFullYear()} CINEMIND STUDIO AI</span><span>IMAGINE · DÉVELOPPE · DIRIGE</span></div>
      </section>
    </main>
  );
}
