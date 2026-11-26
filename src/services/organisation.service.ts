import { supabase } from '../lib/supabase';
import type { Category, Collection, Idea, Tag } from '../types/domain';

/* -------------------------------------------------------------------------- */
/*                                 Categories                                 */
/* -------------------------------------------------------------------------- */

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategory(
  userId: string,
  name: string,
  color = '#3b82f6'
): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ user_id: userId, name: name.trim(), color, is_default: false })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function updateCategory(
  id: string,
  patch: { name?: string; color?: string | null }
): Promise<Category> {
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.color !== undefined) payload.color = patch.color;

  const { data, error } = await supabase
    .from('categories')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  // ideas.category_id uses ON DELETE SET NULL, so ideas are preserved
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/* -------------------------------------------------------------------------- */
/*                                    Tags                                    */
/* -------------------------------------------------------------------------- */

export async function listTags(): Promise<Tag[]> {
  const { data, error } = await supabase
    .from('tags')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Tag[];
}

export async function createTag(userId: string, name: string): Promise<Tag> {
  const clean = name.trim();
  const { data, error } = await supabase
    .from('tags')
    .insert({ user_id: userId, name: clean })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Tag;
}

export async function deleteTag(id: string): Promise<void> {
  const { error } = await supabase.from('tags').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function addTagToIdea(
  userId: string,
  ideaId: string,
  tagId: string
): Promise<void> {
  const { error } = await supabase
    .from('idea_tags')
    .upsert({ user_id: userId, idea_id: ideaId, tag_id: tagId }, { onConflict: 'idea_id,tag_id' });

  if (error) throw new Error(error.message);
}

export async function removeTagFromIdea(ideaId: string, tagId: string): Promise<void> {
  const { error } = await supabase
    .from('idea_tags')
    .delete()
    .eq('idea_id', ideaId)
    .eq('tag_id', tagId);

  if (error) throw new Error(error.message);
}

/* -------------------------------------------------------------------------- */
/*                                 Collections                                */
/* -------------------------------------------------------------------------- */

export async function listCollections(): Promise<Collection[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Collection[];
}

export async function getCollectionById(id: string): Promise<Collection | null> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Collection | null;
}

export async function createCollection(
  userId: string,
  name: string,
  description?: string | null
): Promise<Collection> {
  const { data, error } = await supabase
    .from('collections')
    .insert({
      user_id: userId,
      name: name.trim(),
      description: description?.trim() || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Collection;
}

export async function updateCollection(
  id: string,
  patch: { name?: string; description?: string | null }
): Promise<Collection> {
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.description !== undefined) payload.description = patch.description?.trim() || null;

  const { data, error } = await supabase
    .from('collections')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Collection;
}

export async function deleteCollection(id: string): Promise<void> {
  const { error } = await supabase.from('collections').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function listCollectionIdeas(collectionId: string): Promise<Idea[]> {
  const { data, error } = await supabase
    .from('collection_ideas')
    .select('idea:ideas(*, category:categories(*), idea_tags(tag:tags(*)))')
    .eq('collection_id', collectionId);

  if (error) throw new Error(error.message);

  type RawJoinRow = {
    idea: (Record<string, unknown> & { idea_tags?: Array<{ tag: Tag | null }> }) | null;
  };
  const rows = (data ?? []) as unknown as RawJoinRow[];
  return rows
    .map((r) => r.idea)
    .filter(
      (i): i is Record<string, unknown> & { idea_tags?: Array<{ tag: Tag | null }> } =>
        i !== null && i.deleted_at === null
    )
    .map((raw) => {
      const { idea_tags, ...rest } = raw;
      return {
        ...(rest as unknown as Idea),
        tags: (idea_tags ?? []).map((t) => t.tag).filter((t): t is Tag => Boolean(t)),
      };
    });
}

export async function addIdeaToCollection(
  userId: string,
  collectionId: string,
  ideaId: string
): Promise<void> {
  const { error } = await supabase
    .from('collection_ideas')
    .upsert(
      { user_id: userId, collection_id: collectionId, idea_id: ideaId },
      { onConflict: 'collection_id,idea_id' }
    );

  if (error) throw new Error(error.message);
}

export async function removeIdeaFromCollection(
  collectionId: string,
  ideaId: string
): Promise<void> {
  const { error } = await supabase
    .from('collection_ideas')
    .delete()
    .eq('collection_id', collectionId)
    .eq('idea_id', ideaId);

  if (error) throw new Error(error.message);
}
