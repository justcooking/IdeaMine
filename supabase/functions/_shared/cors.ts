// Shared CORS helper for Supabase Edge Functions.
// Set ALLOWED_ORIGINS as a comma-separated secret in production, e.g.:
//   supabase secrets set ALLOWED_ORIGINS=https://ideamine.vercel.app,https://ideamine.nejadihsan.me

const BUILTIN_ORIGINS = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://appassets.androidplatform.net', // IdeaMine bundled Android app WebViewAssetLoader
]);

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return true; // Non-browser / server-to-server calls
  if (BUILTIN_ORIGINS.has(origin)) return true;

  const configured = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const normalized = origin.replace(/\/$/, '');

  if (configured.length > 0) {
    return configured.includes(normalized);
  }

  // Fallback when ALLOWED_ORIGINS is not yet set: allow Vercel preview/prod deployments
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

export function getCorsHeaders(req: Request): Record<string, string> | null {
  const origin = req.headers.get('Origin');
  if (!isOriginAllowed(origin)) {
    return null;
  }

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };

  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function forbiddenOriginResponse(): Response {
  return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json', Vary: 'Origin' },
  });
}
