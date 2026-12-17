import { SYSTEM_PROMPT } from "../config/systemPrompt";
import { Message } from "discord.js";
import { askAI } from "../utils/ai";
import { getHistory, addToHistory } from "../utils/memory";
import { findRelevantData } from "../utils/data";

// --- Rate limiting : cooldown par utilisateur ---
const COOLDOWN_MS = 5000; // 5s entre deux questions par utilisateur
const lastAsk = new Map<string, number>();

// Nettoyage périodique pour ne pas laisser le Map grossir indéfiniment
setInterval(() => {
  const now = Date.now();
  for (const [userId, ts] of lastAsk) {
    if (now - ts > 10 * 60 * 1000) lastAsk.delete(userId);
  }
}, 30 * 60 * 1000).unref();

/**
 * Découpe une réponse en morceaux <= 2000 caractères en coupant
 * de préférence aux sauts de ligne (et jamais au milieu d'un mot).
 */
function splitMessage(text: string, limit = 2000): string[] {
  if (text.length <= limit) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= limit) {
      chunks.push(remaining);
      break;
    }

    // Cherche un saut de ligne proche de la limite, sinon espace, sinon coupe brute
    let cut = remaining.lastIndexOf("\n", limit);
    if (cut <= 0) cut = remaining.lastIndexOf(" ", limit);
    if (cut <= 0) cut = limit;

    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).trimStart();
  }

  return chunks;
}

export default {
  name: "ask",
  async execute(message: Message, args: string[]) {
    const question = args.join(" ");

    if (!question) {
      return message.reply("❓ Pose-moi une question : `!ask comment fonctionne un moteur ?`");
    }

    // Cooldown anti-spam
    const now = Date.now();
    const last = lastAsk.get(message.author.id) || 0;
    if (now - last < COOLDOWN_MS) {
      const wait = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
      return message.reply(`⏳ Réflecte un instant, encore **${wait}s** d'attente.`);
    }
    lastAsk.set(message.author.id, now);

    // Indicateur "en train d'écrire" pendant l'appel IA
    try {
      await (message.channel as any).sendTyping?.();
    } catch {
      // canal sans support de typing : on ignore
    }

    try {
      const relevantData = findRelevantData(question);
      const channelId = message.channel.id;

      // Construction de la conversation :
      // 1. system prompt
      // 2. historique du SALON (mémoire par canal, plus de mélange entre users)
      // 3. fiches internes pertinentes
      // 4. la question
      const messages = [
        { role: "system" as const, content: SYSTEM_PROMPT },
        ...getHistory(channelId),
        ...relevantData.map(d => ({
          role: "system" as const,
          content: "Information interne :\n" + d
        })),
        { role: "user" as const, content: question }
      ];

      const result = await askAI({
        messages,
        temperature: 0.7,
        maxTokens: 2048
      });

      addToHistory(channelId, "user", question);
      addToHistory(channelId, "assistant", result.content);

      // Réponse en morceaux (découpés proprement aux lignes)
      const chunks = splitMessage(result.content);

      for (const chunk of chunks) {
        await message.reply(chunk);
      }
    } catch (err: any) {
      console.error("Erreur IA :", err);
      message.reply("⚠️ Impossible de joindre un fournisseur IA pour le moment. Réessaie dans quelques instants.");
    }
  }
};