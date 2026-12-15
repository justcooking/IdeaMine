// Supabase Edge Function: ai-recall
// Pre-filters the user's full vault server-side (using RLS + FTS) and ranks matches with Gemini.
// Deploy with: supabase functions deploy ai-recall
// Set secrets:
//   supabase secrets set GEMINI_API_KEY=your_key
//   supabase secrets set ALLOWED_ORIGINS=https://your-production-domain.com

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { forbiddenOriginResponse, getCorsHeaders } from '../_shared/cors.ts';

interface RawIdea {
  id: string;
  title: string;
  description: string | null;
  content_text: string | null;
  category: { name: string } | null;
  idea_tags: Array<{ tag: { name: string } | null }> | null;
}

interface CandidateIdea {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  tags: string[];
  excerpt: string | null;
}

const MAX_VAULT_SCAN = 500;
const MAX_GEMINI_CANDIDATES = 80;

function toCandidate(row: RawIdea): CandidateIdea {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category?.name ?? null,
    tags: (row.idea_tags ?? [])
      .map((t) => t.tag?.name)
      .filter((name): name is string => Boolean(name)),
    excerpt: row.content_text ? row.content_text.slice(0, 280) : null,
  };
}

function scoreCandidate(candidate: CandidateIdea, terms: string[], ftsBonus: number): number {
  if (terms.length === 0) return ftsBonus;
  const haystack = [
    candidate.title,
    candidate.description ?? '',
    candidate.excerpt ?? '',
    candidate.category ?? '',
    ...candidate.tags,
  ]
    .join(' ')
    .toLowerCase();

  let score = ftsBonus;
  for (const term of terms) {
    if (haystack.includes(term)) {
      score += candidate.title.toLowerCase().includes(term) ? 3 : 1;
    }
  }
  return score;
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (!corsHeaders) {
    return forbiddenOriginResponse();
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as { query?: string };
    const query = (body.query ?? '').trim();
    if (!query) {
      return new Response(JSON.stringify({ matches: [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY not configured on Edge Function' }),
        { status: 501, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Run full-vault FTS RPC + broad scan in parallel (RLS isolates to authenticated user)
    const [ftsRes, vaultRes] = await Promise.all([
      supabase.rpc('search_ideas', { p_query: query, p_include_archived: true }),
      supabase
        .from('ideas')
        .select('id, title, description, content_text, category:categories(name), idea_tags(tag:tags(name))')
        .is('deleted_at', null)
        .order('updated_at', { ascending: false })
        .limit(MAX_VAULT_SCAN),
    ]);

    if (vaultRes.error) {
      return new Response(JSON.stringify({ error: vaultRes.error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const vaultRows = (vaultRes.data ?? []) as unknown as RawIdea[];
    const byId = new Map<string, CandidateIdea>(
      vaultRows.map((row) => [row.id, toCandidate(row)])
    );

    // Fetch any FTS hits that are older than the MAX_VAULT_SCAN window
    const ftsRankMap = new Map<string, number>();
    const missingFtsIds: string[] = [];
    if (!ftsRes.error && Array.isArray(ftsRes.data)) {
      for (const row of ftsRes.data as Array<{ idea_id: string; rank: number }>) {
        ftsRankMap.set(row.idea_id, row.rank ?? 1);
        if (!byId.has(row.idea_id)) {
          missingFtsIds.push(row.idea_id);
        }
      }
    }

    if (missingFtsIds.length > 0) {
      const { data: extraRows } = await supabase
        .from('ideas')
        .select('id, title, description, content_text, category:categories(name), idea_tags(tag:tags(name))')
        .in('id', missingFtsIds.slice(0, 40))
        .is('deleted_at', null);

      for (const row of (extraRows ?? []) as unknown as RawIdea[]) {
        byId.set(row.id, toCandidate(row));
      }
    }

    const allCandidates = Array.from(byId.values());
    if (allCandidates.length === 0) {
      return new Response(JSON.stringify({ matches: [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Pre-rank server-side so the top 80 candidates go to Gemini (covers old + recent ideas)
    const terms = Array.from(
      new Set(
        query
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((t) => t.length > 2)
      )
    );

    const rankedCandidates = allCandidates
      .map((candidate, index) => ({
        candidate,
        score: scoreCandidate(
          candidate,
          terms,
          ftsRankMap.has(candidate.id) ? 10 + (ftsRankMap.get(candidate.id) ?? 0) : 0
        ),
        index,
      }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, MAX_GEMINI_CANDIDATES)
      .map((item) => item.candidate);

    const validIds = new Set(rankedCandidates.map((c) => c.id));

    const prompt = `You are a memory recall assistant for a personal idea vault called IdeaMine.
The user vaguely remembers an idea they saved earlier and wrote:
"${query}"

Here are their saved ideas (JSON):
${JSON.stringify(rankedCandidates)}

Return a JSON array (max 5 items) of the most likely matching ideas, ordered from best match to weakest.
Each item must have:
- "id": exact idea id string
- "reason": 1 concise sentence explaining why this idea matches what the user remembers.
Return ONLY valid JSON array, no markdown fences.`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return new Response(JSON.stringify({ error: `Gemini error: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiJson = await geminiRes.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
    const parsedMatches = JSON.parse(rawText);
    const matches = Array.isArray(parsedMatches)
      ? parsedMatches.filter(
          (m: { id?: unknown; reason?: unknown }) =>
            typeof m?.id === 'string' &&
            validIds.has(m.id) &&
            typeof m?.reason === 'string'
        )
      : [];

    return new Response(JSON.stringify({ matches }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
