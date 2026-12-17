import { Message, EmbedBuilder } from "discord.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export default {
  name: "leaderboard",
  description: "Classement XP du serveur (top 10)",

  execute(message: Message, args: string[], xpData: any) {
    const entries = Object.entries(xpData as Record<string, { xp: number; level: number }>)
      .map(([userId, data]) => ({ userId, xp: data.xp ?? 0, level: data.level ?? 0 }))
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 10);

    if (entries.length === 0) {
      return message.reply("📭 Personne n'a encore d'XP sur ce serveur.");
    }

    const lines = entries.map((e, i) => {
      const medal = MEDALS[i] ?? `**${i + 1}.**`;
      const username = message.client.users.cache.get(e.userId)?.tag ?? `ID ${e.userId}`;
      return `${medal} <@${e.userId}> — niveau **${e.level}** • **${e.xp} XP**`;
    });

    const embed = new EmbedBuilder()
      .setTitle("🏆 Classement XP")
      .setDescription(lines.join("\n"))
      .setColor(0xf1c40f)
      .setTimestamp();

    return message.reply({ embeds: [embed] });
  }
};