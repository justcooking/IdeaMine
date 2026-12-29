import { exportNativeFile, isNativeAndroidApp } from '../lib/nativeBridge';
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

interface TiptapMark {
  type?: string;
  attrs?: Record<string, unknown>;
}

interface TiptapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: TiptapMark[];
  content?: TiptapNode[];
}

function renderInlineMarks(text: string, marks?: TiptapMark[]): string {
  if (!marks || marks.length === 0) return text;

  const has = (type: string) => marks.some((m) => m.type === type);
  let out = text;

  if (has('code')) {
    const fence = out.includes('`') ? '``' : '`';
    out = `${fence}${out}${fence}`;
  }
  if (has('bold')) out = `**${out}**`;
  if (has('italic')) out = `*${out}*`;
  if (has('strike')) out = `~~${out}~~`;
  if (has('underline')) out = `<u>${out}</u>`;

  const linkMark = marks.find((m) => m.type === 'link');
  const href = typeof linkMark?.attrs?.href === 'string' ? linkMark.attrs.href : null;
  if (href) {
    out = `[${out}](${href})`;
  }

  return out;
}

function renderInlineNodes(nodes?: TiptapNode[]): string {
  if (!nodes || nodes.length === 0) return '';
  return nodes
    .map((node) => {
      if (node.type === 'text') {
        return renderInlineMarks(node.text ?? '', node.marks);
      }
      if (node.type === 'hardBreak') {
        return '  \n';
      }
      if (node.content) {
        return renderInlineNodes(node.content);
      }
      return '';
    })
    .join('');
}

function renderListItem(node: TiptapNode, prefix: string, depth: number): string {
  const indent = '  '.repeat(depth);
  const children = node.content ?? [];
  if (children.length === 0) {
    return `${indent}${prefix}`.trimEnd();
  }

  const lines: string[] = [];
  children.forEach((child, idx) => {
    if (
      child.type === 'bulletList' ||
      child.type === 'orderedList' ||
      child.type === 'taskList'
    ) {
      const nested = renderList(child, depth + 1);
      if (nested) {
        if (idx === 0) {
          lines.push(`${indent}${prefix}`.trimEnd());
        }
        lines.push(nested);
      }
      return;
    }

    const rendered = renderBlock(child, depth);
    if (idx === 0) {
      const subLines = rendered.split('\n');
      lines.push(`${indent}${prefix}${subLines[0] ?? ''}`);
      for (let i = 1; i < subLines.length; i++) {
        lines.push(`${indent}  ${subLines[i]}`);
      }
    } else if (rendered) {
      for (const subLine of rendered.split('\n')) {
        lines.push(`${indent}  ${subLine}`);
      }
    }
  });

  return lines.join('\n');
}

function renderList(node: TiptapNode, depth = 0): string {
  const items = node.content ?? [];
  if (items.length === 0) return '';

  if (node.type === 'orderedList') {
    const start = typeof node.attrs?.start === 'number' ? node.attrs.start : 1;
    return items
      .map((item, idx) => renderListItem(item, `${start + idx}. `, depth))
      .join('\n');
  }

  if (node.type === 'taskList') {
    return items
      .map((item) => {
        const checked = item.attrs?.checked === true;
        return renderListItem(item, checked ? '- [x] ' : '- [ ] ', depth);
      })
      .join('\n');
  }

  return items.map((item) => renderListItem(item, '- ', depth)).join('\n');
}

function renderBlock(node: TiptapNode, depth = 0): string {
  switch (node.type) {
    case 'paragraph':
      return renderInlineNodes(node.content);
    case 'heading': {
      const rawLevel = typeof node.attrs?.level === 'number' ? node.attrs.level : 1;
      const level = Math.max(1, Math.min(6, rawLevel));
      return `${'#'.repeat(level)} ${renderInlineNodes(node.content)}`;
    }
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return renderList(node, depth);
    case 'blockquote': {
      const inner = (node.content ?? [])
        .map((child) => renderBlock(child, depth))
        .filter(Boolean)
        .join('\n\n');
      if (!inner) return '';
      return inner
        .split('\n')
        .map((line) => (line ? `> ${line}` : '>'))
        .join('\n');
    }
    case 'codeBlock': {
      const lang = typeof node.attrs?.language === 'string' ? node.attrs.language : '';
      const code = (node.content ?? []).map((c) => c.text ?? '').join('');
      return `\`\`\`${lang}\n${code}\n\`\`\``;
    }
    case 'horizontalRule':
      return '---';
    default:
      if (node.content) {
        return node.content
          .map((child) => renderBlock(child, depth))
          .filter(Boolean)
          .join('\n\n');
      }
      return node.text ?? '';
  }
}

export function tiptapJsonToMarkdown(
  contentJson: Record<string, unknown> | null | undefined
): string {
  if (!contentJson || typeof contentJson !== 'object') return '';
  const root = contentJson as TiptapNode;
  const blocks = (root.content ?? [])
    .map((node) => renderBlock(node, 0))
    .filter((block) => block.trim().length > 0);
  return blocks.join('\n\n').trim();
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const nativeResult = exportNativeFile(filename, content, mimeType);
  if (nativeResult === 'saved') {
    return;
  }
  if (nativeResult === 'failed') {
    throw new Error('Could not save export to Downloads.');
  }
  if (isNativeAndroidApp()) {
    throw new Error('Update the IdeaMine Android app to save exports to Downloads.');
  }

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

  const formattedText =
    (idea.content_json ? tiptapJsonToMarkdown(idea.content_json) : '') ||
    idea.content_text?.trim() ||
    '';

  if (formattedText) {
    lines.push('');
    lines.push('## Text');
    lines.push('');
    lines.push(formattedText);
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
