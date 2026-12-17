/**
 * Mémoire conversationnelle PAR SALON (et non plus globale).
 *
 * Chaque salon/discussion a son propre historique, avec :
 *  - une taille maximale de messages (anti-débordement de contexte)
 *  - un TTL : l'historique inactif est oublié pour éviter de
 *    renvoyer un vieux contexte hors-sujet à l'IA (et facturer des tokens).
 */

import { ChatMessage } from "./ai";

const MAX_MESSAGES = 20; // ~10 échanges user/assistant
const TTL_MS = 30 * 60 * 1000; // 30 minutes d'inactivité => oubli

interface ChannelMemory {
  history: ChatMessage[];
  lastUsed: number;
}

const memories = new Map<string, ChannelMemory>();

// Nettoyage périodique des mémoires expirées (toutes les 10 min)
setInterval(() => {
  const now = Date.now();
  for (const [key, mem] of memories) {
    if (now - mem.lastUsed > TTL_MS) {
      memories.delete(key);
    }
  }
}, 10 * 60 * 1000).unref();

/** Renvoie l'historique d'un salon (vide si inexistant/expiré). */
export function getHistory(channelId: string): ChatMessage[] {
  const mem = memories.get(channelId);
  if (!mem) return [];

  if (Date.now() - mem.lastUsed > TTL_MS) {
    memories.delete(channelId);
    return [];
  }

  return mem.history;
}

/** Ajoute un message à l'historique d'un salon. */
export function addToHistory(channelId: string, role: "user" | "assistant", content: string) {
  let mem = memories.get(channelId);

  if (!mem) {
    mem = { history: [], lastUsed: Date.now() };
    memories.set(channelId, mem);
  }

  mem.history.push({ role, content });
  mem.lastUsed = Date.now();

  // Limite la taille de l'historique
  if (mem.history.length > MAX_MESSAGES) {
    mem.history.splice(0, mem.history.length - MAX_MESSAGES);
  }
}