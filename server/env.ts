const e = process.env;
export const env = {
  port: Number(e.PORT ?? 3000),
  db: e.DATABASE_URL ?? '',
  secret: e.APP_SECRET ?? '',
  /** Render manzilni o‘zi beradi; o‘z domeningiz bo‘lsa PUBLIC_URL yozing. */
  url: (e.PUBLIC_URL ?? e.RENDER_EXTERNAL_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
  googleId: e.GOOGLE_CLIENT_ID ?? '',
  googleSecret: e.GOOGLE_CLIENT_SECRET ?? '',
  googleToken: e.GOOGLE_TOKEN_URL ?? 'https://oauth2.googleapis.com/token',
  mailKey: e.BREVO_API_KEY ?? '',
  mailFrom: e.MAIL_FROM ?? '',
  mailUrl: e.BREVO_URL ?? 'https://api.brevo.com/v3/smtp/email',
  /** Ikkala kalit bo‘lsa Gemini ishlaydi; AI_PROVIDER=claude yozilsa Claude. */
  aiProvider: e.AI_PROVIDER ?? '',
  geminiKey: e.GEMINI_API_KEY ?? '',
  geminiModel: e.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
  geminiUrl: e.GEMINI_URL ?? 'https://generativelanguage.googleapis.com',
  claudeKey: e.ANTHROPIC_API_KEY ?? '',
  claudeModel: e.AI_MODEL ?? 'claude-opus-5-6',
  cfAccount: e.CLOUDFLARE_ACCOUNT_ID ?? '',
  cfToken: e.CLOUDFLARE_API_TOKEN ?? '',
  cfUrl: e.CLOUDFLARE_URL ?? 'https://api.cloudflare.com',
  meteo: e.OPEN_METEO_URL ?? 'https://api.open-meteo.com',
  geocode: e.GEOCODING_URL ?? 'https://geocoding-api.open-meteo.com',
};
if (!env.db) throw new Error('DATABASE_URL yozilmagan');
if (env.secret.length < 32) throw new Error('APP_SECRET kamida 32 belgi bo‘lsin');
