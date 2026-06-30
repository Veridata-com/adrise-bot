import 'dotenv/config';

// Hard-fail on anything the bot can't run without.
function req(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`\u274c Missing required environment variable: ${name}`);
    console.error('   Set it in your .env file (or host dashboard) and restart.');
    process.exit(1);
  }
  return v;
}

// Optional: feature quietly disables itself if the value is absent.
function opt(name, fallback = undefined) {
  const v = process.env[name];
  return v === undefined || v === '' ? fallback : v;
}

export const config = {
  // ----- required -----
  token: req('DISCORD_TOKEN'),
  guildId: req('GUILD_ID'),
  creatorRoleId: req('CREATOR_ROLE_ID'),
  welcomeChannelId: req('WELCOME_CHANNEL_ID'),

  // ----- optional feature channels (feature off if blank) -----
  formatSubmissionsChannelId: opt('FORMAT_SUBMISSIONS_CHANNEL_ID'),
  announcementsChannelId: opt('ANNOUNCEMENTS_CHANNEL_ID'),
  winsChannelId: opt('WINS_CHANNEL_ID'),

  // ----- content -----
  onboardingUrl: opt('ONBOARDING_URL', 'https://adrise.app/'),

  // ----- daily reminder -----
  reminder: {
    enabled: opt('REMINDER_ENABLED', 'false') === 'true',
    channelId: opt('REMINDER_CHANNEL_ID'),
    hour: parseInt(opt('REMINDER_HOUR', '9'), 10),
  },
};
