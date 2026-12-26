/**
 * Cloudflare Worker: واسط امن ارسال نتایج دعوت‌نامه دیت به ربات تلگرام
 * - بدون نیاز به فیلترشکن برای مخاطب در ایران
 * - توکن ربات تلگرام فقط در Secrets کلودفلر نگهداری می‌شود (در فرانت‌اند لو نمی‌رود)
 *
 * متغیرهای محرمانه (Secrets) مورد نیاز:
 *   wrangler secret put BOT_TOKEN
 *   wrangler secret put CHAT_ID
 */

const ALLOWED_ORIGINS = [
  "https://date.danialerfani.ir",
  "http://date.danialerfani.ir",
  "https://danielerfani.github.io",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
];

function getCorsHeaders(origin) {
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : "https://date.danialerfani.ir";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
  };
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toPersianDigits(str) {
  const digits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(str).replace(/\d/g, (d) => digits[Number(d)]);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = getCorsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ ok: false, error: "Method Not Allowed" }),
        {
          status: 405,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }

    if (!env.BOT_TOKEN || !env.CHAT_ID) {
      console.error(
        JSON.stringify({ event: "missing_secrets", hasToken: Boolean(env.BOT_TOKEN), hasChatId: Boolean(env.CHAT_ID) })
      );
      return new Response(
        JSON.stringify({ ok: false, error: "Worker secrets not configured" }),
        {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid JSON payload" }),
        {
          status: 400,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }

    const jalaliDate = escapeHtml(body.jalaliDate || "نامشخص");
    const gregorianDate = escapeHtml(body.gregorianDate || "");
    const time = escapeHtml(body.time || "نامشخص");
    const vibe = escapeHtml(body.vibe || "نامشخص");
    const food = escapeHtml(body.food || "نامشخص");
    const note = escapeHtml(body.note || "");
    const noAttempts = Number.isFinite(Number(body.noAttempts))
      ? Number(body.noAttempts)
      : 0;

    const lines = [
      "🌹 <b>خبر خوب! دعوت‌نامه دیت قبول شد!</b> ✨",
      "",
      `📅 <b>تاریخ:</b> ${jalaliDate}${gregorianDate ? ` (<code>${gregorianDate}</code>)` : ""}`,
      `⏰ <b>ساعت:</b> ${time}`,
      `✨ <b>حال‌وهوا:</b> ${vibe}`,
      `🍽️ <b>خوراکی:</b> ${food}`,
    ];

    if (note) {
      lines.push(`💌 <b>یادداشت:</b> ${note}`);
    }

    lines.push(
      `😂 <b>تلاش برای زدن «نه»:</b> ${toPersianDigits(noAttempts)} بار`
    );

    const telegramUrl = `https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`;

    try {
      const tgRes = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: env.CHAT_ID,
          text: lines.join("\n"),
          parse_mode: "HTML",
        }),
      });

      const tgData = await tgRes.json();
      if (!tgRes.ok || !tgData.ok) {
        console.error(
          JSON.stringify({ event: "telegram_error", status: tgRes.status, description: tgData.description })
        );
        return new Response(
          JSON.stringify({ ok: false, error: "Telegram delivery failed" }),
          {
            status: 502,
            headers: { ...cors, "Content-Type": "application/json" },
          }
        );
      }

      console.log(
        JSON.stringify({ event: "date_accepted_notified", jalaliDate: body.jalaliDate, noAttempts })
      );

      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error(
        JSON.stringify({ event: "telegram_fetch_exception", message: err.message })
      );
      return new Response(
        JSON.stringify({ ok: false, error: "Internal error" }),
        {
          status: 500,
          headers: { ...cors, "Content-Type": "application/json" },
        }
      );
    }
  },
};
