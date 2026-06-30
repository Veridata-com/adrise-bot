# Adrise Discord Bot

Your own branded bot (custom name + avatar) for the Adrise creator community.

## What it does

- **Auto-welcome** — new members get the **Creator** role, a welcome message in your welcome channel, and a DM with the onboarding link.
- **`/onboarding`** — anyone can pull up the training site (`https://adrise.app/`) and first steps.
- **`/links`** — quick Adrise links.
- **`/help`** — lists what the bot does.
- **Promote-on-✅** — when **you** (a server admin) react ✅ on a post in `#format-submissions`, the bot reposts it to `#announcements` with credit to the creator. It marks the original with 📤 so you know it's been promoted.
- **Auto-🔥** — screenshots posted in `#wins` get an automatic 🔥 react to keep energy up.
- **Daily reminder** (optional) — posts a "GM, go post today" message at a set hour.

Everything that needed data/content you don't have yet (payout FAQ, leaderboard, check-ins) was intentionally left out — those get added once the underlying systems exist.

---

## Setup (one time, ~15 min)

### 1. Create the bot application
1. Go to https://discord.com/developers/applications → **New Application** → name it **Adrise**.
2. Open the **Bot** tab → set the **username** and upload an **avatar** (this is your custom branding).
3. Click **Reset Token** → copy the token. This is your `DISCORD_TOKEN`. **Never share it or paste it anywhere public.**
4. On the same Bot tab, scroll to **Privileged Gateway Intents** and turn ON **Server Members Intent**. (Required for auto-role/welcome.)

### 2. Invite the bot to your server
1. Go to the **OAuth2 → URL Generator** tab.
2. Under **Scopes**, tick: `bot` and `applications.commands`.
3. Under **Bot Permissions**, tick: View Channels, Send Messages, Embed Links, Attach Files, Add Reactions, Read Message History, **Manage Roles**.
4. Copy the generated URL at the bottom, open it, and add the bot to your server.

### 3. ⚠️ Role hierarchy (important)
In **Server Settings → Roles**, drag the **bot's own role ABOVE the Creator role**. A bot can only assign roles that sit below its own — if Creator is above the bot, auto-role silently fails.

### 4. Get your IDs
Turn on **Settings → Advanced → Developer Mode** in Discord. Then right-click → **Copy ID** for:
- your server (Guild ID),
- the Creator role,
- each channel you're wiring up (welcome, format-submissions, announcements, wins).

### 5. Configure
1. Copy `.env.example` to `.env`.
2. Fill in the required values. Leave any optional channel blank to keep that feature off for now.

---

## Run it locally
```bash
npm install
npm start
```
You should see `✅ Logged in as Adrise#...` and a line listing which features are ON.

## Host it 24/7 (so it stays online)
Easiest is **Railway** (railway.app) or **Render** (render.com):
1. Push this folder to a GitHub repo (do **not** commit your `.env`).
2. Create a new project from the repo.
3. In the host's **Variables / Environment** settings, add every key from your `.env` (the host injects them — you don't need the `.env` file there).
4. Optional: add `TZ=Europe/Amsterdam` so the daily reminder follows Dutch time.
5. Deploy. Start command is `npm start`.

## Rolling out features later
Just add the relevant IDs to your env and restart:
- Want promote-on-✅? Set `FORMAT_SUBMISSIONS_CHANNEL_ID` + `ANNOUNCEMENTS_CHANNEL_ID`.
- Want auto-🔥? Set `WINS_CHANNEL_ID`.
- Want the daily reminder? Set `REMINDER_ENABLED=true` + `REMINDER_CHANNEL_ID`.

## Notes
- The bot keeps no database — it's intentionally simple and stateless. The only in-memory state is a "this format was already promoted" guard that resets on restart (so a restart won't re-promote old posts you re-react to, within reason).
- Built on discord.js v14, Node 18+.
