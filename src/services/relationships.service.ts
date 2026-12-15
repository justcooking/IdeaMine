import { supabase } from '../lib/supabase';
import type { Category, IdeaStatus } from '../types/domain';

export interface RelatedIdeaItem {
  relationshipId: string;
  idea: {
    id: string;
    title: string;
    status: IdeaStatus | null;
    category: Pick<Category, 'id' | 'name' | 'color'> | null;
  };
}

export interface GraphNode {
  id: string;
  title: string;
  description: string | null;
  status: IdeaStatus | null;
  is_favourite: boolean;
  category: Pick<Category, 'id' | 'name' | 'color'> | null;
  tags: Array<{ id: string; name: string }>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
}

function canonicalPair(id1: string, id2: string): [string, string] {
  if (id1 === id2) {
    throw new Error('Cannot connect an idea to itself.');
  }
  return id1 < id2 ? [id1, id2] : [id2, id1];
}

export async function listRelatedIdeas(ideaId: string): Promise<RelatedIdeaItem[]> {
  const { data, error } = await supabase
    .from('idea_relationships')
    .select(
      'id, idea_a_id, idea_b_id, idea_a:ideas!idea_relationships_idea_a_id_fkey(id, title, status, deleted_at, category:categories(id, name, color)), idea_b:ideas!idea_relationships_idea_b_id_fkey(id, title, status, deleted_at, category:categories(id, name, color))'
    )
    .or(`idea_a_id.eq.${ideaId},idea_b_id.eq.${ideaId}`);

  if (error) throw new Error(error.message);

  type RawRel = {
    id: string;
    idea_a_id: string;
    idea_b_id: string;
    idea_a: (RelatedIdeaItem['idea'] & { deleted_at: string | null }) | null;
    idea_b: (RelatedIdeaItem['idea'] & { deleted_at: string | null }) | null;
  };

  const rows = (data ?? []) as unknown as RawRel[];
  const results: RelatedIdeaItem[] = [];

  for (const row of rows) {
    const other = row.idea_a_id === ideaId ? row.idea_b : row.idea_a;
    if (other && other.deleted_at === null) {
      results.push({
        relationshipId: row.id,
        idea: {
          id: other.id,
          title: other.title,
          status: other.status,
          category: other.category,
        },
      });
    }
  }

  return results;
}

export async function connectIdeas(
  userId: string,
  ideaId1: string,
  ideaId2: string
): Promise<void> {
  const [idea_a_id, idea_b_id] = canonicalPair(ideaId1, ideaId2);

  const { error } = await supabase
    .from('idea_relationships')
    .upsert(
      { user_id: userId, idea_a_id, idea_b_id },
      { onConflict: 'idea_a_id,idea_b_id' }
    );

  if (error) throw new Error(error.message);
}

export async function disconnectIdeas(relationshipId: string): Promise<void> {
  const { error } = await supabase
    .from('idea_relationships')
    .delete()
    .eq('id', relationshipId);

  if (error) throw new Error(error.message);
}

export async function listGraphData(): Promise<{
  nodes: GraphNode[];
  edges: GraphEdge[];
}> {
  const [ideasRes, relsRes] = await Promise.all([
    supabase
      .from('ideas')
      .select(
        'id, title, description, status, is_favourite, category:categories(id, name, color), idea_tags(tag:tags(id, name))'
      )
      .is('deleted_at', null)
      .eq('is_archived', false),
    supabase.from('idea_relationships').select('id, idea_a_id, idea_b_id'),
  ]);

  if (ideasRes.error) throw new Error(ideasRes.error.message);
  if (relsRes.error) throw new Error(relsRes.error.message);

  type RawGraphIdea = Omit<GraphNode, 'tags'> & {
    idea_tags?: Array<{ tag: { id: string; name: string } | null }>;
  };

  const nodes: GraphNode[] = ((ideasRes.data ?? []) as unknown as RawGraphIdea[]).map(
    ({ idea_tags, ...rest }) => ({
      ...rest,
      tags: (idea_tags ?? [])
        .map((t) => t.tag)
        .filter((t): t is { id: string; name: string } => Boolean(t)),
    })
  );
  const nodeIds = new Set(nodes.map((n) => n.id));

  const edges: GraphEdge[] = ((relsRes.data ?? []) as Array<{
    id: string;
    idea_a_id: string;
    idea_b_id: string;
  }>)
    .filter((r) => nodeIds.has(r.idea_a_id) && nodeIds.has(r.idea_b_id))
    .map((r) => ({ id: r.id, source: r.idea_a_id, target: r.idea_b_id }));

  return { nodes, edges };
}
