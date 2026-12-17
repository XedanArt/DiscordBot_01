/**
 * Rôles attribués automatiquement quand un utilisateur
 * ajoute une réaction sur le message configuré (!reactroles).
 *
 * Le mapping message → (emoji → rôle) est persisté dans reactionRoles.json.
 */

import { MessageReaction, APIUser } from "discord.js";
import { loadJSON, saveJSON } from "./store";

export interface RRPair {
  emojiId?: string;   // emoji custom : son identifiant Discord
  emojiName?: string; // emoji unicode : son nom (= le caractère lui-même)
  roleId: string;
}

type RRStore = Record<string, { guildId: string; pairs: RRPair[] }>;

/** Enregistre le mapping d'un message de rôles par réaction. */
export function setReactionRoles(messageId: string, guildId: string, pairs: RRPair[]): void {
  const store = loadJSON<RRStore>("reactionRoles");
  store[messageId] = { guildId, pairs };
  saveJSON("reactionRoles");
}

/** Retire un mapping (si le message est supprimé par exemple). */
export function removeReactionRoles(messageId: string): void {
  const store = loadJSON<RRStore>("reactionRoles");
  if (store[messageId]) {
    delete store[messageId];
    saveJSON("reactionRoles");
  }
}

/**
 * Gère l'ajout/retrait d'une réaction : accorde ou retire le rôle
 * correspondant si le message est un message de rôles enregistré.
 */
export async function handleReactionRole(
  reaction: MessageReaction | any,
  user: APIUser,
  adding: boolean
): Promise<void> {
  try {
    if ((user as any).bot) return;
    if (reaction.partial) await reaction.fetch();

    const msg = reaction.message.partial ? await reaction.message.fetch() : reaction.message;

    const store = loadJSON<RRStore>("reactionRoles");
    const entry = store[msg.id];
    if (!entry) return;

    const guild = msg.guild;
    if (!guild) return;
    if (!guild.members.me) return;

    const member = await guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    const reactedId = reaction.emoji.id ?? null;
    const pair = entry.pairs.find(p =>
      p.emojiId ? reactedId === p.emojiId : reaction.emoji.name === p.emojiName
    );
    if (!pair) return;

    const role = guild.roles.cache.get(pair.roleId);
    if (!role) return;

    // Le bot ne peut pas attribuer un rôle au-dessus du sien
    if (role.position >= guild.members.me!.roles.highest.position) return;

    if (adding) {
      await member.roles.add(role, "Rôle attribué par réaction").catch(() => {});
    } else {
      await member.roles.remove(role, "Rôle retiré par réaction").catch(() => {});
    }
  } catch (err) {
    console.error("[reactionRoles] Erreur :", err);
  }
}