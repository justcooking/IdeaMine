import { supabase } from '../lib/supabase';
import type {
  Attachment,
  Category,
  Collection,
  Decision,
  DevelopmentEntry,
  Idea,
  Reference,
  Tag,
} from '../types/domain';
import { listDecisions, listDevelopmentEntries, listReferences } from './evolution.service';
import { listAttachments } from './attachments.service';
import { listRelatedIdeas, type RelatedIdeaItem } from './relationships.service';

export interface IdeaExportBundle {
  exportedAt: string;
  version: '1.0';
  idea: Idea;
  developmentEntries: DevelopmentEntry[];
  references: Reference[];
  decisions: Decision[];
  attachments: Attachment[];
  relatedIdeas: Array<{ id: string; title: string }>;
}

export interface FullVaultExportBundle {
  exportedAt: string;
  version: '1.0';
  categories: Category[];
  tags: Tag[];
  collections: Collection[];
  ideas: Idea[];
  developmentEntries: DevelopmentEntry[];
  references: Reference[];
  decisions: Decision[];
  attachments: Attachment[];
  relationships: Array<{ id: string; idea_a_id: string; idea_b_id: string; created_at: string }>;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'idea'
  );
}

export function serializeIdeaToMarkdown(
  idea: Idea,
  entries: DevelopmentEntry[],
  references: Reference[],
  decisions: Decision[],
  attachments: Attachment[],
  related: Array<{ id: string; title: string }>
): string {
  const lines: string[] = [];
  lines.push(`# ${idea.title}`);
  lines.push('');
  lines.push(`- **Created:** ${idea.created_at}`);
  lines.push(`- **Updated:** ${idea.updated_at}`);
  if (idea.category) lines.push(`- **Category:** ${idea.category.name}`);
  if (idea.status) lines.push(`- **Status:** ${idea.status}`);
  if (idea.is_favourite) lines.push(`- **Favourite:** Yes`);
  if (idea.is_archived) lines.push(`- **Archived:** Yes`);
  if (idea.tags && idea.tags.length > 0) {
    lines.push(`- **Tags:** ${idea.tags.map((t) => `#${t.name}`).join(', ')}`);
  }
  if (idea.collections && idea.collections.length > 0) {
    lines.push(`- **Collections:** ${idea.collections.map((c) => c.name).join(', ')}`);
  }

  if (idea.description) {
    lines.push('');
    lines.push('## Description');
    lines.push('');
    lines.push(idea.description);
  }

  if (idea.content_text) {
    lines.push('');
    lines.push('## Text');
    lines.push('');
    lines.push(idea.content_text);
  }

  if (entries.length > 0) {
    lines.push('');
    lines.push('## Development Log');
    lines.push('');
    for (const entry of entries) {
      lines.push(`### ${new Date(entry.created_at).toISOString()}`);
      lines.push('');
      lines.push(entry.content);
      lines.push('');
    }
  }

  if (decisions.length > 0) {
    lines.push('');
    lines.push('## Decision History');
    lines.push('');
    for (const d of decisions) {
      lines.push(`- **${d.summary}** (${d.created_at})${d.rationale ? ` — ${d.rationale}` : ''}`);
    }
  }

  if (references.length > 0) {
    lines.push('');
    lines.push('## References');
    lines.push('');
    for (const r of references) {
      lines.push(`- [${r.title}](${r.url})${r.description ? ` — ${r.description}` : ''}`);
    }
  }

  if (related.length > 0) {
    lines.push('');
    lines.push('## Connected Ideas');
    lines.push('');
    for (const rel of related) {
      lines.push(`- ${rel.title} (\`${rel.id}\`)`);
    }
  }

  if (attachments.length > 0) {
    lines.push('');
    lines.push('## Attachments');
    lines.push('');
    for (const att of attachments) {
      lines.push(`- ${att.file_name} (${att.mime_type}, ${att.file_size} bytes, path: \`${att.file_path}\`)`);
    }
  }

  lines.push('');
  return lines.join('\n');
}

export async function exportSingleIdea(
  idea: Idea,
  format: 'json' | 'markdown'
): Promise<void> {
  const [entries, references, decisions, attachments, relatedItems] = await Promise.all([
    listDevelopmentEntries(idea.id),
    listReferences(idea.id),
    listDecisions(idea.id),
    listAttachments(idea.id),
    listRelatedIdeas(idea.id),
  ]);

  const related = relatedItems.map((r: RelatedIdeaItem) => ({
    id: r.idea.id,
    title: r.idea.title,
  }));

  const baseName = `ideamine-${slugify(idea.title)}`;

  if (format === 'json') {
    const bundle: IdeaExportBundle = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      idea,
      developmentEntries: entries,
      references,
      decisions,
      attachments,
      relatedIdeas: related,
    };
    triggerFileDownload(
      `${baseName}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  } else {
    const md = serializeIdeaToMarkdown(
      idea,
      entries,
      references,
      decisions,
      attachments,
      related
    );
    triggerFileDownload(`${baseName}.md`, md, 'text/markdown;charset=utf-8');
  }
}

export async function exportFullVault(format: 'json' | 'markdown'): Promise<void> {
  const [
    catsRes,
    tagsRes,
    colsRes,
    ideasRes,
    entriesRes,
    refsRes,
    decsRes,
    attsRes,
    relsRes,
  ] = await Promise.all([
    supabase.from('categories').select('*'),
    supabase.from('tags').select('*'),
    supabase.from('collections').select('*'),
    supabase
      .from('ideas')
      .select('*, category:categories(*), idea_tags(tag:tags(*)), collection_ideas(collection:collections(*))')
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
    supabase.from('development_entries').select('*').order('created_at', { ascending: true }),
    supabase.from('references').select('*').order('created_at', { ascending: false }),
    supabase.from('decisions').select('*').order('created_at', { ascending: false }),
    supabase.from('attachments').select('*').order('created_at', { ascending: false }),
    supabase.from('idea_relationships').select('id, idea_a_id, idea_b_id, created_at'),
  ]);

  for (const res of [catsRes, tagsRes, colsRes, ideasRes, entriesRes, refsRes, decsRes, attsRes, relsRes]) {
    if (res.error) throw new Error(res.error.message);
  }

  const rawIdeas = (ideasRes.data ?? []) as Array<
    Omit<Idea, 'tags' | 'collections'> & {
      idea_tags?: Array<{ tag: Tag | null }>;
      collection_ideas?: Array<{ collection: Collection | null }>;
    }
  >;

  const ideas: Idea[] = rawIdeas.map(({ idea_tags, collection_ideas, ...rest }) => ({
    ...rest,
    tags: (idea_tags ?? []).map((t) => t.tag).filter((t): t is Tag => Boolean(t)),
    collections: (collection_ideas ?? [])
      .map((c) => c.collection)
      .filter((c): c is Collection => Boolean(c)),
  }));

  const entries = (entriesRes.data ?? []) as DevelopmentEntry[];
  const references = (refsRes.data ?? []) as Reference[];
  const decisions = (decsRes.data ?? []) as Decision[];
  const attachments = (attsRes.data ?? []) as Attachment[];
  const relationships = (relsRes.data ?? []) as FullVaultExportBundle['relationships'];

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    const bundle: FullVaultExportBundle = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      categories: (catsRes.data ?? []) as Category[],
      tags: (tagsRes.data ?? []) as Tag[],
      collections: (colsRes.data ?? []) as Collection[],
      ideas,
      developmentEntries: entries,
      references,
      decisions,
      attachments,
      relationships,
    };
    triggerFileDownload(
      `ideamine-vault-${stamp}.json`,
      JSON.stringify(bundle, null, 2),
      'application/json'
    );
  } else {
    const ideaTitleMap = new Map(ideas.map((i) => [i.id, i.title]));
    const sections: string[] = [
      `# IdeaMine Vault Export`,
      `Exported: ${new Date().toISOString()}`,
      `Total Ideas: ${ideas.length}`,
      '',
      '---',
      '',
    ];

    for (const idea of ideas) {
      const ideaEntries = entries.filter((e) => e.idea_id === idea.id);
      const ideaRefs = references.filter((r) => r.idea_id === idea.id);
      const ideaDecs = decisions.filter((d) => d.idea_id === idea.id);
      const ideaAtts = attachments.filter((a) => a.idea_id === idea.id);
      const ideaRels = relationships
        .filter((r) => r.idea_a_id === idea.id || r.idea_b_id === idea.id)
        .map((r) => {
          const otherId = r.idea_a_id === idea.id ? r.idea_b_id : r.idea_a_id;
          return { id: otherId, title: ideaTitleMap.get(otherId) ?? otherId };
        });

      sections.push(
        serializeIdeaToMarkdown(idea, ideaEntries, ideaRefs, ideaDecs, ideaAtts, ideaRels)
      );
      sections.push('---');
      sections.push('');
    }

    triggerFileDownload(
      `ideamine-vault-${stamp}.md`,
      sections.join('\n'),
      'text/markdown;charset=utf-8'
    );
  }
}
