import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { TaskItem, TaskList } from '@tiptap/extension-list';

export interface EditorExtensionsOptions {
  placeholder?: string;
  allowReadOnlyTaskToggle?: boolean;
}

export function createEditorExtensions(options: EditorExtensionsOptions = {}) {
  const { placeholder, allowReadOnlyTaskToggle = false } = options;

  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Underline,
    Link.configure({
      openOnClick: false,
      HTMLAttributes: {
        rel: 'noopener noreferrer',
        target: '_blank',
      },
    }),
    TaskList,
    TaskItem.configure({
      nested: true,
      ...(allowReadOnlyTaskToggle ? { onReadOnlyChecked: () => true } : {}),
    }),
    ...(placeholder ? [Placeholder.configure({ placeholder })] : []),
  ];
}

export interface TaskStats {
  completed: number;
  total: number;
}

export function getTaskStats(contentJson: Record<string, unknown> | null | undefined): TaskStats {
  let completed = 0;
  let total = 0;

  function walk(node: unknown) {
    if (!node || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    if (record.type === 'taskItem') {
      total += 1;
      const attrs = record.attrs as Record<string, unknown> | undefined;
      if (attrs?.checked === true) {
        completed += 1;
      }
    }
    if (Array.isArray(record.content)) {
      for (const child of record.content) {
        walk(child);
      }
    }
  }

  walk(contentJson);
  return { completed, total };
}

export function plainTextToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return `<p>${escaped.replace(/\n/g, '</p><p>')}</p>`;
}
