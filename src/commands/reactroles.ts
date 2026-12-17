import { Message, Role } from "discord.js";
import { EmbedBuilder } from "discord.js";
import { setReactionRoles, RRPair } from "../utils/reactionRoles";

/**
 * Un token est un emoji s'il s'agit d'un emoji custom Discord (<a?:nom:id>)
 * ou s'il ne contient AUCUN caractère alphanumérique ASCII (emoji unicode).
 */
function isEmojiToken(token: string): boolean {
  if (token.length === 0) return false;
  if (/<a?:\w+:\d+>/.test(token)) return true;
  return !/[A-Za-z0-9]/.test(token);
}

/** Extrait l'ID d'un emoji custom Discord, ou null si emoji unicode. */
function extractEmojiId(token: string): string | null {
  const m = token.match(/^<a?:\w+:(\d+)>$/);
  return m ? m[1] : null;
}

const ID_REGEX = /^\d{17,20}$/;

export default {
  name: "reactroles",
  description: "Configure des rôles par réaction (!reactroles <emoji> <rôle> [...])",

  async execute(message: Message, args: string[]) {
    if (!message.inGuild() || !message.guild || !message.member) {
      return message.reply("❌ Cette commande s'utilise uniquement dans un serveur.");
    }
    if (!message.member.permissions.has("ManageRoles")) {
      return message.reply("❌ Permission requise : **Gérer les rôles**.");
    }

    const me = message.guild.members.me;
    if (!me || !me.permissions.has("ManageRoles")) {
      return message.reply("❌ Je n'ai pas la permission **Gérer les rôles** (remonte mon rôle).");
    }

    if (args.length < 2 || !isEmojiToken(args[0])) {
      return message.reply(
        "❌ Usage : `!reactroles <emoji> <rôle> <emoji> <rôle> ...`\n" +
        "Exemple : `!reactroles 🎮 Joueur <:notif:1234567890123456789`"
      );
    }

    // --- Parsing : paires (emoji, nom ou ID du rôle) ---
    const pairs: { emoji: string; roleRef: string }[] = [];
    let i = 0;

    while (i < args.length) {
      if (!isEmojiToken(args[i])) {
        return message.reply("❌ Erreur de parsing : chaque paire doit être `<emoji> <rôle>`. Vérifie l'ordre des arguments.");
      }
      const emoji = args[i];
      i++;

      let roleRef = "";
      while (i < args.length && !isEmojiToken(args[i])) {
        roleRef += (roleRef ? " " : "") + args[i];
        i++;
      }
      if (!roleRef) {
        return message.reply(`❌ Aucun rôle indiqué après l'emoji ${emoji}.`);
      }
      pairs.push({ emoji, roleRef });
    }

    // --- Résolution des rôles (par ID numérique ou par nom) ---
    const resolvedPairs: RRPair[] = [];
    const unresolved: string[] = [];

    for (const { emoji, roleRef } of pairs) {
      let role: Role | undefined;

      if (ID_REGEX.test(roleRef)) {
        role = message.guild.roles.cache.get(roleRef);
      } else {
        const lower = roleRef.toLowerCase();
        role = message.guild.roles.cache.find(r => r.name.toLowerCase() === lower);
      }

      if (!role) {
        unresolved.push(`« ${roleRef} »`);
        continue;
      }
      if (role.position >= me.roles.highest.position) {
        unresolved.push(`« ${roleRef} » (au-dessus de mon rôle)`);
        continue;
      }

      const emojiId = extractEmojiId(emoji);
      resolvedPairs.push(
        emojiId
          ? { emojiId, roleId: role.id }
          : { emojiName: emoji, roleId: role.id }
      );
    }

    if (resolvedPairs.length === 0) {
      return message.reply(`❌ Aucun rôle trouvé : ${unresolved.join(", ")}.`);
    }

    // --- Publication du message de rôles + réactions ---
    const lines: string[] = [];
    for (const { emoji, roleRef } of pairs) {
      const ok = resolvedPairs.some(r =>
        r.emojiId
          ? r.emojiId === extractEmojiId(emoji)
          : r.emojiName === emoji
      );
      if (ok) lines.push(`${emoji} → **${roleRef}**`);
    }

    const embed = new EmbedBuilder()
      .setTitle("🎭 Réagis pour obtenir tes rôles")
      .setColor(0x5865f2)
      .setDescription(lines.join("\n"))
      .setFooter({ text: "Retire ta réaction pour perdre le rôle." });

    const sent = await message.channel.send({ embeds: [embed] });

    for (const pair of resolvedPairs) {
      // Pour un emoji custom, son ID suffit (EmojiResolvable)
      await sent.react(pair.emojiId ?? pair.emojiName!).catch(() => {});
    }

    // --- Persistance du mapping (message → rôles) ---
    setReactionRoles(sent.id, message.guild.id, resolvedPairs);

    // On supprime le message de configuration de l'utilisateur
    await message.delete().catch(() => {});

    if (unresolved.length > 0) {
      await message.channel
        .send(`⚠️ Rôles non configurés : ${unresolved.join(", ")}`)
        .catch(() => {});
    }
  }
};