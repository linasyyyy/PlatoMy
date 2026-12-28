import fs from "fs";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ModalBuilder,
  SectionBuilder,
  TextInputBuilder,
  TextInputStyle,
  ThumbnailBuilder,
} from "discord.js";
import {
  loadBirthdayDataDB,
  saveBirthdayConfigDB,
  saveUserBirthdayDB,
  saveBirthdaySessionDB,
  getBirthdaySessionDB,
  getOldActiveSessionsDB,
  markSessionArchivedDB,
  saveSecretWishDB,
  getUnpublishedWishesDB,
  markWishesPublishedDB,
} from "./db.js";
import { NL, NO_PING, V2, getMalaysiaDateParts, sep, txt } from "./utils.js";

const BIRTHDAY_DATA_PATH = "./birthdays.json";
export const BIRTHDAY_PARTY_CHANNEL_ID = "1574001176758853683";
export const BIRTHDAY_SPONSOR_CHANNEL_ID = "1579006749170470995";
const BIRTHDAY_ROLE_KEYWORD = "it's my birthday";
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Sumber gambar segar (auto-fetch supaya tidak expired) + Fallback URL
const MEDIA_CHANNEL_ID = "1556946394239991848";
const DIVIDER_MSG_ID = "1562348901443309568";
const BANNER_MSG_ID = "1587019730060054619";
const DEFAULT_DIVIDER_URL =
  "https://cdn.discordapp.com/attachments/1556946394239991848/1562348900705374259/IMG_6986.gif?ex=6b33504c&is=6b31fecc&hm=c5f1d6067845c3a043721262fdb22a4ce0d69c4eb5d7689c7782aa8b413a3a8e&";
const DEFAULT_BANNER_URL =
  "https://cdn.discordapp.com/attachments/1556946394239991848/1587019729720049744/Untitled_design.png?ex=6b336acc&is=6b32194c&hm=a59602cc70b338db4e8a151f11bf780d191071db51814b9eca0fe9d1107b6eec&";

// Custom Emojis
const E_CROWN = "<a:PinkCrown:1549417235393683681>";
const E_BOW = "<:pinkbow:1563423584624582779>";
const E_PARTY = "<a:partymy:1574309471520297050>";
const E_SPARKLE = "<a:a_sparkle7:1563423627263877200>";
const E_CANDLE = "<a:EmojiHappyBirthday_Candle:1563423550482944001>";
const E_FLOWER = "<:flower_1:1563423519101034526>";
const E_GIFT = "<a:pinkgift:1574295305996869702>";

// Penapis asas perkataan kasar & spam untuk Secret Wish
const BLOCKED_WORDS_REGEX =
  /\b(fuck|shit|bitch|asshole|cunt|bastard|slut|whore|kys|babi|pukimak|kimak|lancau|butoh|pantat|bodoh|bangang|celaka|haramjadah|anjing|sundal)\b/i;

function extractImageFromMsg(msg, preferredName = null) {
  if (!msg) return null;
  if (msg.attachments?.size) {
    const list = [...msg.attachments.values()].filter(
      (a) => !a.name?.toLowerCase().includes("img_3117")
    );
    if (preferredName) {
      const match = list.find((a) => a.name?.toLowerCase() === preferredName.toLowerCase());
      if (match?.url) return match.url;
    }
    if (list[0]?.url) return list[0].url;
  }
  const emb = msg.embeds?.[0];
  if (emb?.image?.url && !emb.image.url.includes("IMG_3117")) return emb.image.url;
  if (emb?.thumbnail?.url && !emb.thumbnail.url.includes("IMG_3117")) return emb.thumbnail.url;
  const urlMatch = msg.content?.match(/https?:\/\/\S+/);
  return urlMatch && !urlMatch[0].includes("IMG_3117") ? urlMatch[0] : null;
}

export async function fetchBirthdayMedia(client) {
  try {
    const ch = await client.channels.fetch(MEDIA_CHANNEL_ID).catch(() => null);
    if (!ch?.isTextBased()) {
      return { dividerUrl: DEFAULT_DIVIDER_URL, bannerUrl: DEFAULT_BANNER_URL };
    }
    const [divMsg, banMsg] = await Promise.all([
      ch.messages.fetch(DIVIDER_MSG_ID).catch(() => null),
      ch.messages.fetch(BANNER_MSG_ID).catch(() => null),
    ]);
    return {
      dividerUrl: extractImageFromMsg(divMsg, "IMG_6986.gif") || DEFAULT_DIVIDER_URL,
      bannerUrl: extractImageFromMsg(banMsg) || DEFAULT_BANNER_URL,
    };
  } catch {
    return { dividerUrl: DEFAULT_DIVIDER_URL, bannerUrl: DEFAULT_BANNER_URL };
  }
}

export function getTodayDateKey() {
  const t = getMalaysiaDateParts();
  return `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;
}

export function filterSecretWish(rawText) {
  const cleaned = String(rawText || "").replace(/\s+/g, " ").trim();
  if (cleaned.length < 3) return { ok: false, reason: "Wish terlalu pendek (minimum 3 aksara)." };
  if (/https?:\/\/|discord\.gg\//i.test(cleaned)) {
    return { ok: false, reason: "Link tidak dibenarkan dalam Secret Wish." };
  }
  if (/(.)\1{9,}/.test(cleaned)) {
    return { ok: false, reason: "Wish dikesan sebagai spam." };
  }
  if (BLOCKED_WORDS_REGEX.test(cleaned)) {
    return { ok: false, reason: "Wish mengandungi bahasa yang tidak sesuai." };
  }
  return { ok: true, text: cleaned };
}

function loadBirthdayLocal() {
  if (!fs.existsSync(BIRTHDAY_DATA_PATH)) return { config: null, users: {} };
  try {
    const raw = JSON.parse(fs.readFileSync(BIRTHDAY_DATA_PATH, "utf8"));
    return { config: raw?.config || null, users: raw?.users || {} };
  } catch {
    return { config: null, users: {} };
  }
}

function saveBirthdayLocal(data) {
  try {
    fs.writeFileSync(BIRTHDAY_DATA_PATH, JSON.stringify(data, null, 2));
  } catch {}
}

export async function getBirthdayData() {
  const local = loadBirthdayLocal();
  const db = await loadBirthdayDataDB().catch(() => ({ config: null, users: {} }));
  return {
    config: db.config || local.config || null,
    users: { ...local.users, ...db.users },
  };
}

export async function saveBirthdayConfig(channelId, chatChannelId, messageId) {
  await saveBirthdayConfigDB(channelId, chatChannelId, messageId).catch(() => {});
  const data = await getBirthdayData();
  data.config = { channelId, chatChannelId, messageId };
  saveBirthdayLocal(data);
}

export async function saveUserBirthday(userId, day, month, celebratedYear = null) {
  await saveUserBirthdayDB(userId, day, month, celebratedYear).catch(() => {});
  const data = await getBirthdayData();
  data.users[userId] = { day, month, celebratedYear };
  saveBirthdayLocal(data);
}

export function formatDayMonth(day, month) {
  return `${String(day).padStart(2, "0")} ${MONTH_NAMES[month - 1] || ""}`;
}

function getBirthdayDiffDays(day, month, today) {
  const todayUtc = Date.UTC(today.year, today.month - 1, today.day);
  const thisYearUtc = Date.UTC(today.year, month - 1, day);
  const diffThisYear = Math.round((thisYearUtc - todayUtc) / 86400000);

  let daysUntil = diffThisYear;
  if (daysUntil < 0) {
    const nextYearUtc = Date.UTC(today.year + 1, month - 1, day);
    daysUntil = Math.round((nextYearUtc - todayUtc) / 86400000);
  }

  return { isToday: diffThisYear === 0, daysUntil };
}

function resolvePartyChannelId(config) {
  if (!config?.chatChannelId || config.chatChannelId === config.channelId) {
    return BIRTHDAY_PARTY_CHANNEL_ID;
  }
  return config.chatChannelId;
}

// ================= 1. PAPAN #birthday-corner =================
export function buildBirthdayCornerBox(data, media = {}) {
  const today = getMalaysiaDateParts();
  const partyChannelId = resolvePartyChannelId(data.config);
  const todayList = [];
  const upcomingList = [];

  for (const [userId, b] of Object.entries(data.users || {})) {
    const { isToday, daysUntil } = getBirthdayDiffDays(b.day, b.month, today);
    if (isToday) {
      todayList.push(userId);
    } else if (daysUntil > 0 && daysUntil <= 30) {
      upcomingList.push({ userId, day: b.day, month: b.month, daysUntil });
    }
  }

  upcomingList.sort((a, b) => a.daysUntil - b.daysUntil);

  const todayText =
    todayList.length > 0
      ? todayList.map((id) => `╰─ ${E_PARTY} <@${id}> ✧`).join(NL)
      : `╰─ ${E_PARTY} tiada hari ni — jumpa esok`;

  const upcomingText =
    upcomingList.length > 0
      ? upcomingList
          .slice(0, 8)
          .map((u) => `╰─ ${E_SPARKLE} ${formatDayMonth(u.day, u.month).toLowerCase()} · <@${u.userId}> (${u.daysUntil}d)`)
          .join(NL)
      : `╰─ ${E_SPARKLE} tiada sambutan dalam 30 hari terdekat`;

  const headerBody = [
    `## ˚₊‧꒰ა ${E_CROWN} 𝑃𝐿𝐴𝑇𝑂𝑀𝑌 𝐵𝐼𝑅𝑇𝐻𝐷𝐴𝑌 ${E_CROWN} ໒꒱‧₊˚`,
    `${E_BOW} little notes & sweet wishes in <#${partyChannelId}>.`,
  ].join(NL);

  const listBody = [
    "₊˚ෆ **Today**",
    todayText,
    "",
    "₊˚ෆ **Upcoming**",
    upcomingText,
  ].join(NL);

  const registerBtn = new ButtonBuilder()
    .setCustomId("open_birthday_modal")
    .setLabel("Register / Update Birthday")
    .setEmoji({ id: "1563423550482944001", animated: true })
    .setStyle(ButtonStyle.Secondary);

  const box = new ContainerBuilder();
  const dividerUrl = media.dividerUrl || DEFAULT_DIVIDER_URL;
  const bannerUrl = media.bannerUrl || DEFAULT_BANNER_URL;

  // Susunan gambar bertingkat: Divider Atas -> Banner -> Divider Bawah
  if (dividerUrl) {
    box.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(dividerUrl))
    );
  }
  if (bannerUrl) {
    box.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(bannerUrl))
    );
  }
  if (dividerUrl) {
    box.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(dividerUrl))
    );
  }

  return box
    .addTextDisplayComponents(txt(headerBody))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(txt(listBody))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(
      txt("-# Click the button below to register or update your birthday! Auto-refreshes daily.")
    )
    .addActionRowComponents(new ActionRowBuilder().addComponents(registerBtn));
}

export async function refreshBirthdayBoard(client, data = null) {
  const bData = data || (await getBirthdayData());
  if (!bData.config?.channelId || !bData.config?.messageId) return;
  const channel = await client.channels.fetch(bData.config.channelId).catch(() => null);
  const message = await channel?.messages.fetch(bData.config.messageId).catch(() => null);
  if (!message) return;

  const media = await fetchBirthdayMedia(client);

  await message
    .edit({
      components: [buildBirthdayCornerBox(bData, media)],
      flags: V2,
      allowedMentions: NO_PING,
    })
    .catch((err) => console.error("Gagal refreshBirthdayBoard:", err));
}

// ================= 3 & 5. MODAL SECRET WISH & SPONSOR BIRTHDAY =================
export function buildSecretWishModal(targetId, dateKey) {
  return new ModalBuilder()
    .setCustomId(`bday_secret_wish_modal:${targetId}:${dateKey}`)
    .setTitle("💌 Secret Wish Birthday ✨")
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("sw_message")
          .setLabel("Secret wish anda (nama tidak didedahkan)")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(350)
          .setPlaceholder("Tulis sweet wish anda di sini... akan dihantar jam 9:00 malam!")
      )
    );
}

export function buildBirthdaySponsorModal(targetId, dateKey) {
  return new ModalBuilder()
    .setCustomId(`bday_sponsor_modal:${targetId}:${dateKey}`)
    .setTitle("ꪆৎ Sponsor Birthday")
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("bs_gift")
          .setLabel("Prize / Jumlah (cth: 500 Plato Coins / 1 Pip)")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(120)
          .setPlaceholder("cth: 500 Plato Coins")
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("bs_details")
          .setLabel("Details (cth: Bingo Party / Giveaway)")
          .setStyle(TextInputStyle.Paragraph)
          .setRequired(true)
          .setMaxLength(300)
          .setPlaceholder("cth: Sponsor untuk Bingo Party / Giveaway sambutan birthday")
      )
    );
}

// Container V2 tanpa warna untuk Permintaan Sponsor Birthday
export function buildSponsorRequestBox({ sponsorId, gift, details, statusText, accepted = false, closed = false }) {
  const body = [
    `${E_FLOWER} **Sponsor:** <@${sponsorId}>`,
    `${E_GIFT} **Prize:** ${gift}`,
    `🫧 **Details:** ${details || "Tiada"}`,
    `${E_SPARKLE} **Status:** ${statusText || "Menunggu pengesahan Admin"}`,
  ].join(NL);

  const acceptBtn = new ButtonBuilder()
    .setCustomId(`bday_sponsor_accept:${sponsorId}`)
    .setLabel(accepted ? "Diterima" : "Terima")
    .setEmoji("🤍")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(accepted || closed);

  const closeBtn = new ButtonBuilder()
    .setCustomId(`bday_sponsor_close:${sponsorId}`)
    .setLabel(closed ? "Closed" : "Close")
    .setEmoji("🔒")
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(closed);

  return new ContainerBuilder()
    .addTextDisplayComponents(txt(`### ${E_GIFT} Permintaan Sponsor Birthday ꪆৎ`))
    .addSeparatorComponents(sep())
    .addTextDisplayComponents(txt(body))
    .addActionRowComponents(new ActionRowBuilder().addComponents(acceptBtn, closeBtn));
}

export async function recordSecretWish({ dateKey, targetId, senderId, message }) {
  await saveSecretWishDB({ dateKey, targetId, senderId, message });
}

export async function getBirthdayThreadForTarget(client, dateKey, targetId) {
  const session = await getBirthdaySessionDB(dateKey, targetId);
  if (session?.threadId) {
    const thread = await client.channels.fetch(session.threadId).catch(() => null);
    if (thread?.isTextBased()) return thread;
  }
  if (session?.channelId) {
    const ch = await client.channels.fetch(session.channelId).catch(() => null);
    if (ch?.isTextBased()) return ch;
  }
  const fallback = await client.channels.fetch(BIRTHDAY_PARTY_CHANNEL_ID).catch(() => null);
  return fallback?.isTextBased() ? fallback : null;
}

// ================= 2. ALUR HARIAN 00:00 MYT (#birthday-party) =================
export async function runDailyBirthdayRoutine(client) {
  const bData = await getBirthdayData();
  if (!bData.config?.channelId) return;
  const today = getMalaysiaDateParts();
  const dateKey = getTodayDateKey();

  const boardChannel = await client.channels.fetch(bData.config.channelId).catch(() => null);
  if (!boardChannel?.guild) return;

  const partyChannelId = resolvePartyChannelId(bData.config);
  const partyChannel =
    (await client.channels.fetch(partyChannelId).catch(() => null)) || boardChannel;

  const guild = boardChannel.guild;
  const birthdayRole = guild.roles.cache.find((r) => r.name.toLowerCase().includes(BIRTHDAY_ROLE_KEYWORD));

  // 1) Arkibkan thread hari sebelumnya selepas 24 jam
  const oldSessions = await getOldActiveSessionsDB(dateKey);
  for (const s of oldSessions) {
    if (s.threadId) {
      const oldThread = await client.channels.fetch(s.threadId).catch(() => null);
      if (oldThread?.isThread() && !oldThread.archived) {
        await oldThread.setArchived(true, "Birthday celebration ended (24h)").catch(() => {});
      }
    }
    await markSessionArchivedDB(s.dateKey, s.targetId);
  }

  // 2) Senarai ahli birthday hari ini
  const todayBirthdayIds = new Set();
  for (const [userId, b] of Object.entries(bData.users || {})) {
    if (b.day === today.day && b.month === today.month) {
      todayBirthdayIds.add(userId);
    }
  }

  // 3) Auto-remove role 🎉 selepas 24 jam
  if (birthdayRole) {
    await guild.members.fetch().catch(() => {});
    for (const [memberId, member] of birthdayRole.members) {
      if (!todayBirthdayIds.has(memberId)) {
        await member.roles.remove(birthdayRole).catch(() => {});
      }
    }
  }

  // 4) Assign role, hantar Container V2 Utama di #birthday-party & buka Thread Wishes
  for (const userId of todayBirthdayIds) {
    const member = await guild.members.fetch(userId).catch(() => null);
    if (!member) continue;

    if (birthdayRole && !member.roles.cache.has(birthdayRole.id)) {
      await member.roles.add(birthdayRole).catch(() => {});
    }

    const userRecord = bData.users[userId];
    if (userRecord && userRecord.celebratedYear !== today.year) {
      try {
        const displayName = member.displayName || member.user.username;
        const avatarUrl = member.user.displayAvatarURL({ extension: "png", size: 256 });

        const headerSection = new SectionBuilder()
          .addTextDisplayComponents(
            txt(
              [
                `### ${E_CANDLE} 𝐻𝐴𝑃𝑃𝑌 𝐿𝐸𝑉𝐸𝐿 𝑈𝑃 𝐷𝐴𝑌 <@${userId}> ${E_FLOWER}`,
                `Selamat Hari Jadi, <@${userId}>! ${E_PARTY}${E_FLOWER}`,
                "Semoga hari ini penuh dengan kegembiraan, rezeki melimpah, dan kenangan manis bersama PlatoMy!",
              ].join(NL)
            )
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));

        const infoBody = [
          `${E_SPARKLE} Jom meriahkan sambutan dengan balas di thread bawah, hantar **Secret Wish**, atau **Sponsor Birthday**!`,
          "",
          "💌 **Secret Wish:** Dikumpul & dipostkan secara rahsia pada jam 9:00 malam.",
        ].join(NL);

        const secretBtn = new ButtonBuilder()
          .setCustomId(`bday_secret_wish:${userId}:${dateKey}`)
          .setLabel("Secret Wish")
          .setEmoji("💌")
          .setStyle(ButtonStyle.Secondary);

        const sponsorBtn = new ButtonBuilder()
          .setCustomId(`bday_sponsor:${userId}:${dateKey}`)
          .setLabel("Sponsor Birthday")
          .setEmoji({ id: "1574295305996869702", animated: true })
          .setStyle(ButtonStyle.Secondary);

        const mainBox = new ContainerBuilder()
          .addSectionComponents(headerSection)
          .addSeparatorComponents(sep())
          .addTextDisplayComponents(txt(infoBody))
          .addActionRowComponents(new ActionRowBuilder().addComponents(secretBtn, sponsorBtn));

        const sentMsg = await partyChannel.send({
          components: [txt(`${E_PARTY} <@${userId}>`), mainBox],
          flags: V2,
          allowedMentions: { users: [userId] },
        });

        let threadId = null;
        try {
          const thread = await sentMsg.startThread({
            name: `🎂・Happy Birthday ${displayName}!`.slice(0, 100),
            autoArchiveDuration: 1440,
            reason: `Birthday celebration for ${member.user.tag}`,
          });
          threadId = thread.id;
          await thread.send({
            content: `Drop wish birthday untuk <@${userId}> di sini! ${E_CANDLE}${E_PARTY}`,
            allowedMentions: NO_PING,
          });
        } catch (tErr) {
          console.error(`Gagal buka thread dari mesej birthday untuk ${userId}:`, tErr);
        }

        await saveBirthdaySessionDB({
          dateKey,
          targetId: userId,
          channelId: partyChannel.id,
          messageId: sentMsg.id,
          threadId,
        });

        userRecord.celebratedYear = today.year;
        await saveUserBirthday(userId, userRecord.day, userRecord.month, today.year);
      } catch (err) {
        console.error(`Gagal hantar sambutan birthday untuk ${userId}:`, err);
      }
    }
  }

  await refreshBirthdayBoard(client, bData);
}

// ================= 4. CONTAINER BATCH MALAM 21:00 MYT (DALAM THREAD) =================
export async function publishBirthdaySecretWishes(client) {
  const dateKey = getTodayDateKey();
  const wishes = await getUnpublishedWishesDB(dateKey);
  if (!wishes.length) return;

  const grouped = new Map();
  for (const w of wishes) {
    if (!grouped.has(w.target_id)) grouped.set(w.target_id, []);
    grouped.get(w.target_id).push(w);
  }

  for (const [targetId, list] of grouped.entries()) {
    try {
      const dest = await getBirthdayThreadForTarget(client, dateKey, targetId);
      if (!dest) continue;

      const user = await client.users.fetch(targetId).catch(() => null);
      const displayName = user ? user.displayName || user.username : "Birthday Star";

      const bulletList = list.map((w) => `${E_FLOWER} ${w.message}`).join(NL);
      const safeDesc =
        bulletList.length > 3500 ? bulletList.slice(0, 3500) + NL + "..." : bulletList;

      const batchBox = new ContainerBuilder()
        .addTextDisplayComponents(txt(`### ${E_SPARKLE} Secret Wishes for ${displayName} 💌`))
        .addSeparatorComponents(sep())
        .addTextDisplayComponents(
          txt([`Hai <@${targetId}>! Ini semua secret wishes untuk hari istimewa anda:`, "", safeDesc].join(NL))
        )
        .addSeparatorComponents(sep())
        .addTextDisplayComponents(txt("-# Dihantar secara rahsia melalui Secret Wish Box ✨"));

      await dest.send({
        components: [txt(`💌 <@${targetId}>`), batchBox],
        flags: V2,
        allowedMentions: { users: [targetId] },
      });

      await markWishesPublishedDB(list.map((w) => w.id));
    } catch (err) {
      console.error(`Gagal terbit batch Secret Wishes untuk ${targetId}:`, err);
    }
  }
}
