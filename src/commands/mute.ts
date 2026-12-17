import { Message } from "discord.js";
import { checkModeration, modLog, modEmbed } from "../utils/mod";

const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000
};

const MAX_TIMEOUT_MS = 28 * 86_400_000; // limite Discord : 28 jours

/** Parse une durée : "30s", "10m", "2h", "1d" ou un nombre brut (minutes). */
function parseDuration(input: string): number | null {
  const m = input.match(/^(\d+)\s*([smhd]?)$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  if (n <= 0) return null;
  return n * (UNIT_MS[m[2].toLowerCase()] ?? UNIT_MS.m);
}

export default {
  name: "mute",
  description: "Silence un membre temporairement (!mute @membre 10m [raison])",

  async execute(message: Message, args: string[]) {
    const target = message.mentions.members?.first();
    if (!target) {
      return message.reply("❌ Usage : `!mute @membre <durée> [raison]`\nExemples : `!mute @x 10m spam`, `!mute @x 2h`");
    }

    const err = checkModeration(message, "ModerateMembers", target);
    if (err) return message.reply(err);

    // La durée est le 2e argument (après la mention)
    const durationArg = args[1];
    const ms = durationArg ? parseDuration(durationArg) : null;

    if (!ms) {
      return message.reply("❌ Durée invalide. Formats acceptés : `30s`, `10m`, `2h`, `1d` (ou un nombre = minutes).");
    }

    const capped = Math.min(ms, MAX_TIMEOUT_MS);
    const reason = args.slice(2).join(" ") || "Aucune raison précisée";

    try {
      await target.timeout(Date.now() + capped, reason);
    } catch (e: any) {
      return message.reply(`❌ Échec du mute : ${e?.message ?? e}`);
    }

    const readable = capped >= 86_400_000
      ? `${Math.round(capped / 86_400_000)} jour(s)`
      : capped >= 3_600_000
        ? `${Math.round(capped / 3_600_000)} heure(s)`
        : capped >= 60_000
          ? `${Math.round(capped / 60_000)} minute(s)`
          : `${Math.round(capped / 1000)} seconde(s)`;

    await message.reply(`🔇 **${target.user.tag}** est mute pendant **${readable}**.`);

    await modLog(
      message,
      modEmbed(
        "🔇 Mute",
        `${target.user.tag} (${target.id})`,
        message.author.tag,
        `${reason} — durée : ${readable}`,
        0xe67e22
      )
    );
  }
};