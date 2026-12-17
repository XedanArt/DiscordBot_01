# 01 — Stack infos

## Dépendances principales

| Package | Rôle |
|---|---|
| discord.js (v14) | Client Discord, intents, commandes |
| groq-sdk | Provider IA principal (rapide, gratuit) |
| openai | Client SDK utilisé aussi pour OpenRouter/Gemini (API compatible) |
| dotenv | Chargement du `.env` |
| typescript + ts-node | Exécution en direct sans build |

## Installation

```bash
npm install
```

Paquets installés historiquement :

```bash
npm init -y
npm install discord.js
npm install -D typescript ts-node @types/node
npm install dotenv
npm install openai
npm install groq-sdk
```

## Lancer le bot

```bash
npx ts-node src/index.ts
```

## Vérifier les types

```bash
npx tsc --noEmit
```

Doit rester à 0 erreur.