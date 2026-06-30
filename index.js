import {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  PermissionFlagsBits,
  SlashCommandBuilder,
  EmbedBuilder,
} from 'discord.js';
import { config } from './config.js';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // PRIVILEGED — enable "Server Members Intent" in the Dev Portal
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
  ],
  // Needed to catch reactions/DMs on messages the bot didn't have cached.
  partials: [
    Partials.Message,
    Partials.Reaction,
    Partials.Channel,
    Partials.GuildMember,
    Partials.User,
  ],
});

// ---------------------------------------------------------------------------
// Slash commands
// ---------------------------------------------------------------------------
const commands = [
  new SlashCommandBuilder()
    .setName('onboarding')
    .setDescription('Get the Adrise onboarding link and first steps'),
  new SlashCommandBuilder().setName('links').setDescription('Adrise links'),
  new SlashCommandBuilder().setName('help').setDescription('What this bot can do'),
].map((c) => c.toJSON());

// Session guard so a format can't be promoted twice while the bot is running.
const promoted = new Set();

// ---------------------------------------------------------------------------
// Ready
// ---------------------------------------------------------------------------
client.once(Events.ClientReady, async (c) => {
  console.log(`\u2705 Logged in as ${c.user.tag}`);

  try {
    const guild = await c.guilds.fetch(config.guildId);
    await guild.commands.set(commands); // guild commands register instantly
    console.log(`\u2705 Registered ${commands.length} slash commands in "${guild.name}"`);
  } catch (err) {
    console.error('Failed to register commands:', err);
  }

  if (config.reminder.enabled && config.reminder.channelId) {
    scheduleDailyReminder(c);
    console.log(`\u2705 Daily reminder on for ${config.reminder.hour}:00 (host local time)`);
  }

  // Tell the operator which optional features are live.
  console.log(
    `   Promote-on-\u2705: ${
      config.formatSubmissionsChannelId && config.announcementsChannelId ? 'ON' : 'off'
    } | Auto-\ud83d\udd25 wins: ${config.winsChannelId ? 'ON' : 'off'}`,
  );
});

// ---------------------------------------------------------------------------
// Welcome + auto-role + onboarding DM
// ---------------------------------------------------------------------------
client.on(Events.GuildMemberAdd, async (member) => {
  // 1. assign Creator role (bot's own role must sit ABOVE this role)
  try {
    await member.roles.add(config.creatorRoleId);
  } catch (err) {
    console.error(`Couldn't add role to ${member.user.tag}: ${err.message}`);
  }

  // 2. post in the welcome channel
  try {
    const ch = await member.guild.channels.fetch(config.welcomeChannelId);
    if (ch && ch.isTextBased()) {
      await ch.send(
        `Welcome ${member} to **Adrise** \ud83d\ude80\n\n` +
          `Everything you need is here \ud83d\udc49 ${config.onboardingUrl}\n` +
          `Watch the videos, set your accounts up, and start posting. ` +
          `Questions go in support — the team's around. Let's get it.`,
      );
    }
  } catch (err) {
    console.error(`Welcome post failed: ${err.message}`);
  }

  // 3. DM the onboarding link (DMs may be closed — that's fine)
  try {
    await member.send(
      `Welcome to Adrise \ud83d\ude80\n\n` +
        `Start here: ${config.onboardingUrl}\n\n` +
        `That's got everything — account setup, how to cut your videos into different ` +
        `versions, and how to start making money. Watch it, then jump back in the Discord ` +
        `and get going. \ud83d\udd25`,
    );
  } catch {
    /* DMs closed; welcome channel already covered it */
  }
});

// ---------------------------------------------------------------------------
// Promote-on-✅  (staff reacts ✅ in #format-submissions → repost to #announcements)
// ---------------------------------------------------------------------------
client.on(Events.MessageReactionAdd, async (reaction, user) => {
  try {
    if (user.bot) return;
    if (!config.formatSubmissionsChannelId || !config.announcementsChannelId) return;

    if (reaction.partial) await reaction.fetch();
    if (reaction.emoji.name !== '\u2705') return;

    const message = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
    if (message.channelId !== config.formatSubmissionsChannelId) return;
    if (promoted.has(message.id)) return;

    // Only staff (Administrator permission) can promote a format.
    const member = await message.guild.members.fetch(user.id);
    if (!member.permissions.has(PermissionFlagsBits.Administrator)) return;

    const announcements = await message.guild.channels.fetch(config.announcementsChannelId);
    if (!announcements || !announcements.isTextBased()) return;

    const author = message.author ? `<@${message.author.id}>` : 'a creator';
    const body = message.content?.trim().length ? message.content.trim() : '(see attached)';
    const files = [...message.attachments.values()].map((a) => a.url);

    const embed = new EmbedBuilder()
      .setTitle('\ud83d\udd25 New format to run')
      .setDescription(body)
      .setFooter({ text: 'Promoted from #format-submissions' })
      .setColor(0xff5a1f);

    await announcements.send({
      content: `New format from ${author} — run this \ud83d\udc47`,
      embeds: [embed],
      files: files.length ? files : undefined,
    });

    promoted.add(message.id);
    await message.react('\ud83d\udce4').catch(() => {}); // visual "promoted" marker
  } catch (err) {
    console.error(`Promote failed: ${err.message}`);
  }
});

// ---------------------------------------------------------------------------
// Auto-🔥 on screenshots in #wins
// ---------------------------------------------------------------------------
client.on(Events.MessageCreate, async (message) => {
  try {
    if (message.author.bot) return;
    if (!config.winsChannelId || message.channelId !== config.winsChannelId) return;
    if (message.attachments.size > 0) await message.react('\ud83d\udd25');
  } catch (err) {
    console.error(`Wins react failed: ${err.message}`);
  }
});

// ---------------------------------------------------------------------------
// Slash command handler
// ---------------------------------------------------------------------------
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  try {
    if (interaction.commandName === 'onboarding') {
      await interaction.reply({
        ephemeral: true,
        content:
          `**Adrise onboarding** \ud83d\ude80\n\n` +
          `Everything's here \ud83d\udc49 ${config.onboardingUrl}\n\n` +
          `Watch the videos in order: set up your accounts, learn how to cut your videos ` +
          `into different versions, then post across TikTok, Reels & Shorts. ` +
          `Post wins in #wins when they land. \ud83d\udd25`,
      });
    } else if (interaction.commandName === 'links') {
      await interaction.reply({
        ephemeral: true,
        content: `**Adrise**\n\u2022 Onboarding & training: ${config.onboardingUrl}`,
      });
    } else if (interaction.commandName === 'help') {
      await interaction.reply({
        ephemeral: true,
        content:
          `**Adrise bot — what I do**\n` +
          `\u2022 Auto-welcome new creators, hand them the Creator role + onboarding link\n` +
          `\u2022 \`/onboarding\` — pull up the training site & first steps anytime\n` +
          `\u2022 \`/links\` — Adrise links\n` +
          `\u2022 Promote formats: a staff \u2705 on a post in #format-submissions reposts it to #announcements\n` +
          `\u2022 Auto-\ud83d\udd25 your screenshots in #wins`,
      });
    }
  } catch (err) {
    console.error(`Interaction failed: ${err.message}`);
  }
});

// ---------------------------------------------------------------------------
// Daily reminder (no external scheduler dep; recomputes each day so DST is handled)
// ---------------------------------------------------------------------------
function scheduleDailyReminder(c) {
  const fire = async () => {
    try {
      const ch = await c.channels.fetch(config.reminder.channelId);
      if (ch && ch.isTextBased()) {
        await ch.send(
          `\u2600\ufe0f **GM Adrise** — new day, new posts.\n` +
            `Film today's content, cut a few genuinely different versions (fresh hooks & openers), ` +
            `and post across TikTok, Reels & Shorts. Drop your wins in #wins \ud83d\udd25`,
        );
      }
    } catch (err) {
      console.error(`Reminder send failed: ${err.message}`);
    } finally {
      scheduleNext();
    }
  };

  const scheduleNext = () => {
    const now = new Date();
    const next = new Date(now);
    next.setHours(config.reminder.hour, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    setTimeout(fire, next.getTime() - now.getTime());
  };

  scheduleNext();
}

process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

client.login(config.token);
