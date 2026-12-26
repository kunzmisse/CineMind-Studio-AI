# CineMind Studio AI

CineMind Studio AI est une plateforme web de création cinématographique. Son identité visuelle associe une direction artistique sombre, des accents or et une interface éditoriale pensée pour les projets créatifs.

## Stack technique

- Next.js 15, React 19 et TypeScript
- Vercel pour l'hébergement et les routes serveur
- Supabase Auth, PostgreSQL et Storage
- Workers de calcul séparés pour les tâches longues de génération média

## Routes principales

- `/` : site public de présentation
- `/login` : création de compte et connexion par e-mail/mot de passe
- `/studio` : espace de travail privé
- `/api/health` : état de configuration de l'application
- `/api/projects` : lecture, création et suppression des projets du compte connecté

## Développement local

```bash
npm install
cp .env.example .env.local
npm run dev
```

Ouvre http://localhost:3000.

## Variables d'environnement

Les noms attendus sont documentés dans `.env.example`. Les clés privées, notamment `SUPABASE_SERVICE_ROLE_KEY` et `CINEMIND_WORKER_SECRET`, doivent rester côté serveur et ne jamais être préfixées par `NEXT_PUBLIC_` ni commitées.

## Schéma de données

La migration initiale se trouve dans `supabase/migrations/202612260001_initial_schema.sql`. Elle définit les profils, projets, générations, médias, soldes et mouvements de crédits, avec RLS et un bucket privé de stockage.

**Important :** cette migration est préparée dans le dépôt, mais elle n'a pas encore été appliquée à la base de production. Il faut d'abord confirmer l'accès au bon projet Supabase.

## État actuel

- Site public cinématographique responsive.
- Authentification Supabase côté serveur et navigateur, avec sessions par cookies et callback e-mail.
- Espace studio séparé et protégé par session.
- API de projets connectée au schéma Supabase et protégée par l'identité de l'utilisateur.
- Migration SQL avec politiques RLS et stockage privé.
- Endpoint de santé et vérification automatisée TypeScript/build.

## Avant l'ouverture publique

- Confirmer l'accès au projet Supabase prévu et appliquer la migration.
- Renseigner les variables publiques et serveur dans Vercel.
- Tester inscription, confirmation e-mail, connexion, création, lecture et suppression de projets sur la vraie base.
- Connecter le worker de génération média et valider les tâches asynchrones, les coûts et les quotas.
- Ajouter les contrôles de crédits et les tests de bout en bout.
- Faire une vérification finale de sécurité et de performance.

La génération vidéo réelle n'est pas activée tant que le worker n'est pas connecté et testé. L'interface ne doit pas présenter un rendu simulé comme une vraie génération.
