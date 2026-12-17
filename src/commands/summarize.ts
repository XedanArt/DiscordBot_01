import { Message } from "discord.js";
import { askAI } from "../utils/ai";
import { SUMMARIZE_SYSTEM_PROMPT } from "../config/prompts";
import { splitMessage } from "../utils/aiChat";

const lastSummarize = new Map<string, number>();
const COOLDOWN_MS = 30_000; // résumer un canal coûte cher : cooldown large

export default {
  name: "summarize",
  description: "Résume la conversation récente du canal (!summarize [nombre de messages ≤ 100])",

  async execute(message: Message, args: string[]) {
    let n = parseInt(args[0], 10);
    if (isNaN(n) || n <= 0) n = 50;
    n = Math.min(n, 100);

    const now = Date.now();
    const last = lastSummarize.get(message.author.id) || 0;
    if (now - last < COOLDOWN_MS) {
      const wait = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
      return message.reply(`⏳ Patiente encore **${wait}s** avant de relancer un résumé.`);
    }
    lastSummarize.set(message.author.id, now);

    const typing = message.channel as any;
    try { await typing.sendTyping?.(); } catch { /* ignoré */ }

    // Récupération des derniers messages du canal (hors bot)
    let messages: any[] = [];
    try {
      const fetched = await message.channel.messages.fetch({ limit: Math.min(n + 10, 100) });
      messages = fetched
        .filter(m => !m.author.bot && m.content.trim().length > 0)
        .first(n)
        .map(m => ({ author: m.author, content: m.content }))
        .reverse();
    } catch (err) {
      console.error("[summarize] Fetch impossible :", err);
      return message.reply("❌ Impossible de lire l'historique de ce canal (permissions ?).");
    }

    if (messages.length === 0) {
      return message.reply("❌ Rien à résumer : le canal est vide (hors messages du bot).");
    }

    const transcript = messages.map(m => `${m.author?.username ?? "?"}: ${m.content}`).join("\n");

    try {
      const result = await askAI({
        messages: [
          { role: "system", content: SUMMARIZE_SYSTEM_PROMPT },
          { role: "user", content: `Voici ${messages.length} messages :\n\n${transcript.slice(0, 12000)}` }
        ],
        temperature: 0.4,
        maxTokens: 1024
      });

      const chunks = splitMessage("📝 **Résumé de la conversation :**\n" + result.content.trim());
      await message.reply(chunks[0]);
      for (let i = 1; i < chunks.length; i++) {
        await message.reply(chunks[i]);
      }
    } catch (err) {
      console.error("[summarize] Erreur IA :", err);
      return message.reply("⚠️ Le résumé a échoué (fournisseur IA injoignable). Réessaie plus tard.");
    }
  }
};