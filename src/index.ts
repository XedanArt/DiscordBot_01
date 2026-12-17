import {
  Client,
  GatewayIntentBits,
  Message,
  TextChannel,
  ThreadChannel,
  DMChannel,
  GuildMember
} from "discord.js";
import { EmbedBuilder } from "discord.js";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { loadDataFiles } from "./utils/data";
import { activeProviders } from "./utils/ai";
import { chat } from "./utils/aiChat";
import { handleReactionRole } from "./utils/reactionRoles";

dotenv.config();

// XP system
const xpFile = path.join(__dirname, "xp.json");

let xpData: any = fs.existsSync(xpFile)
  ? JSON.parse(fs.readFileSync(xpFile, "utf8"))
  : {};

// --- Persistance XP différée ---
// On n'écrit plus le fichier JSON à chaque message (I/O disque inutile),
// mais toutes les 30 s et proprement à l'arrêt du bot.
const XP_FLUSH_INTERVAL_MS = 30_000;
let xpDirty = false;

function saveXP() {
  xpDirty = true;
}

function flushXP() {
  if (!xpDirty) return;
  try {
    fs.writeFileSync(xpFile, JSON.stringify(xpData, null, 2));
    xpDirty = false;
  } catch (err) {
    console.error("Échec de sauvegarde XP :", err);
  }
}

setInterval(flushXP, XP_FLUSH_INTERVAL_MS).unref();
process.on("SIGINT", () => { flushXP(); process.exit(0); });
process.on("SIGTERM", () => { flushXP(); process.exit(0); });
process.on("exit", flushXP);

function getLevelFromXP(xp: number) {
  return Math.floor(0.1 * Math.sqrt(xp));
}

// Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

// --- Anti-spam : plus de 6 messages en 10 s par utilisateur ---
const SPAM_MAX = 6;
const SPAM_WINDOW_MS = 10_000;
const spamTracker = new Map<string, number[]>();

/** Retourne true si le message est supprimé (spam détecté). */
function isSpam(message: Message): boolean {
  if (!message.member?.permissions.has("ManageMessages")) {
    // Les modérateurs ne sont pas bridés
    const now = Date.now();
    const list = spamTracker.get(message.author.id) ?? [];
    list.push(now);
    spamTracker.set(message.author.id, list.filter(t => now - t < SPAM_WINDOW_MS));
    if ((spamTracker.get(message.author.id) ?? []).length > SPAM_MAX) {
      message.delete().catch(() => {});
      return true;
    }
  }
  return false;
}

// Command loader
const commands = new Map<string, any>();
const commandsPath = path.join(__dirname, "commands");

function loadCommands(dir: string) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);

    if (fs.statSync(fullPath).isDirectory()) {
      loadCommands(fullPath);
    } else if (file.endsWith(".ts") || file.endsWith(".js")) {
      const command = require(fullPath).default;
      commands.set(command.name, command);
    }
  }
}

loadCommands(commandsPath);

// ✔ Charger les fiches internes
loadDataFiles();

client.once("clientReady", () => {
  console.log(`Bot connecté en tant que ${client.user?.tag}`);
  console.log(`Providers IA actifs : ${activeProviders().join(" → ") || "aucun"}`);
});

// --- Bienvenue : message embed quand un membre rejoint ---
client.on("guildMemberAdd", (member: GuildMember) => {
  const channelId = process.env.WELCOME_CHANNEL_ID;
  try {
    const channel =
      (channelId ? member.guild.channels.cache.get(channelId) : null) ??
      member.guild.systemChannel ??
      member.guild.channels.cache.find(c => c.isTextBased() && c.permissionsFor(member.guild.members.me!)?.has("SendMessages"));

    if (channel && "send" in channel) {
      const embed = new EmbedBuilder()
        .setColor(0x57f287)
        .setTitle("👋 Nouveau membre !")
        .setDescription(`Bienvenue à **${member.user.tag}** !`)
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
      (channel as any).send({ embeds: [embed] }).catch(() => {});
    }
  } catch (err) {
    console.error("Bienvenue : échec d'envoi :", err);
  }
});

// --- Réponse automatique quand le bot est mentionné ---
client.on("messageCreate", async (message: Message) => {
  if (message.author.bot || !message.inGuild()) return;
  if (!client.user || !message.mentions.has(client.user)) return;
  if (message.content.startsWith("!")) return; // les commandes sont gérées plus bas

  // On retire la mention et on demande à l'IA de répondre
  const question = message.content.replace(/<@!?\d+>/g, "").trim();
  if (!question) {
    return message.reply("👋 Oui ? Pose-moi une question (préfixe `!` pour les commandes).".slice(0, 2000));
  }
  await chat(message, question);
});

// --- Rôles par réaction ---
client.on("messageReactionAdd", (reaction, user) => {
  void handleReactionRole(reaction, user as any, true);
});
client.on("messageReactionRemove", (reaction, user) => {
  void handleReactionRole(reaction, user as any, false);
});

client.on("messageCreate", (message: Message) => {
  if (message.author.bot) return;
  if (!message.inGuild()) return;

  // Anti-spam : message supprimé et pas d'XP si l'utilisateur déborde
  if (isSpam(message)) return;

  const userId = message.author.id;

  if (!xpData[userId]) {
    xpData[userId] = { xp: 0, level: 0 };
  }

  xpData[userId].xp += 10;

  const newLevel = getLevelFromXP(xpData[userId].xp);

  if (newLevel > xpData[userId].level) {
    xpData[userId].level = newLevel;

    const channel = message.channel;

    if (
      channel instanceof TextChannel ||
      channel instanceof ThreadChannel ||
      channel instanceof DMChannel
    ) {
      channel.send(
        `🎉 **${message.author.username}** vient de passer niveau **${newLevel}** !`
      );
    }
  }

  saveXP();

  if (!message.content.startsWith("!")) return;

  const args = message.content.slice(1).trim().split(" ");
  const commandName = args.shift()?.toLowerCase();

  if (!commandName) return;

  const command = commands.get(commandName);
  if (command) {
    command.execute(message, args, xpData);
  }
});

client.login(process.env.DISCORD_TOKEN);
