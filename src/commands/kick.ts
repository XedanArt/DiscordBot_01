import { Message } from "discord.js";
import { checkModeration, modLog, modEmbed } from "../utils/mod";

export default {
  name: "kick",
  description: "Expulse un membre (!kick @membre [raison])",

  async execute(message: Message, args: string[]) {
    const target = message.mentions.members?.first();
    if (!target) {
      return message.reply("❌ Usage : `!kick @membre [raison]`");
    }

    const err = checkModeration(message, "KickMembers", target);
    if (err) return message.reply(err);

    const reason = args.slice(1).join(" ") || "Aucune raison précisée";

    try {
      await target.kick(reason);
    } catch (e: any) {
      return message.reply(`❌ Échec du kick : ${e?.message ?? e}`);
    }

    await message.reply(`👢 **${target.user.tag}** a été expulsé(e) du serveur.`);

    await modLog(
      message,
      modEmbed("👢 Kick", `${target.user.tag} (${target.id})`, message.author.tag, reason, 0xe74c3c)
    );
  }
};