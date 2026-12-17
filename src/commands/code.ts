import { Message } from "discord.js";
import { chat } from "../utils/aiChat";
import { CODE_SYSTEM_PROMPT } from "../config/prompts";

export default {
  name: "code",
  description: "Assistant programmation (!code <question>)",

  execute(message: Message, args: string[]) {
    if (args.length === 0) {
      return message.reply("❌ Usage : `!code <ta question technique>`\nExemple : `!code comment faire un debounce en TypeScript ?`");
    }

    return chat(message, args.join(" "), {
      systemPrompt: CODE_SYSTEM_PROMPT,
      historyKey: `${message.channel.id}:code`,
      cooldownMs: 8000,
      maxTokens: 2048
    });
  }
};