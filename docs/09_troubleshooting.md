# 09 — Troubleshooting

## « Used disallowed intents » (déconnexion immédiate)
Le code exige les intents **GuildMembers** et **Message Content**, mais ils ne
sont pas activés sur le portail.
→ Portail développeur → Bot → Privileged Gateway Intents → activer
*Server Members Intent* et *Message Content Intent*, puis relancer.

## Erreur IA 404 « model does not exist »
Le catalogue Groq évolue : un modèle peut disparaître (ex. `llama-3.3-70b-versatile`
en déc. 2026). Le fallback vers le provider suivant se déclenche automatiquement.
→ Fixer un modèle valide : `GROQ_MODEL=openai/gpt-oss-120b` dans le `.env`.
Vérifier les modèles disponibles : https://console.groq.com/docs/models

## « Je n'ai pas la permission Gérer les rôles »
Le bot doit avoir **Manage Roles** et son rôle doit être **au-dessus** des rôles
à attribuer (règle de hiérarchie Discord).

## Le bot ne répond pas aux commandes
- Vérifier le préfixe `!`.
- Vérifier que le **Message Content Intent** est activé (sinon le contenu des
  messages est vide).
- Regarder la console : les erreurs IA y sont loggées avec le provider concerné.

## Erreurs TypeScript
```bash
npx tsc --noEmit
```
Doit rester à 0 erreur avant tout commit.

## Bon réflexe général
1. `npx tsc --noEmit` (types propres).
2. `npx ts-node src/index.ts` et lire la console.
3. Tester `!ping` puis `!ask` sur le serveur.