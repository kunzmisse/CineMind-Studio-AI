# CineMind Studio AI

CineMind Studio AI est une application web de création cinématographique, conçue autour d'une identité visuelle premium et d'un espace de travail unifié.

## Stack
- Next.js 15, React 19 et TypeScript
- Vercel pour l'hébergement web et les routes serveur
- Supabase prévu pour l'authentification, PostgreSQL et le stockage
- Workers GPU dédiés prévus pour les traitements de génération vidéo/audio/image

## Démarrer en local
```bash
npm install
npm run dev
``
Ouvre http://localhost:3000.

## Configuration
Copie `.env.example` vers `.env.local` pour préparer la configuration. Les clés privées (notamment la clé service role Supabase et les secrets du moteur) doivent rester exclusivement dans les variables d'environnement serveur et ne doivent jamais être commités.

## État fonctionnel vérifié
- Interface responsive avec navigation entre les espaces.
- Création de fiches de projets avec titre, idée, genre et durée.
- Recherche et filtres dans les projets.
- Sauvegarde locale des brouillons dans le navigateur.

## Intégrations restantes avant une mise en production
- Authentification et base de données Supabase, avec règles RLS et stockage.
- Synchronisation des projets entre appareils et gestion des comptes.
- Orchestrateur CineMind et workers GPU pour la génération réelle.
- Gestion serveur des crédits, quotas, tâches asynchrones et suivi des rendus.
- Tests de bout en bout, vérification de sécurité et déploiement Vercel.

Les brouillons actuels sont stockés localement dans le navigateur : ils ne sont pas encore synchronisés avec Supabase. L'interface ne prétend pas générer des vidéos tant que le moteur n'est pas branché.
