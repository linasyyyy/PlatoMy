import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from "discord.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("wallet")
    .setDescription("Semak baki wallet anda (atau pemain lain untuk Admin)")
    .addUserOption((opt) =>
      opt.setName("player").setDescription("Pemain yang ingin disemak (Admin sahaja)").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("admin-wallet")
    .setDescription("Urus baki Coins, Pips & Sponsor pemain (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((opt) =>
      opt
        .setName("action")
        .setDescription("Jenis tindakan")
        .setRequired(true)
        .addChoices(
          { name: "Add Plato Coins", value: "add_coins" },
          { name: "Deduct Plato Coins", value: "deduct_coins" },
          { name: "Add Pips", value: "add_pips" },
          { name: "Deduct Pips", value: "deduct_pips" },
          { name: "Add Sponsor", value: "add_sponsor" },
          { name: "Check Wallet", value: "check" }
        )
    )
    .addUserOption((opt) =>
      opt.setName("target").setDescription("Pemain sasaran").setRequired(true)
    )
    .addIntegerOption((opt) =>
      opt.setName("amount").setDescription("Jumlah (letak 0 jika Check Wallet)").setRequired(true).setMinValue(0)
    )
    .addStringOption((opt) =>
      opt.setName("reason").setDescription("Sebab (pilihan)").setRequired(false)
    )
    .addStringOption((opt) =>
      opt
        .setName("sponsor_currency")
        .setDescription("Mata wang sponsor (untuk Add Sponsor sahaja)")
        .setRequired(false)
        .addChoices(
          { name: "Plato Coins", value: "coins" },
          { name: "Pips", value: "pips" }
        )
    ),

  new SlashCommandBuilder()
    .setName("setup-leaderboard")
    .setDescription("Tetapkan All-Time Sponsor Leaderboard di channel ini (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName("setup-trading")
    .setDescription("Hantar panel PlatoMy Trading di channel ini (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName("setup-birthday")
    .setDescription("Tetapkan PlatoMy Birthday Corner di channel ini (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((opt) =>
      opt
        .setName("chat_channel")
        .setDescription("Channel untuk wish hari lahir (pilihan)")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("embed-builder")
    .setDescription("Bina dan hantar Container V2 ke channel pilihan (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Channel sasaran")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("embed-image")
    .setDescription("Hantar gambar dalam Container V2 (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Channel sasaran")
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
        .setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName("image_url").setDescription("URL gambar (https://...)").setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName("color").setDescription("Warna Hex garisan tepi (pilihan, cth: #F996B1)").setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("spin")
    .setDescription("Buka lobby PlatoMy Wheel Spin (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((opt) =>
      opt.setName("title").setDescription("Tajuk event / hadiah (pilihan)").setRequired(false)
    )
    .addIntegerOption((opt) =>
      opt.setName("winners").setDescription("Bilangan pemenang (default: 1)").setRequired(false).setMinValue(1)
    ),

  new SlashCommandBuilder()
    .setName("plato-arena")
    .setDescription("Mulakan event Plato Arena (Admin)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((opt) =>
      opt
        .setName("currency")
        .setDescription("Jenis hadiah")
        .setRequired(true)
        .addChoices(
          { name: "Plato Coins", value: "coins" },
          { name: "Pips", value: "pips" }
        )
    )
    .addIntegerOption((opt) =>
      opt.setName("prize").setDescription("Jumlah hadiah keseluruhan").setRequired(true).setMinValue(1)
    )
    .addIntegerOption((opt) =>
      opt.setName("duration").setDescription("Tempoh lobby dibuka (minit)").setRequired(true).setMinValue(1)
    )
    .addIntegerOption((opt) =>
      opt.setName("winners").setDescription("Bilangan pemenang (default: 1)").setRequired(false).setMinValue(1)
    )
    .addUserOption((opt) =>
      opt.setName("bounty_target").setDescription("Sasaran Bounty (pilihan)").setRequired(false)
    )
    .addIntegerOption((opt) =>
      opt.setName("bounty_prize").setDescription("Hadiah Bounty (pilihan)").setRequired(false).setMinValue(1)
    ),
].map((cmd) => cmd.toJSON());
