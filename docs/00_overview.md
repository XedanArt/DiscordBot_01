# 00 — Overview

XedanBot est un bot Discord polyvalent développé en TypeScript (discord.js v14).

## Objectif

Offrir sur un seul bot : une conversation IA, de la modération, de la gamification
(XP/niveaux) et des rôles automatiques.

## Fonctionnalités actuelles

- Conversation IA (Groq, avec fallback OpenRouter → Gemini)
- Commandes IA spécialisées : traduction, résumé de canal, aide code
- Modération : warn, mute (timeout), kick, ban + logs
- Gamification : XP par message, niveaux, classement
- Rôles par réaction (reaction roles)
- Anti-spam (plus de 6 messages en 10 s par utilisateur)
- Embed de bienvenue à l'arrivée d'un membre
- Commandes diverses : 8ball, coinflip, ping, userinfo

## Fonctionnalités prévues

- Slash commands (architecture à migrer)
- Musique (nécessite ffmpeg)
- Persistance SQLite (remplacer les JSON)
- Vision / analyse d'images (bloqué par le modèle Groq actuel)