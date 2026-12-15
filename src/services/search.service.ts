import { supabase } from '../lib/supabase';
import type { Collection, Idea, IdeaStatus, Tag } from '../types/domain';
import type { IdeaListScope } from './ideas.service';

export type IdeaSortOption =
  | 'updated_desc'
  | 'created_desc'
  | 'created_asc'
  | 'title_asc';

export interface SearchIdeasParams {
  query?: string;
  scope?: IdeaListScope;
  categoryId?: string;
  tagId?: string;
  status?: IdeaStatus;
  sortBy?: IdeaSortOption;
  page?: number;
  pageSize?: number;
}

export interface SearchIdeasResult {
  ideas: Idea[];
  hasMore: boolean;
}

export interface AiRecallMatch {
  idea: Idea;
  reason: string;
}

export interface AiRecallResponse {
  matches: AiRecallMatch[];
  mode: 'ai' | 'local-fuzzy';
}

const IDEA_SELECT =
  '*, category:categories(*), idea_tags(tag:tags(*)), collection_ideas(collection:collections(*))';

const IDEA_SELECT_WITH_TAG_FILTER =
  '*, category:categories(*), idea_tags!inner(tag_id, tag:tags(*)), collection_ideas(collection:collections(*))';

interface RawIdeaRow extends Omit<Idea, 'tags' | 'collections'> {
  idea_tags?: Array<{ tag: Tag | null }>;
  collection_ideas?: Array<{ collection: Collection | null }>;
}

function normalizeIdea(row: RawIdeaRow): Idea {
  const { idea_tags, collection_ideas, ...rest } = row;
  return {
    ...rest,
    tags: (idea_tags ?? []).map((t) => t.tag).filter((t): t is Tag => Boolean(t)),
    collections: (collection_ideas ?? [])
      .map((c) => c.collection)
      .filter((c): c is Collection => Boolean(c)),
  };
}

function escapePostgrestIlike(value: string): string {
  // Escape SQL LIKE wildcards and strip PostgREST filter syntax delimiters (, ( ) ")
  return value
    .replace(/[\\%_]/g, (ch) => `\\${ch}`)
    .replace(/[,()"]/g, ' ')
    .trim();
}

export async function searchIdeas({
  query = '',
  scope = 'all',
  categoryId,
  tagId,
  status,
  sortBy = 'updated_desc',
  page = 0,
  pageSize = 24,
}: SearchIdeasParams): Promise<SearchIdeasResult> {
  const trimmed = query.trim();
  let matchedIds: string[] | null = null;

  if (trimmed.length > 0) {
    const { data: rpcData, error: rpcError } = await supabase.rpc('search_ideas', {
      p_query: trimmed,
      p_include_archived: scope === 'archived',
    });

    if (!rpcError && Array.isArray(rpcData)) {
      matchedIds = (rpcData as Array<{ idea_id: string }>).map((r) => r.idea_id);
      if (matchedIds.length === 0) {
        return { ideas: [], hasMore: false };
      }
    }
  }

  let dbQuery = supabase
    .from('ideas')
    .select(tagId ? IDEA_SELECT_WITH_TAG_FILTER : IDEA_SELECT)
    .is('deleted_at', null);

  if (scope === 'archived') {
    dbQuery = dbQuery.eq('is_archived', true);
  } else {
    dbQuery = dbQuery.eq('is_archived', false);
  }

  if (scope === 'favourites') {
    dbQuery = dbQuery.eq('is_favourite', true);
  }

  if (categoryId) {
    dbQuery = dbQuery.eq('category_id', categoryId);
  }

  if (tagId) {
    dbQuery = dbQuery.eq('idea_tags.tag_id', tagId);
  }

  if (status) {
    dbQuery = dbQuery.eq('status', status);
  }

  if (matchedIds !== null) {
    dbQuery = dbQuery.in('id', matchedIds);
  } else if (trimmed.length > 0) {
    // Fallback if RPC isn't installed yet
    const safePattern = escapePostgrestIlike(trimmed);
    if (safePattern.length > 0) {
      dbQuery = dbQuery.or(
        `title.ilike.%${safePattern}%,description.ilike.%${safePattern}%,content_text.ilike.%${safePattern}%`
      );
    }
  }

  // Sorting
  if (sortBy === 'created_desc' || (scope === 'recent-added' && sortBy === 'updated_desc')) {
    dbQuery = dbQuery.order('created_at', { ascending: false });
  } else if (sortBy === 'created_asc') {
    dbQuery = dbQuery.order('created_at', { ascending: true });
  } else if (sortBy === 'title_asc') {
    dbQuery = dbQuery.order('title', { ascending: true });
  } else {
    dbQuery = dbQuery.order('updated_at', { ascending: false });
  }

  const from = page * pageSize;
  const to = from + pageSize; // fetch 1 extra to detect hasMore
  dbQuery = dbQuery.range(from, to);

  const { data, error } = await dbQuery;
  if (error) throw new Error(error.message);

  let ideas = ((data ?? []) as RawIdeaRow[]).map(normalizeIdea);

  const hasMore = ideas.length > pageSize;
  if (hasMore) {
    ideas = ideas.slice(0, pageSize);
  }

  return { ideas, hasMore };
}

/**
 * AI Recall Search: lets the user describe a half-remembered idea in natural language.
 * Uses the `ai-recall` Edge Function when deployed; falls back to local multi-keyword fuzzy scoring.
 */
export async function runAiRecallSearch(memoryQuery: string): Promise<AiRecallResponse> {
  const clean = memoryQuery.trim();
  if (!clean) return { matches: [], mode: 'local-fuzzy' };

  const { data, error } = await supabase
    .from('ideas')
    .select(IDEA_SELECT)
    .is('deleted_at', null)
    .order('updated_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  const ideas = ((data ?? []) as RawIdeaRow[]).map(normalizeIdea);
  if (ideas.length === 0) return { matches: [], mode: 'local-fuzzy' };

  const candidates = ideas.map((i) => ({
    id: i.id,
    title: i.title,
    description: i.description,
    category: i.category?.name ?? null,
    tags: (i.tags ?? []).map((t) => t.name),
    excerpt: i.content_text ? i.content_text.slice(0, 280) : null,
  }));

  try {
    const { data: fnData, error: fnError } = await supabase.functions.invoke('ai-recall', {
      body: { query: clean, candidates },
    });

    if (!fnError && fnData && Array.isArray(fnData.matches)) {
      const byId = new Map(ideas.map((i) => [i.id, i]));
      const aiMatches: AiRecallMatch[] = (
        fnData.matches as Array<{ id: string; reason: string }>
      )
        .map((m) => {
          const idea = byId.get(m.id);
          return idea ? { idea, reason: m.reason } : null;
        })
        .filter((m): m is AiRecallMatch => Boolean(m));

      return { matches: aiMatches, mode: 'ai' };
    }
  } catch {
    // Edge function not deployed yet; fall back cleanly to local fuzzy scoring
  }

  // Local multi-word fuzzy fallback
  const terms = clean
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scored = ideas
    .map((idea) => {
      const haystack = [
        idea.title,
        idea.description ?? '',
        idea.content_text ?? '',
        idea.category?.name ?? '',
        ...(idea.tags ?? []).map((t) => t.name),
      ]
        .join(' ')
        .toLowerCase();

      const matchedTerms = terms.filter((term) => haystack.includes(term));
      return { idea, matchedTerms };
    })
    .filter((item) => item.matchedTerms.length > 0)
    .sort((a, b) => b.matchedTerms.length - a.matchedTerms.length)
    .slice(0, 5)
    .map(({ idea, matchedTerms }) => ({
      idea,
      reason: `Matched terms: ${matchedTerms.join(', ')}`,
    }));

  return { matches: scored, mode: 'local-fuzzy' };
}
