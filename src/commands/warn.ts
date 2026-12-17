import { Message } from "discord.js";
import { checkModeration, modLog, modEmbed } from "../utils/mod";
import { loadJSON, saveJSON } from "../utils/store";

interface Warning {
  reason: string;
  date: string;
  moderator: string;
}

export default {
  name: "warn",
  description: "Avertit un membre (!warn @membre [raison])",

  async execute(message: Message, args: string[]) {
    const target = message.mentions.members?.first();
    if (!target) {
      return message.reply("❌ Usage : `!warn @membre [raison]`");
    }

    const err = checkModeration(message, "ModerateMembers", target);
    if (err) return message.reply(err);

    const reason = args.slice(1).join(" ") || "Aucune raison précisée";
    const warnings = loadJSON<Record<string, Warning[]>>("warnings");
    const list = warnings[target.id] ?? [];
    list.push({ reason, date: new Date().toISOString(), moderator: message.author.tag });
    warnings[target.id] = list;
    saveJSON("warnings");

    await message.reply(
      `⚠️ **${target.user.tag}** a été averti(e). Total des avertissements : **${list.length}**.`
    );

    await modLog(
      message,
      modEmbed(
        "⚠️ Avertissement",
        `${target.user.tag} (${target.id})`,
        message.author.tag,
        reason,
        0xf1c40f
      )
    );
  }
};