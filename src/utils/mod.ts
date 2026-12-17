/**
 * Helpers partagés par les commandes de modération
 * (warn, mute, kick, ban) : vérifications de permissions,
 * hiérarchie des rôles et journal de modération.
 */

import {
  Message,
  PermissionResolvable,
  PermissionsString
} from "discord.js";
import { EmbedBuilder } from "discord.js";

/**
 * Vérifie que l'auteur peut modérer la cible.
 * Retourne un message d'erreur (string) si refus, null si OK.
 */
export function checkModeration(
  message: Message,
  requiredPermission: PermissionResolvable,
  target?: { id: string; roles: { highest: { position: number } } }
): string | null {
  if (!message.inGuild() || !message.guild) {
    return "❌ Cette commande s'utilise uniquement dans un serveur.";
  }

  if (!message.member?.permissions.has(requiredPermission)) {
    return "❌ Tu n'as pas la permission requise pour faire ça.";
  }

  if (target) {
    if (target.id === message.client.user?.id) {
      return "❌ Je ne peux pas me modérer moi-même.";
    }
    if (target.id === message.author.id) {
      return "❌ Tu ne peux pas te modérer toi-même.";
    }

    // La cible doit être sous la hiérarchie du bot
    const meHighest = message.guild.members.me?.roles.highest.position ?? 0;
    if (target.roles.highest.position >= meHighest) {
      return "❌ Je ne peux pas modérer ce membre (son rôle est au-dessus du mien).";
    }
  }

  return null;
}

/** Envoie un log de modération dans le canal configuré (MOD_LOG_CHANNEL_ID). */
export async function modLog(message: Message, embed: EmbedBuilder): Promise<void> {
  const channelId = process.env.MOD_LOG_CHANNEL_ID;
  if (!channelId || !message.client) return;

  try {
    const channel: any = await message.client.channels.fetch(channelId);
    if (channel?.send) {
      await channel.send({ embeds: [embed] });
    }
  } catch {
    // Log non bloquant : on ignore silencieusement en cas de problème
  }
}

/** Embed standard pour les actions de modération. */
export function modEmbed(
  title: string,
  targetUsername: string,
  moderator: string,
  reason: string,
  color: number
): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(title)
    .setColor(color)
    .addFields(
      { name: "Membre", value: targetUsername, inline: true },
      { name: "Modérateur", value: moderator, inline: true },
      { name: "Raison", value: reason || "Aucune raison précisée" }
    )
    .setTimestamp();
}

/** Perm shortcut (les Flags sont des strings dans discord.js v14). */
export const PERMS: Record<string, PermissionsString> = {
  moderate: "ModerateMembers",
  kick: "KickMembers",
  ban: "BanMembers"
};