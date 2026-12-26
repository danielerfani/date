/**
 * تنظیمات اصلی پروژه دعوت‌نامه دیت
 * برای دریافت خودکار نتیجه در تلگرام، آدرس Cloudflare Worker خود را در WORKER_URL قرار دهید.
 */
window.DATE_CONFIG = {
  // آدرس Cloudflare Worker (بعد از دیپلوی worker.js این مقدار را جایگزین کنید)
  // مثال: "https://date-notify.danialerfani.workers.dev"
  WORKER_URL: "https://date-telegram-notify.o-erfanidaniel.workers.dev",

  // متن‌های انیمیشن اول (دسته گل رز)
  INTRO: {
    tagText: "برای تو",
    openingText: "گل‌های واقعی پژمرده می‌شن، ولی اینا نه...",
    closingText: "تقدیم به تو ♥",
    enterButtonText: "یه چیزی می‌خوام ازت بپرسم...",
  },

  // متن صفحه نهایی
  FINAL: {
    psNote: "پی‌نوشت: آدم‌های عادی پیام می‌دن؛ من برات یه وب‌سایت ساختم.",
  },
};
