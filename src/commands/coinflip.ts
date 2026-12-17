import { Message } from "discord.js";

export default {
  name: "coinflip",
  description: "Lance une pièce (!coinflip)",

  async execute(message: Message) {
    const resultat = Math.random() < 0.5 ? "🪙 **Pile** !" : "🪙 **Face** !";
    return message.reply(`**${message.author.username}** lance une pièce…\n${resultat}`);
  }
};