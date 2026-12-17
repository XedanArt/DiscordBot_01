import { Message } from "discord.js";
import { askAI } from "../utils/ai";
import { translateSystemPrompt } from "../config/prompts";
import { splitMessage } from "../utils/aiChat";

// Cooldown simple par utilisateur (traductions = appels IA fréquents)
const lastTranslate = new Map<string, number>();
const COOLDOWN_MS = 3000;

/** Noms de langues acceptés (clés) → nom français pour le prompt. */
const LANGUES: Record<string, string> = {
  fr: "français", anglais: "anglais", en: "anglais",
  es: "espagnol", espagnol: "espagnol",
  de: "allemand", allemand: "allemand",
  it: "italien", italien: "italien",
  pt: "portugais", portugais: "portugais",
  ru: "russe", russe: "russe",
  ja: "japonais", japonais: "japonais",
  zh: "chinois", chinois: "chinois",
  ar: "arabe", nl: "néerlandais",
  "néerlandais": "néerlandais", "arabe": "arabe"
};

function resolveLangue(input: string): string | null {
  const key = input.toLowerCase();
  return LANGUES[key] ?? null;
}

export default {
  name: "translate",
  description: "Traduit un texte (!translate <langue> <texte>)",

  async execute(message: Message, args: string[]) {
    if (args.length < 2) {
      return message.reply(
        "❌ Usage : `!translate <langue> <texte>`\nExemple : `!translate anglais Bonjour tout le monde`"
      );
    }

    const now = Date.now();
    const last = lastTranslate.get(message.author.id) || 0;
    if (now - last < COOLDOWN_MS) {
      return message.reply("⏳ Doucement, attends quelques secondes.");
    }
    lastTranslate.set(message.author.id, now);

    const langue = resolveLangue(args[0]);
    if (!langue) {
      return message.reply(
        `❌ Langue « ${args[0]} » non reconnue. Langues supportées : anglais, espagnol, allemand, italien, portugais, russe, japonais, chinois, arabe, néerlandais, français.`
      );
    }

    const texte = args.slice(1).join(" ");

    try {
      const result = await askAI({
        messages: [
          { role: "system", content: translateSystemPrompt(langue) },
          { role: "user", content: texte }
        ],
        temperature: 0.3,
        maxTokens: 1024
      });

      const chunks = splitMessage(result.content.trim());
      await message.reply(`🌍 **Traduction en ${langue} :**\n${chunks[0]}`);
      for (let i = 1; i < chunks.length; i++) {
        await message.reply(chunks[i]);
      }
    } catch (err) {
      console.error("[translate] Erreur :", err);
      return message.reply("⚠️ La traduction a échoué (fournisseur IA injoignable). Réessaie plus tard.");
    }
  }
};