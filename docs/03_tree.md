# 03 — Tree

```
XedanBot/
├── .env                  Clés (jamais commité)
├── .env.example          Modèle de configuration
├── docs/                 Cette documentation
├── src/
│   ├── index.ts           Client, intents, anti-spam, bienvenue, rôles par réaction
│   ├── xp.json            XP des utilisateurs (auto-généré)
│   ├── commands/
│   │   ├── ask.ts         Question IA générale
│   │   ├── ball8.ts        8ball
│   │   ├── ban.ts          Bannissement
│   │   ├── code.ts         Aide code (prompt spécialisé)
│   │   ├── coinflip.ts     Pile ou face
│   │   ├── kick.ts         Expulsion
│   │   ├── leaderboard.ts  Classement XP
│   │   ├── level.ts        Niveau de l'auteur
│   │   ├── mute.ts         Timeout
│   │   ├── ping.ts         Latence
│   │   ├── rank.ts         Rang/XP
│   │   ├── reactroles.ts   Message de rôles par réaction
│   │   ├── summarize.ts    Résumé de canal
│   │   ├── translate.ts    Traduction
│   │   ├── userinfo.ts     Infos membre
│   │   ├── warn.ts         Avertissement
│   │   └── warns.ts        Historique des avertissements
│   ├── config/
│   │   ├── prompts.ts      Prompts IA (code, traduction, résumé)
│   │   └── systemPrompt.ts Prompt système général
│   ├── utils/
│   │   ├── ai.ts           askAI + askAIStream, fallback multi-providers
│   │   ├── aiChat.ts       chat() : streaming throttlé, cooldown, mémoire
│   │   ├── data.ts          Recherche de fiches par mots-clés (src/data/)
│   │   ├── memory.ts        Mémoire par canal (20 msgs, TTL 30 min)
│   │   ├── mod.ts           checkModeration, log de modération
│   │   ├── reactionRoles.ts Attribition des rôles par réaction
│   │   └── store.ts         loadJSON/saveJSON (warnings, reactionRoles)
│   └── data/               Fiches .md/.txt (base de connaissance) — vide par défaut
```