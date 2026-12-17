# 08 — Configuration

## Fichier `.env`

Copier `.env.example` vers `.env` et remplir :

| Variable | Requise | Description |
|---|---|---|
| `DISCORD_TOKEN` | oui | Token du bot (portail développeur → Bot) |
| `GROQ_API_KEY` | recommandée | Provider IA principal — https://console.groq.com/keys |
| `OPENROUTER_API_KEY` | non | Fallback 1 — https://openrouter.ai/keys |
| `GEMINI_API_KEY` | non | Fallback 2 — https://aistudio.google.com/apikey |
| `GROQ_MODEL` | non | Forcer un modèle Groq (défaut : `openai/gpt-oss-120b`) |
| `OPENROUTER_MODEL` | non | Forcer un modèle OpenRouter |
| `GEMINI_MODEL` | non | Forcer un modèle Gemini |
| `WELCOME_CHANNEL_ID` | non | Canal des messages de bienvenue |
| `MOD_LOG_CHANNEL_ID` | non | Canal des logs de modération |

## Portail développeur

https://discord.com/developers/applications → application → **Bot** :

- **Privileged Gateway Intents** : activer *Server Members Intent*
  et *Message Content Intent*.
- **OAuth2 → URL Generator** : scopes `bot`, permissions
  *Moderate Members, Kick Members, Ban Members, Manage Roles, Manage Messages*
  selon les besoins → inviter le bot avec cette URL.

## Fichiers de données (auto-générés, ignorés par git)

- `src/xp.json` — XP
- `src/warnings.json` — avertissements
- `src/reactionRoles.json` — messages de rôles par réaction