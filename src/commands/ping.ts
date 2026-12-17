import { Message } from "discord.js";

export default {
  name: "ping",
  description: "Répond Pong ! + latence API",

  async execute(message: Message) {
    const sent = await message.reply("🏓 Pong ! Calcul de la latence…");
    const latency = sent.createdTimestamp - message.createdTimestamp;
    const wsLatency = Math.round(message.client.ws.ping);

    await sent.edit(
      `🏓 **Pong !**\n• Latence API : **${latency} ms**\n• Latence gateway : **${wsLatency} ms**`
    );
  }
};