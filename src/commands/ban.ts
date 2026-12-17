import { Message } from "discord.js";
import { checkModeration, modLog, modEmbed } from "../utils/mod";

export default {
  name: "ban",
  description: "Bannit un membre (!ban @membre [raison])",

  async execute(message: Message, args: string[]) {
    const target = message.mentions.members?.first();
    if (!target) {
      return message.reply("❌ Usage : `!ban @membre [raison]`");
    }

    const err = checkModeration(message, "BanMembers", target);
    if (err) return message.reply(err);

    const reason = args.slice(1).join(" ") || "Aucune raison précisée";

    try {
      await target.ban({ reason, deleteMessageSeconds: 0 });
    } catch (e: any) {
      return message.reply(`❌ Échec du ban : ${e?.message ?? e}`);
    }

    await message.reply(`🔨 **${target.user.tag}** a été banni(e) du serveur.`);

    await modLog(
      message,
      modEmbed("🔨 Ban", `${target.user.tag} (${target.id})`, message.author.tag, reason, 0xc0392b)
    );
  }
};