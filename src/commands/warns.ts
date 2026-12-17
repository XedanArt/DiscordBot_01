import { Message } from "discord.js";
import { loadJSON } from "../utils/store";

interface Warning {
  reason: string;
  date: string;
  moderator: string;
}

export default {
  name: "warns",
  description: "Affiche les avertissements (!warns [@membre])",

  execute(message: Message, args: string[]) {
    const target = message.mentions.members?.first() ?? message.member;

    if (!target) {
      return message.reply("❌ Impossible de trouver ce membre.");
    }

    // Consulter les avertissements d'un autre nécessite la permission de modération
    if (target.id !== message.author.id && !message.member?.permissions.has("ModerateMembers")) {
      return message.reply("❌ Tu n'as pas la permission de consulter ceux des autres.");
    }

    const warnings = loadJSON<Record<string, Warning[]>>("warnings");
    const list = warnings[target.id] ?? [];

    if (list.length === 0) {
      return message.reply(`✅ **${target.user?.tag ?? target.id}** n'a aucun avertissement.`);
    }

    const lines = list.map((w, i) => {
      const date = new Date(w.date).toLocaleString("fr-FR");
      return `**${i + 1}.** ${w.reason}\n└ _par ${w.moderator} le ${date}_`;
    });

    return message.reply(
      `📋 Avertissements de **${target.user?.tag ?? target.id}** (${list.length}) :\n` + lines.join("\n")
    );
  }
};