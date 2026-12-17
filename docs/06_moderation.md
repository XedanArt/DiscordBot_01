# 06 — Modération et anti-spam

## Hiérarchie

`checkModeration()` (`src/utils/mod.ts`) vérifie :
- la permission du demandeur (ModerateMembers / KickMembers / BanMembers) ;
- que la cible est sous la hiérarchie du bot ;
- que la cible n'est pas le bot ni un rôle au-dessus du sien.

## Logs

Chaque action (warn, mute, kick, ban) est envoyée à `MOD_LOG_CHANNEL_ID`
si défini dans le `.env`.

## Anti-spam

`isSpam()` (`src/index.ts`) : plus de **6 messages en 10 s** par utilisateur
→ message ignoré (pas de réponse, pas d'XP).
Les membres avec la permission **Gérer les messages** sont exemptés.

## Rôles par réaction

`!reactroles` poste un embed avec les emoji demandés et enregistre le message
(`src/reactionRoles.json`, auto-généré). Les réactions attribuent/retirent le
rôle correspondants (`src/utils/reactionRoles.ts`). Le bot ne peut pas attribuer
un rôle au-dessus du sien.

## Intents requis côté portail

- **MESSAGE CONTENT INTENT** (activer sur le portail développeur)
- **SERVER MEMBERS INTENT** (activer sur le portail développeur)

Sans eux, le bot est déconnecté à la connexion : `Used disallowed intents`.