import { supabase } from '../lib/supabase';
import type { Decision, DevelopmentEntry, Reference } from '../types/domain';

/* -------------------------------------------------------------------------- */
/*                             Development Entries                            */
/* -------------------------------------------------------------------------- */

export async function listDevelopmentEntries(ideaId: string): Promise<DevelopmentEntry[]> {
  const { data, error } = await supabase
    .from('development_entries')
    .select('*')
    .eq('idea_id', ideaId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as DevelopmentEntry[];
}

export async function createDevelopmentEntry(
  userId: string,
  ideaId: string,
  content: string
): Promise<DevelopmentEntry> {
  const { data, error } = await supabase
    .from('development_entries')
    .insert({ user_id: userId, idea_id: ideaId, content: content.trim() })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as DevelopmentEntry;
}

export async function updateDevelopmentEntry(
  id: string,
  content: string
): Promise<DevelopmentEntry> {
  const { data, error } = await supabase
    .from('development_entries')
    .update({ content: content.trim() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as DevelopmentEntry;
}

export async function deleteDevelopmentEntry(id: string): Promise<void> {
  const { error } = await supabase.from('development_entries').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/* -------------------------------------------------------------------------- */
/*                                 References                                 */
/* -------------------------------------------------------------------------- */

export async function listReferences(ideaId: string): Promise<Reference[]> {
  const { data, error } = await supabase
    .from('references')
    .select('*')
    .eq('idea_id', ideaId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Reference[];
}

export async function createReference(
  userId: string,
  ideaId: string,
  input: { url: string; title: string; description?: string | null }
): Promise<Reference> {
  const rawUrl = input.url.trim();
  const normalizedUrl =
    rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
      ? rawUrl
      : `https://${rawUrl}`;

  const { data, error } = await supabase
    .from('references')
    .insert({
      user_id: userId,
      idea_id: ideaId,
      url: normalizedUrl,
      title: input.title.trim(),
      description: input.description?.trim() || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Reference;
}

export async function deleteReference(id: string): Promise<void> {
  const { error } = await supabase.from('references').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/* -------------------------------------------------------------------------- */
/*                              Decision History                              */
/* -------------------------------------------------------------------------- */

export async function listDecisions(ideaId: string): Promise<Decision[]> {
  const { data, error } = await supabase
    .from('decisions')
    .select('*')
    .eq('idea_id', ideaId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Decision[];
}

export async function createDecision(
  userId: string,
  ideaId: string,
  input: { summary: string; rationale?: string | null }
): Promise<Decision> {
  const { data, error } = await supabase
    .from('decisions')
    .insert({
      user_id: userId,
      idea_id: ideaId,
      summary: input.summary.trim(),
      rationale: input.rationale?.trim() || null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Decision;
}

export async function deleteDecision(id: string): Promise<void> {
  const { error } = await supabase.from('decisions').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
