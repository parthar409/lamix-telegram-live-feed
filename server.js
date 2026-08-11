require("dotenv").config();
const axios = require("axios");
const { parsePhoneNumberFromString } = require("libphonenumber-js");
const API = process.env.LAMIX_API_BASE_URL;
const KEY = process.env.LAMIX_API_KEY;
const BOT = process.env.TELEGRAM_BOT_TOKEN;
const CHAT = process.env.TELEGRAM_CHAT_ID;

const POLL = Math.max(
  2,
  Number(process.env.POLL_SECONDS || 5)
);

const RECORDS = Math.min(
  100,
  Math.max(1, Number(process.env.RECORDS || 20))
);

let seen = new Set();
let firstRun = true;
let serial = 0;

function fmt(d) {
  const p = n => String(n).padStart(2, "0");

  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
    `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
function detectCountry(number) {
  try {
    let value = String(number ?? "").trim();

    if (!value.startsWith("+")) {
      value = "+" + value;
    }

    const phone = parsePhoneNumberFromString(value);

    if (!phone || !phone.country) {
      return "Unknown";
    }

    const names = new Intl.DisplayNames(["en"], {
      type: "region"
    });

    return names.of(phone.country) || phone.country;

  } catch {
    return "Unknown";
  }
}

function unmaskNumber(v) {
  return String(v ?? "");
}

function unmaskSensitive(v) {
  return String(v ?? "");
}

// Telegram HTML escaping
function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildMessage(r) {

  serial = (serial % 10) + 1;

  const country = detectCountry(r.num);



  const payout = r.payout
    ? (Number(r.payout) * 0.85).toFixed(3)
    : "";

  return (
    `<b>#${serial}</b>\n` +
    `🕐 ${esc(r.dt)}\n` +
    `📱 ${esc(unmaskNumber(r.num))}\n` +
    `🌍 Country: ${esc(country)}\n` +
    `📦 CLI: ${esc(r.cli)}\n` +
    `💬 Message:\n` +
    `${esc(unmaskSensitive(r.message))}\n` +
    `💰 ${esc(payout)}\n` +
    `────────────────────`
  );
}

// Send message to Telegram
async function sendTelegram(text) {
  await axios.post(
    `https://api.telegram.org/bot${BOT}/sendMessage`,
    {
      chat_id: CHAT,
      text: text,
      parse_mode: "HTML",
      disable_web_page_preview: true
    },
    {
      timeout: 15000
    }
  );
}

// Get Lamix data
async function poll() {

  if (!KEY || !BOT || !CHAT) {
    console.error(
      "Missing LAMIX_API_KEY, TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in .env"
    );
    return;
  }

  const now = new Date();

  const start = new Date(
    now.getTime() - 24 * 60 * 60 * 1000
  );

  try {

    const res = await axios.get(API, {
      params: {
        token: KEY,
        dt1: fmt(start),
        dt2: fmt(now),
        records: RECORDS
      },
      timeout: 15000
    });

    const data = res.data?.data;

    if (!Array.isArray(data)) {
      console.error(
        "Unexpected Lamix response:",
        res.data
      );
      return;
    }

    const current = new Set();

    for (const r of data) {

      const id =
        `${r.dt || ""}|` +
        `${r.num || ""}|` +
        `${r.cli || ""}|` +
        `${r.message || ""}`;

      current.add(id);


      if (!firstRun && !seen.has(id)) {

        await sendTelegram(
          buildMessage(r)
        );

        console.log(
          "Sent:",
          r.dt,
          r.cli
        );
      }
    }

    seen = current;
    firstRun = false;

  } catch (e) {

    console.error(
      "Lamix/Telegram error:",
      e.response?.data || e.message
    );
  }
}

console.log(
  `Lamix → Telegram live feed running every ${POLL}s`
);

poll();

setInterval(
  poll,
  POLL * 1000
);