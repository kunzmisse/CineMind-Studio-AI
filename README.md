# CineMind Studio AI

Le studio cinématographique IA — une expérience web pour transformer une idée en projet de film.

## Stack
- Next.js + React + TypeScript
- Vercel pour l'hébergement web et les routes API
- Supabase pour la base de données, l'authentification et le stockage
- Services CineMind dédiés pour l'orchestration et les tâches de génération

## Démarrer en local
```bash
npm install
npm run dev
```
Ouvre http://localhost:3000.

## Configuration
Copie `.env.example` vers `.env.local` et renseigne les variables publiques Supabase.
Les secrets serveur (notamment la clé service role) doivent uniquement être ajoutés dans les variables d'environnement Vercel et ne doivent jamais être commités.

## État actuel
La première interface du studio est en place : tableau de bord, navigation et fenêtre de préparation d'un film. Les fonctions de génération, l'authentification et la persistance Supabase restent à développer et à tester.
