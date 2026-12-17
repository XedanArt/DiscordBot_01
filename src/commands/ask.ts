import { Message } from "discord.js";
import { chat } from "../utils/aiChat";

export default {
  name: "ask",
  description: "Pose une question à XedanBot (IA)",

  async execute(message: Message, args: string[]) {
    const question = args.join(" ");

    if (!question) {
      return message.reply("❓ Pose-moi une question : `!ask comment fonctionne un moteur ?`");
    }

    // Toute la mécanique (cooldown, streaming, découpage) est dans aiChat
    await chat(message, question);
  }
};