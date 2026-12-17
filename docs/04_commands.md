# 04 — Commandes

Préfixe : `!`

## IA

| Commande | Description |
|---|---|
| `!ask <question>` | Question à l'IA (streaming, cooldown anti-spam) |
| `!translate <langue> <texte>` | Traduction par l'IA |
| `!summarize [n]` | Résume les n derniers messages du canal |
| `!code <question>` | Aide code (prompt spécialisé) |

Mention du bot (`@XedanBot ...`) : réponse IA directe sans commande.

## Modération

| Commande | Permission | Description |
|---|---|---|
| `!warn @membre [raison]` | ModerateMembers | Avertissement (persisté dans warnings.json) |
| `!warns [@membre]` | — | Historique des avertissements |
| `!mute @membre [durée] [raison]` | ModerateMembers | Timeout Discord |
| `!kick @membre [raison]` | KickMembers | Expulsion |
| `!ban @membre [raison]` | BanMembers | Bannissement |

Chaque action de modération est loggée dans `MOD_LOG_CHANNEL_ID` si défini.
Le bot refuse de modérer un membre dont le rôle est au-dessus du sien.

## XP et profil

| Commande | Description |
|---|---|
| `!level` | Niveau et XP de l'auteur |
| `!rank` | Rang dans le classement |
| `!leaderboard` | Top des niveaux du serveur |
| `!userinfo @membre` | Infos membre (id, rôles, dates) |
| `!ping` | Latence du bot |

## Divers

| Commande | Description |
|---|---|
| `8ball <question>` | Réponse boules 8 |
| `coinflip` | Pile ou face |
| `!reactroles <rôle> <emoji> ...` | Poste un message de rôles par réaction |