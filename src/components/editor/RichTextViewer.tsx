import { useEffect, useRef } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { createEditorExtensions } from './tiptapConfig';

interface RichTextViewerProps {
  contentJson: Record<string, unknown> | null;
  contentText: string | null;
  onTaskToggle?: (json: Record<string, unknown>, text: string) => void;
}

export function RichTextViewer({
  contentJson,
  contentText,
  onTaskToggle,
}: RichTextViewerProps) {
  const onTaskToggleRef = useRef(onTaskToggle);
  const syncingRef = useRef(false);

  useEffect(() => {
    onTaskToggleRef.current = onTaskToggle;
  }, [onTaskToggle]);

  const editor = useEditor({
    editable: false,
    extensions: createEditorExtensions({
      allowReadOnlyTaskToggle: Boolean(onTaskToggle),
    }),
    content: contentJson ?? '',
    onUpdate: ({ editor: ed }) => {
      if (syncingRef.current) return;
      onTaskToggleRef.current?.(ed.getJSON() as Record<string, unknown>, ed.getText());
    },
  });

  useEffect(() => {
    if (!editor || !contentJson) return;
    const current = JSON.stringify(editor.getJSON());
    const incoming = JSON.stringify(contentJson);
    if (current !== incoming) {
      syncingRef.current = true;
      editor.commands.setContent(contentJson);
      syncingRef.current = false;
    }
  }, [editor, contentJson]);

  if (contentJson) {
    if (!editor) return null;
    return (
      <EditorContent
        editor={editor}
        className="tiptap-content text-sm leading-relaxed text-ink"
      />
    );
  }

  if (contentText) {
    return (
      <div className="text-sm leading-relaxed whitespace-pre-wrap text-ink">
        {contentText}
      </div>
    );
  }

  return null;
}
