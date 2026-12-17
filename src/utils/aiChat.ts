/**
 * Logique de discussion IA partagée entre :
 *  - !ask
 *  - la réponse automatique quand le bot est mentionné
 *  - les commandes IA spécialisées (!code, etc.)
 *
 * Fournit : cooldown par utilisateur, indicateur d'écriture,
 * réponse en streaming (édition progressive), découpage > 2000 caractères.
 */

import { Message } from "discord.js";
import { askAIStream, ChatMessage } from "./ai";
import { getHistory, addToHistory } from "./memory";
import { findRelevantData } from "./data";
import { SYSTEM_PROMPT } from "../config/systemPrompt";

const DEFAULT_COOLDOWN_MS = 5000;
const lastAsk = new Map<string, number>();

// Nettoyage périodique pour ne pas laisser le Map grossir indéfiniment
setInterval(() => {
  const now = Date.now();
  for (const [userId, ts] of lastAsk) {
    if (now - ts > 10 * 60 * 1000) lastAsk.delete(userId);
  }
}, 30 * 60 * 1000).unref();

/**
 * Découpe un texte en morceaux <= 2000 caractères,
 * de préférence aux sauts de ligne (jamais au milieu d'un mot).
 */
export function splitMessage(text: string, limit = 2000): string[] {
  if (text.length <= limit) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    if (remaining.length <= limit) {
      chunks.push(remaining);
      break;
    }

    let cut = remaining.lastIndexOf("\n", limit);
    if (cut <= 0) cut = remaining.lastIndexOf(" ", limit);
    if (cut <= 0) cut = limit;

    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).trimStart();
  }

  return chunks;
}

export interface ChatOptions {
  systemPrompt?: string;
  historyKey?: string;
  cooldownMs?: number;
  maxTokens?: number;
}

/**
 * Pose une question au bot et gère toute la réponse côté Discord :
 * cooldown, streaming, découpage, historique, erreurs.
 */
export async function chat(
  message: Message,
  question: string,
  options: ChatOptions = {}
): Promise<void> {
  // --- Cooldown anti-spam (par utilisateur) ---
  const cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  const now = Date.now();
  const last = lastAsk.get(message.author.id) || 0;
  if (cooldownMs > 0 && now - last < cooldownMs) {
    const wait = Math.ceil((cooldownMs - (now - last)) / 1000);
    await message.reply(`⏳ Réflecte un instant, encore **${wait}s** d'attente.`);
    return;
  }
  lastAsk.set(message.author.id, now);

  // --- Indicateur "en train d'écrire" ---
  try {
    await (message.channel as any).sendTyping?.();
  } catch {
    // canal sans support de typing : on ignore
  }

  // --- Construction de la conversation ---
  const systemPrompt = options.systemPrompt ?? SYSTEM_PROMPT;
  const historyKey = options.historyKey ?? message.channel.id;
  const relevantData = options.systemPrompt ? [] : findRelevantData(question);

  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...getHistory(historyKey),
    ...relevantData.map(d => ({
      role: "system" as const,
      content: "Information interne :\n" + d
    })),
    { role: "user", content: question }
  ];

  // --- Streaming : on édite le premier message de façon throttlée ---
  let acc = "";
  let replyMsg: Message | null = null;
  let editing = false;
  let frozen = false; // contenu long : on fige l'aperçu et on enverra le reste à la fin

  const EDIT_EVERY_MS = 1500;
  const timer = setInterval(() => {
    void editPreview();
  }, EDIT_EVERY_MS);

  async function editPreview() {
    if (!acc || frozen || editing) return;
    if (acc.length > 1900) {
      frozen = true;
      return;
    }
    editing = true;
    try {
      const text = acc.slice(0, 2000);
      if (!replyMsg) {
        replyMsg = await message.reply(text);
      } else {
        await replyMsg.edit(text);
      }
    } catch {
      // rate limit d'édition : on retentera au prochain tick
    } finally {
      editing = false;
    }
  }

  try {
    const result = await askAIStream(
      {
        messages,
        temperature: 0.7,
        maxTokens: options.maxTokens ?? 2048
      },
      current => {
        acc = current;
      }
    );

    clearInterval(timer);
    await editPreview(); // dernière édition (ou création si jamais rien n'a été envoyé)

    // --- Livraison finale : garantit que TOUT le texte est envoyé ---
    const chunks = splitMessage(result.content);
    const finalMsg = replyMsg as Message | null; // TS ne suit pas les assignations dans les callbacks
    if (finalMsg) {
      await finalMsg.edit(chunks[0]).catch(() => {});
      for (let i = 1; i < chunks.length; i++) {
        await message.reply(chunks[i]);
      }
    } else {
      for (const chunk of chunks) {
        await message.reply(chunk);
      }
    }

    addToHistory(historyKey, "user", question);
    addToHistory(historyKey, "assistant", result.content);
  } catch (err) {
    clearInterval(timer);
    console.error("Erreur IA :", err);
    await message
      .reply("⚠️ Impossible de joindre un fournisseur IA pour le moment. Réessaie dans quelques instants.")
      .catch(() => {});
  }
}