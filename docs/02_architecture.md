# 02 — Architecture

```
src/
├── index.ts          Point d'entrée : client Discord, intents, écoute des messages
├── xp.json           Persistance XP (généré automatiquement)
├── commands/         Une commande = un fichier, export { name, execute }
├── config/           Prompts système (IA générale, code, traduction, résumé)
├── utils/            Logique partagée (IA, modération, XP, rôles, mémoire)
└── data/             Fiches de connaissance (.md/.txt) chargées par mots-clés
```

## Flux d'un message

1. `index.ts` filtre : commandes (`!`), spam, mentions du bot.
2. Commande → `commands/<nom>.ts` → `execute(message, args, xpData)`.
3. Besoin d'IA ? → `utils/aiChat.ts` (streaming + cooldown) ou `utils/ai.ts`
   (`askAI` avec fallback entre providers).
4. XP : +10 par message, écriture différée (flush toutes les 30 s).

## Conventions

- Préfixe des commandes : `!`
- Signature de commande : `execute(message, args, xpData)` (3e argument = données XP)
- Le loader charge récursivement tous les fichiers de `src/commands/`,
  indexés par `command.name`.
- Les données persistantes sont en JSON dans `src/` (ignorées par git).