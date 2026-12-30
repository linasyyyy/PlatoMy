import fs from "fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import {
  AttachmentBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
} from "discord.js";
import { V2, NO_PING, getMalaysiaTime, sep, txt } from "./utils.js";

const CONFIG_PATH = "./leaderboard-config.json";

export function loadLeaderboardConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")) || {};
  } catch {
    return {};
  }
}

export function saveLeaderboardConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
  } catch {}
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let str = text;
  while (str.length > 0 && ctx.measureText(str + "...").width > maxWidth) {
    str = str.slice(0, -1);
  }
  return str + "...";
}

export async function generateSponsorLeaderboardImage(client, wallets) {
  const candidates = [...wallets.entries()]
    .filter(([, w]) => (w?.sponsorTotal || 0) > 0)
    .sort((a, b) => (b[1].sponsorTotal || 0) - (a[1].sponsorTotal || 0));

  const top = [];
  for (const [userId, w] of candidates) {
    if (top.length >= 10) break;
    const user = await client.users.fetch(userId).catch(() => null);
    if (!user) continue;
    top.push({
      id: userId,
      name: user.displayName || user.username,
      avatar: user.displayAvatarURL({ extension: "png", size: 128 }),
      amount: w.sponsorTotal || 0,
    });
  }

  const width = 900;
  const height = 1040;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  // Latar belakang Dark Plum
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#1A0D16");
  bgGrad.addColorStop(0.5, "#261221");
  bgGrad.addColorStop(1, "#140A11");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Glow pink lembut di bahagian atas
  const glow = ctx.createRadialGradient(width / 2, 70, 20, width / 2, 70, 420);
  glow.addColorStop(0, "rgba(249, 150, 177, 0.25)");
  glow.addColorStop(1, "rgba(249, 150, 177, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 300);

  // Tajuk
  ctx.textAlign = "center";
  ctx.fillStyle = "#F996B1";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText("PLATOMY HALL OF SPONSORS", width / 2, 78);

  ctx.fillStyle = "#E8C5D0";
  ctx.font = "600 20px sans-serif";
  ctx.fillText("ALL-TIME TOP SPONSORS  •  PLATO COINS", width / 2, 114);

  // Garisan pemisah
  const lineGrad = ctx.createLinearGradient(120, 0, width - 120, 0);
  lineGrad.addColorStop(0, "rgba(249, 150, 177, 0)");
  lineGrad.addColorStop(0.5, "rgba(249, 150, 177, 0.8)");
  lineGrad.addColorStop(1, "rgba(249, 150, 177, 0)");
  ctx.fillStyle = lineGrad;
  ctx.fillRect(120, 136, width - 240, 2);

  // 10 Baris Kedudukan
  const startY = 165;
  const rowH = 74;
  const gap = 10;
  const padX = 48;
  const rowW = width - padX * 2;

  for (let i = 0; i < 10; i++) {
    const y = startY + i * (rowH + gap);
    const entry = top[i];

    // Kad baris
    drawRoundedRect(ctx, padX, y, rowW, rowH, 16);
    if (i === 0 && entry) {
      ctx.fillStyle = "rgba(255, 215, 0, 0.14)";
      ctx.strokeStyle = "rgba(255, 215, 0, 0.55)";
    } else if (i === 1 && entry) {
      ctx.fillStyle = "rgba(220, 226, 235, 0.12)";
      ctx.strokeStyle = "rgba(220, 226, 235, 0.45)";
    } else if (i === 2 && entry) {
      ctx.fillStyle = "rgba(205, 127, 50, 0.14)";
      ctx.strokeStyle = "rgba(205, 127, 50, 0.5)";
    } else {
      ctx.fillStyle = entry ? "rgba(255, 255, 255, 0.06)" : "rgba(255, 255, 255, 0.025)";
      ctx.strokeStyle = entry ? "rgba(249, 150, 177, 0.25)" : "rgba(255, 255, 255, 0.06)";
    }
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    // Nombor kedudukan
    ctx.textAlign = "center";
    ctx.font = "bold 24px sans-serif";
    ctx.fillStyle =
      i === 0 ? "#FFD700" : i === 1 ? "#E0E6ED" : i === 2 ? "#E09F5A" : entry ? "#F996B1" : "#6B4E5C";
    ctx.fillText(`#${i + 1}`, padX + 42, y + 46);

    if (!entry) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#6B4E5C";
      ctx.font = "italic 20px sans-serif";
      ctx.fillText("Empty Slot", padX + 100, y + 45);
      continue;
    }

    // Avatar bulat
    const avSize = 48;
    const avX = padX + 86;
    const avY = y + (rowH - avSize) / 2;
    try {
      const img = await loadImage(entry.avatar);
      ctx.save();
      ctx.beginPath();
      ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(img, avX, avY, avSize, avSize);
      ctx.restore();
    } catch {}

    // Nama pemain
    ctx.textAlign = "left";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 24px sans-serif";
    const safeName = truncateText(ctx, entry.name, 420);
    ctx.fillText(safeName, avX + avSize + 20, y + 45);

    // Jumlah Sponsor
    ctx.textAlign = "right";
    ctx.fillStyle = "#F996B1";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText(`${entry.amount.toLocaleString()} Coins`, padX + rowW - 28, y + 45);
  }

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#9E7B8B";
  ctx.font = "500 16px sans-serif";
  ctx.fillText(`Auto-updates daily at 12:00 AM MYT  •  Last updated ${getMalaysiaTime()} MYT`, width / 2, height - 20);

  return canvas.toBuffer("image/png");
}

function getNextMidnightMYTUnix() {
  const mytOffset = 8 * 3600 * 1000;
  const nowMyt = new Date(Date.now() + mytOffset);
  const nextMidnightUtcMs =
    Date.UTC(nowMyt.getUTCFullYear(), nowMyt.getUTCMonth(), nowMyt.getUTCDate() + 1, 0, 0, 0) - mytOffset;
  return Math.floor(nextMidnightUtcMs / 1000);
}

function buildSponsorLeaderboardBox() {
  const midnightUnix = getNextMidnightMYTUnix();
  return new ContainerBuilder()
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL("attachment://sponsor-leaderboard.png")
      )
    )
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(
      txt(
        `-# <a:PinkArrow:1549417772726095973>  Auto-refresh setiap hari jam <t:${midnightUnix}:t>`
      )
    );
}

export async function setupSponsorLeaderboard(interaction, wallets) {
  const buf = await generateSponsorLeaderboardImage(interaction.client, wallets);
  const file = new AttachmentBuilder(buf, { name: "sponsor-leaderboard.png" });
  const msg = await interaction.channel.send({
    components: [buildSponsorLeaderboardBox()],
    files: [file],
    flags: V2,
    allowedMentions: NO_PING,
  });

  const cfg = loadLeaderboardConfig();
  cfg.sponsor_all = { channelId: interaction.channel.id, messageId: msg.id };
  saveLeaderboardConfig(cfg);
  return msg;
}

export async function updateSponsorLeaderboard(client, wallets) {
  const cfg = loadLeaderboardConfig();
  const entry = cfg.sponsor_all;
  if (!entry?.channelId || !entry?.messageId) return;

  try {
    const ch = await client.channels.fetch(entry.channelId).catch(() => null);
    const msg = await ch?.messages.fetch(entry.messageId).catch(() => null);
    if (!msg) return;

    const buf = await generateSponsorLeaderboardImage(client, wallets);
    const file = new AttachmentBuilder(buf, { name: "sponsor-leaderboard.png" });
    await msg.edit({
      components: [buildSponsorLeaderboardBox()],
      files: [file],
      flags: V2,
      allowedMentions: NO_PING,
    });
  } catch (err) {
    console.error("Ralat auto-update leaderboard [sponsor_all]:", err);
  }
}
