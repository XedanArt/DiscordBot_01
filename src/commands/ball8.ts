import { Message } from "discord.js";

const REPONSES = [
  "Oui, absolument.",
  "Non.",
  "C'est certain.",
  "Très douteux.",
  "Sans aucun doute.",
  "Mes sources disent non.",
  "Peut-être.",
  "Recommence et je te répondrai.",
  "Absolument pas.",
  "Il est fort probable que oui.",
  "Très probablement.",
  "Oui — et même plus.",
  "Je n'en sais rien.",
  "C'est flou, réessaie.",
  "Ose rêver.",
  "Compte dessus.",
  "Hmm, non.",
  "Selon moi, oui.",
  "Très oui.",
  "Non, et je le regrette."
];

export default {
  name: "8ball",
  description: "Pose une question à la boule magique (!8ball ta question)",

  execute(message: Message, args: string[]) {
    if (args.length === 0) {
      return message.reply("🎱 Usage : `!8ball <question>` (question fermée, oui/non !)");
    }
    const reponse = REPONSES[Math.floor(Math.random() * REPONSES.length)];
    return message.reply(`🎱 **${message.author.username}** a demandé : *${args.join(" ")}*\n→ ${reponse}`);
  }
};