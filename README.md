# Lamix → Telegram Live Feed

Telegram format:

#5
🕐 Time
📱 Masked number
🌍 Country
📦 CLI
👤 Client

💬 Message
💰 Payout
────────────────────

Run:
1. Copy `.env.example` to `.env`.
2. Put your current Lamix API key and NEW Telegram bot token in `.env`.
3. Confirm the channel Chat ID.
4. `npm install`
5. `npm start`

The bot must be an administrator with permission to post.

Phone numbers and verification-code-like numeric sequences are masked.
Country/client are populated when those fields exist in the Lamix API response.
