/**
 * Couche d'appel IA avec chaîne de secours (fallback).
 *
 * Ordre de passage :
 *  1. Groq        (llama-3.3-70b-versatile)  — nécessite GROQ_API_KEY
 *  2. OpenRouter  (modèle :free)              — nécessite OPENROUTER_API_KEY
 *  3. Google Gemini (endpoint compatible OpenAI) — nécessite GEMINI_API_KEY
 *
 * Tous ces providers exposent une API compatible OpenAI : un seul client
 * (`openai`) suffit pour les trois.
 */

import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface Provider {
  name: string;
  client: OpenAI;
  model: string;
}

// Constructeur d'URL OpenAI-compatible par provider
function buildProvider(name: string, apiKey: string, baseURL?: string, model?: string): Provider | null {
  if (!apiKey) return null;

  const clients: Record<string, { url: string; defaultModel: string }> = {
    groq: {
      url: "https://api.groq.com/openai/v1",
      // NB : Groq supprime régulièrement ses modèles. Vérifie le catalogue via
      // GET /v1/models et ajuste GROQ_MODEL dans .env si un 404 apparaît.
      defaultModel: "openai/gpt-oss-120b"
    },
    openrouter: {
      url: "https://openrouter.ai/api/v1",
      defaultModel: "meta-llama/llama-3.3-70b-instruct:free"
    },
    gemini: {
      url: "https://generativelanguage.googleapis.com/v1beta/openai",
      defaultModel: "gemini-2.0-flash"
    }
  };

  const cfg = clients[name];
  if (!cfg) throw new Error(`Provider inconnu : ${name}`);

  return {
    name,
    client: new OpenAI({ apiKey, baseURL: baseURL || cfg.url }),
    model: model || process.env[`${name.toUpperCase()}_MODEL`] || cfg.defaultModel
  };
}

// Chaîne de providers, dans l'ordre de préférence.
// Seuls les providers dont la clé API est présente sont activés.
const providers: Provider[] = [
  buildProvider("groq", process.env.GROQ_API_KEY || "")!,
  buildProvider("openrouter", process.env.OPENROUTER_API_KEY || ""),
  buildProvider("gemini", process.env.GEMINI_API_KEY || "")
].filter(Boolean) as Provider[];

if (providers.length === 0) {
  console.warn("⚠️  Aucun provider IA configuré : ajoutez GROQ_API_KEY (ou OPENROUTER_API_KEY / GEMINI_API_KEY) dans .env");
}

export interface AskOptions {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
}

export interface AskResult {
  content: string;
  provider: string;
  model: string;
}

/**
 * Envoie la conversation au premier provider disponible.
 * En cas d'erreur (rate limit, quota, panne), bascule sur le provider suivant.
 */
export async function askAI(options: AskOptions): Promise<AskResult> {
  if (providers.length === 0) {
    throw new Error("Aucun provider IA configuré (voir .env).");
  }

  let lastError: any;

  for (const provider of providers) {
    try {
      const response = await provider.client.chat.completions.create({
        model: provider.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 2048
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Réponse vide du provider " + provider.name);
      }

      return { content, provider: provider.name, model: provider.model };
    } catch (err: any) {
      lastError = err;
      const status = err?.status ?? err?.response?.status;
      console.error(`[${provider.name}] Erreur (${status ?? "?"}) : ${err?.message || err} — tentative du provider suivant…`);
      // On continue vers le provider suivant (429 rate limit, 402 quota, 5xx, réseau…)
    }
  }

  throw lastError;
}

/**
 * Version "streaming" : reçoit chaque fragment de réponse au fur et à mesure
 * via `onDelta(accumulated)`. Même mécanique de fallback entre providers.
 * Si un provider coupe en milieu de réponse, on conserve la partie reçue.
 */
export async function askAIStream(
  options: AskOptions,
  onDelta?: (accumulated: string) => void
): Promise<AskResult> {
  if (providers.length === 0) {
    throw new Error("Aucun provider IA configuré (voir .env).");
  }

  let lastError: any;

  for (const provider of providers) {
    let acc = "";

    try {
      const stream: any = await provider.client.chat.completions.create({
        model: provider.model,
        messages: options.messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens ?? 2048,
        stream: true
      });

      for await (const chunk of stream) {
        const delta = chunk?.choices?.[0]?.delta?.content;
        if (delta) {
          acc += delta;
          onDelta?.(acc);
        }
      }

      if (!acc.trim()) {
        throw new Error("Réponse vide du provider " + provider.name);
      }

      return { content: acc.trim(), provider: provider.name, model: provider.model };
    } catch (err: any) {
      lastError = err;

      // On a déjà reçu une partie de la réponse : on la conserve.
      if (acc.trim()) {
        console.warn(`[${provider.name}] Stream interrompu, ${acc.length} caractères conservés.`);
        return { content: acc.trim(), provider: provider.name, model: provider.model };
      }

      console.error(`[${provider.name}] Erreur stream (${err?.status ?? "?"}) : ${err?.message || err} — tentative du provider suivant…`);
    }
  }

  throw lastError;
}

/** Noms des providers actifs, pour info/diagnostic. */
export function activeProviders(): string[] {
  return providers.map(p => p.name);
}