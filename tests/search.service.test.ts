import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockInvoke = vi.fn();
const mockRpc = vi.fn();
const mockFrom = vi.fn();

vi.mock('../src/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => mockInvoke(...args) },
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
  },
  isSupabaseConfigured: true,
}));

import { runAiRecallSearch } from '../src/services/search.service';

const sampleRows = [
  {
    id: 'idea-1',
    user_id: 'u1',
    category_id: null,
    title: 'Spaced Repetition Audio Engine',
    description: 'Offline audio flashcards for language learning',
    content_json: null,
    content_text: 'Uses IndexedDB and SM-2 intervals',
    status: null,
    is_favourite: false,
    is_archived: false,
    deleted_at: null,
    created_at: '2026-10-01T00:00:00Z',
    updated_at: '2026-10-01T00:00:00Z',
    category: { id: 'c1', name: 'Tech', color: '#7c69ef' },
    idea_tags: [{ tag: { id: 't1', name: 'audio' } }],
    collection_ideas: [],
  },
  {
    id: 'idea-2',
    user_id: 'u1',
    category_id: null,
    title: 'Weekend Kerala Bike Route Map',
    description: 'Scenic Western Ghats rides',
    content_json: null,
    content_text: 'NH-66 and Wayanad ghat sections',
    status: null,
    is_favourite: false,
    is_archived: false,
    deleted_at: null,
    created_at: '2026-10-02T00:00:00Z',
    updated_at: '2026-10-02T00:00:00Z',
    category: { id: 'c2', name: 'Personal', color: '#10b981' },
    idea_tags: [],
    collection_ideas: [],
  },
];

describe('runAiRecallSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty matches for blank input without querying', async () => {
    const res = await runAiRecallSearch('   ');
    expect(res).toEqual({ matches: [], mode: 'local-fuzzy' });
    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it('falls back to local fuzzy scoring when ai-recall Edge Function is unavailable', async () => {
    mockInvoke.mockRejectedValue(new Error('Function not deployed'));
    mockRpc.mockResolvedValue({ data: [{ idea_id: 'idea-1' }], error: null });

    const limitMock = vi.fn().mockResolvedValue({ data: sampleRows, error: null });
    const orderMock = vi.fn().mockReturnValue({ limit: limitMock });
    const isMock = vi.fn().mockReturnValue({ order: orderMock });
    const selectMock = vi.fn().mockReturnValue({ is: isMock });
    mockFrom.mockReturnValue({ select: selectMock });

    const res = await runAiRecallSearch('offline audio flashcards');

    expect(res.mode).toBe('local-fuzzy');
    expect(res.matches).toHaveLength(1);
    expect(res.matches[0].idea.id).toBe('idea-1');
    expect(res.matches[0].reason).toContain('audio');
  });
});
