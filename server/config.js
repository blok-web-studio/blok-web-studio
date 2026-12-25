// Reads the environment once and says what is missing. Nothing here has a default
// that would let someone in: a missing or placeholder value turns sign-in off.

const PLACEHOLDERS = new Set(['your-username', 'your-password', 'admin', 'password', 'changeme']);
export const MIN_PASSWORD = 12;
const MIN_SALT = 16;

export function readConfig(env) {
  const val = (name) => (env[name] || '').trim();
  const username = val('ADMIN_USERNAME');
  const password = env.ADMIN_PASSWORD || '';
  const secret = val('BRIEF_IP_SALT');
  const problems = [];

  if (!username || PLACEHOLDERS.has(username.toLowerCase())) problems.push('ADMIN_USERNAME is not set, or is a placeholder.');
  if (password.length < MIN_PASSWORD || PLACEHOLDERS.has(password.toLowerCase())) {
    problems.push(`ADMIN_PASSWORD is not set, or is shorter than ${MIN_PASSWORD} characters.`);
  }
  if (secret.length < MIN_SALT) problems.push(`BRIEF_IP_SALT is not set, or is shorter than ${MIN_SALT} characters.`);

  const kvUrl = val('KV_REST_API_URL');
  const kvToken = val('KV_REST_API_TOKEN');
  if (!kvUrl || !kvToken) problems.push('KV_REST_API_URL or KV_REST_API_TOKEN is not set.');

  const vapid = val('VAPID_PUBLIC_KEY') && val('VAPID_PRIVATE_KEY')
    ? { publicKey: val('VAPID_PUBLIC_KEY'), privateKey: val('VAPID_PRIVATE_KEY'), subject: val('VAPID_SUBJECT') || 'https://blok.muvex.dev' }
    : null;

  let fcm = null;
  try {
    const account = JSON.parse(val('FCM_SERVICE_ACCOUNT') || 'null');
    if (account?.project_id && account.client_email && account.private_key && account.token_uri) fcm = account;
  } catch {
    // Unreadable: the settings page shows instant alerts as off.
  }

  const statsKey = val('STATS_KEY');

  return {
    fcm,
    // Too short to be safe means off.
    statsKey: statsKey.length >= 32 ? statsKey : '',
    username,
    password,
    secret,
    kv: kvUrl && kvToken ? { url: kvUrl, token: kvToken } : null,
    vapid,
    siteUrl: (val('BLOK_SITE_URL') || 'https://blok.muvex.dev').replace(/\/+$/, ''),
    social: { zernioKey: val('ZERNIO_API_KEY'), youtubeKey: val('YOUTUBE_API_KEY'), syncToken: val('SOCIAL_SYNC_TOKEN') },
    webhookUrl: val('BRIEF_NOTIFY_WEBHOOK_URL'),
    timeZone: val('BLOK_TIMEZONE') || 'Europe/Istanbul',
    testData: val('BLOK_TEST_DATA') === '1',
    problems,
    /** Sign-in needs every value above. */
    canSignIn: problems.length === 0,
  };
}
