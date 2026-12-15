import { supabase } from '../lib/supabase';
import type { Category, Collection, Idea, IdeaStatus, Tag } from '../types/domain';

export type IdeaListScope =
  | 'all'
  | 'recent-added'
  | 'recent-updated'
  | 'favourites'
  | 'archived';

export interface IdeaListFilters {
  categoryId?: string;
  tagId?: string;
  status?: IdeaStatus;
}

export interface CreateIdeaInput {
  title: string;
  description?: string | null;
  content_json?: Record<string, unknown> | null;
  content_text?: string | null;
  category_id?: string | null;
  status?: IdeaStatus | null;
  is_favourite?: boolean;
}

export interface UpdateIdeaInput {
  title?: string;
  description?: string | null;
  content_json?: Record<string, unknown> | null;
  content_text?: string | null;
  category_id?: string | null;
  status?: IdeaStatus | null;
  is_favourite?: boolean;
  is_archived?: boolean;
  deleted_at?: string | null;
}

const IDEA_SELECT =
  '*, category:categories(*), idea_tags(tag:tags(*)), collection_ideas(collection:collections(*))';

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

export async function listIdeas(
  scope: IdeaListScope = 'all',
  filters: IdeaListFilters = {}
): Promise<Idea[]> {
  let query = supabase
    .from('ideas')
    .select(IDEA_SELECT)
    .is('deleted_at', null);

  if (scope === 'archived') {
    query = query.eq('is_archived', true);
  } else {
    query = query.eq('is_archived', false);
  }

  if (scope === 'favourites') {
    query = query.eq('is_favourite', true);
  }

  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId);
  }

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  if (scope === 'recent-added') {
    query = query.order('created_at', { ascending: false });
  } else {
    query = query.order('updated_at', { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let ideas = ((data ?? []) as RawIdeaRow[]).map(normalizeIdea);

  if (filters.tagId) {
    ideas = ideas.filter((idea) => idea.tags?.some((t) => t.id === filters.tagId));
  }

  return ideas;
}

export async function getIdeaById(id: string): Promise<Idea | null> {
  const { data, error } = await supabase
    .from('ideas')
    .select(IDEA_SELECT)
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return normalizeIdea(data as RawIdeaRow);
}

export async function createIdea(userId: string, input: CreateIdeaInput): Promise<Idea> {
  const trimmedTitle = input.title.trim();
  if (!trimmedTitle) {
    throw new Error('Idea title is required.');
  }

  const { data, error } = await supabase
    .from('ideas')
    .insert({
      user_id: userId,
      title: trimmedTitle,
      description: input.description?.trim() || null,
      content_json: input.content_json ?? null,
      content_text: input.content_text ?? null,
      category_id: input.category_id || null,
      status: input.status || null,
      is_favourite: input.is_favourite ?? false,
    })
    .select(IDEA_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return normalizeIdea(data as RawIdeaRow);
}

export async function updateIdea(id: string, input: UpdateIdeaInput): Promise<Idea> {
  const payload: Record<string, unknown> = {};
  if (input.title !== undefined) {
    const trimmed = input.title.trim();
    if (!trimmed) throw new Error('Idea title cannot be empty.');
    payload.title = trimmed;
  }
  if (input.description !== undefined) payload.description = input.description?.trim() || null;
  if (input.content_json !== undefined) payload.content_json = input.content_json;
  if (input.content_text !== undefined) payload.content_text = input.content_text;
  if (input.category_id !== undefined) payload.category_id = input.category_id || null;
  if (input.status !== undefined) payload.status = input.status || null;
  if (input.is_favourite !== undefined) payload.is_favourite = input.is_favourite;
  if (input.is_archived !== undefined) payload.is_archived = input.is_archived;
  if (input.deleted_at !== undefined) payload.deleted_at = input.deleted_at;

  const { data, error } = await supabase
    .from('ideas')
    .update(payload)
    .eq('id', id)
    .select(IDEA_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return normalizeIdea(data as RawIdeaRow);
}

export async function softDeleteIdea(id: string): Promise<void> {
  const { error } = await supabase
    .from('ideas')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

async function deleteStorageFilesForIdeas(ideaIds: string[]): Promise<void> {
  if (ideaIds.length === 0) return;

  const { data, error } = await supabase
    .from('attachments')
    .select('file_path')
    .in('idea_id', ideaIds);

  if (error) throw new Error(error.message);

  const paths = (data ?? [])
    .map((row: { file_path: string }) => row.file_path)
    .filter(Boolean);

  if (paths.length === 0) return;

  const { error: storageError } = await supabase.storage
    .from('idea-attachments')
    .remove(paths);

  if (storageError) {
    throw new Error(`Failed to remove attachment files: ${storageError.message}`);
  }
}

export async function permanentlyDeleteIdea(id: string): Promise<void> {
  await deleteStorageFilesForIdeas([id]);
  const { error } = await supabase.from('ideas').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listTrashIdeas(): Promise<Idea[]> {
  const { data, error } = await supabase
    .from('ideas')
    .select(IDEA_SELECT)
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as RawIdeaRow[]).map(normalizeIdea);
}

export async function restoreFromTrash(id: string): Promise<void> {
  const { error } = await supabase
    .from('ideas')
    .update({ deleted_at: null })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function emptyTrash(userId: string): Promise<void> {
  const { data: trashedIdeas, error: fetchError } = await supabase
    .from('ideas')
    .select('id')
    .eq('user_id', userId)
    .not('deleted_at', 'is', null);

  if (fetchError) throw new Error(fetchError.message);

  const ideaIds = (trashedIdeas ?? []).map((row: { id: string }) => row.id);
  await deleteStorageFilesForIdeas(ideaIds);

  const { error } = await supabase
    .from('ideas')
    .delete()
    .eq('user_id', userId)
    .not('deleted_at', 'is', null);

  if (error) throw new Error(error.message);
}

export async function listRediscoverIdeas(limit = 12): Promise<Idea[]> {
  const { data, error } = await supabase
    .from('ideas')
    .select(IDEA_SELECT)
    .is('deleted_at', null)
    .eq('is_archived', false)
    .order('updated_at', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return ((data ?? []) as RawIdeaRow[]).map(normalizeIdea);
}

export type { Category };
