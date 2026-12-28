import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder } from "discord.js";
import { NL, getMalaysiaTime, sep, txt } from "./utils.js";

export function walletBox(w, targetUser = null, adminTargetId = null) {
  const coins = (w?.coins || 0).toLocaleString();
  const pips = (w?.pips || 0).toLocaleString();
  const sponsor = (w?.sponsorTotal || 0).toLocaleString();

  const title = targetUser
    ? `### 👛 Wallet — ${targetUser.displayName || targetUser.username}`
    : "### 👛 PlatoMy Wallet";

  const lines = [
    `🪙 **Plato Coins:** \`${coins}\``,
    `💠 **Pips:** \`${pips}\``,
    `🌸 **Total Sponsor:** \`${sponsor} Coins\``,
  ];

  const box = new ContainerBuilder()
    .addTextDisplayComponents(txt(title))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(txt(lines.join(NL)));

  if (adminTargetId) {
    const addBtn = new ButtonBuilder()
      .setCustomId(`wallet_admin:add:${adminTargetId}`)
      .setLabel("Add")
      .setEmoji("➕")
      .setStyle(ButtonStyle.Secondary);

    const deductBtn = new ButtonBuilder()
      .setCustomId(`wallet_admin:deduct:${adminTargetId}`)
      .setLabel("Deduct")
      .setEmoji("➖")
      .setStyle(ButtonStyle.Secondary);

    box.addActionRowComponents(new ActionRowBuilder().addComponents(addBtn, deductBtn));
  }

  return box;
}

export function walletLogBox({ actionTitle, target, admin, details, reason, w }) {
  const coins = (w?.coins || 0).toLocaleString();
  const pips = (w?.pips || 0).toLocaleString();
  const sponsor = (w?.sponsorTotal || 0).toLocaleString();

  const body = [
    `👤 **Pemain:** ${target} (\`${target.id}\`)`,
    `🛡️ **Admin:** ${admin}`,
    `📝 **Tindakan:** ${details}`,
    `💬 **Sebab:** ${reason || "Tiada sebab dinyatakan"}`,
    "",
    "**Baki Semasa:**",
    `🪙 Plato Coins: \`${coins}\`  •  💠 Pips: \`${pips}\`  •  🌸 Sponsor: \`${sponsor}\``,
  ].join(NL);

  return new ContainerBuilder()
    .addTextDisplayComponents(txt(`### ${actionTitle}`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(txt(body))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(txt(`-# Wallet Log • Today at ${getMalaysiaTime()}`));
}
