import { useMemo } from 'react';
import { generateHTML } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import DOMPurify from 'dompurify';

interface RichTextViewerProps {
  contentJson: Record<string, unknown> | null;
  contentText: string | null;
}

export function RichTextViewer({ contentJson, contentText }: RichTextViewerProps) {
  const sanitizedHtml = useMemo(() => {
    if (!contentJson) return null;
    try {
      const rawHtml = generateHTML(contentJson, [
        StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
        Underline,
        Link.configure({
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        }),
      ]);
      return DOMPurify.sanitize(rawHtml, {
        ADD_ATTR: ['target', 'rel'],
      });
    } catch {
      return null;
    }
  }, [contentJson]);

  if (sanitizedHtml) {
    return (
      <div
        className="tiptap-content text-sm leading-relaxed text-zinc-800 dark:text-zinc-200"
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
      />
    );
  }

  if (contentText) {
    return (
      <div className="text-sm leading-relaxed whitespace-pre-wrap text-zinc-800 dark:text-zinc-200">
        {contentText}
      </div>
    );
  }

  return null;
}
