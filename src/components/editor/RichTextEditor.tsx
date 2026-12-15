import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Check,
  Code,
  Code2,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Underline as UnderlineIcon,
  Unlink,
  X,
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface RichTextEditorProps {
  initialJson: Record<string, unknown> | null;
  initialText?: string | null;
  onChange: (json: Record<string, unknown>, text: string) => void;
  placeholder?: string;
}

interface ToolbarBtnProps {
  active?: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}

function ToolbarBtn({ active, onClick, label, children }: ToolbarBtnProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'rounded-md p-2 sm:p-1.5 transition-colors cursor-pointer',
        active
          ? 'bg-raised text-ink'
          : 'text-ink-muted hover:bg-raised/70 hover:text-ink'
      )}
    >
      {children}
    </button>
  );
}

export function RichTextEditor({
  initialJson,
  initialText,
  onChange,
  placeholder = 'Write out your idea, architecture, or notes...',
}: RichTextEditorProps) {
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const linkInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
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
      Placeholder.configure({ placeholder }),
    ],
    content:
      initialJson ??
      (initialText ? `<p>${initialText.replace(/\n/g, '</p><p>')}</p>` : ''),
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getJSON() as Record<string, unknown>, ed.getText());
    },
  });

  useEffect(() => {
    if (linkBarOpen) {
      window.setTimeout(() => {
        linkInputRef.current?.focus();
        linkInputRef.current?.select();
      }, 20);
    }
  }, [linkBarOpen]);

  if (!editor) return null;

  const isLinkActive = editor.isActive('link');

  const toggleLinkBar = () => {
    if (linkBarOpen) {
      setLinkBarOpen(false);
      return;
    }
    const previousUrl = (editor.getAttributes('link').href as string | undefined) ?? '';
    setLinkUrl(previousUrl);
    setLinkBarOpen(true);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkBarOpen(false);
      return;
    }
    const normalized =
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('mailto:')
        ? trimmed
        : `https://${trimmed}`;
    editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run();
    setLinkBarOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkUrl('');
    setLinkBarOpen(false);
  };

  const handleLinkKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyLink();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setLinkBarOpen(false);
      editor.commands.focus();
    }
  };

  return (
    <div className="rounded-xl border border-strong bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-hairline bg-card px-2 py-1.5">
        <ToolbarBtn
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          label="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          label="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-4 w-px bg-hairline" />

        <ToolbarBtn
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
          label="Bold"
        >
          <Bold className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          label="Italic"
        >
          <Italic className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          label="Underline"
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-4 w-px bg-hairline" />

        <ToolbarBtn
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          label="Bullet List"
        >
          <List className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          label="Ordered List"
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          label="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </ToolbarBtn>

        <span className="mx-1 h-4 w-px bg-hairline" />

        <ToolbarBtn
          active={editor.isActive('code')}
          onClick={() => editor.chain().focus().toggleCode().run()}
          label="Inline Code"
        >
          <Code className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          label="Code Block"
        >
          <Code2 className="h-4 w-4" />
        </ToolbarBtn>
        <ToolbarBtn
          active={isLinkActive || linkBarOpen}
          onClick={toggleLinkBar}
          label="Link"
        >
          <Link2 className="h-4 w-4" />
        </ToolbarBtn>
      </div>

      {linkBarOpen && (
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 border-b border-hairline bg-card/60 px-3 py-2">
          <input
            ref={linkInputRef}
            type="text"
            inputMode="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={handleLinkKeyDown}
            placeholder="https://example.com"
            aria-label="Link URL"
            className="h-8 min-w-0 flex-1 rounded-md border border-strong bg-surface px-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={applyLink}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-ink px-2.5 text-xs font-medium text-canvas hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Apply</span>
            </button>
            {isLinkActive && (
              <button
                type="button"
                onClick={removeLink}
                title="Remove link"
                aria-label="Remove link"
                className="inline-flex h-8 items-center justify-center rounded-md border border-strong px-2 text-danger hover:bg-danger/10 transition-colors cursor-pointer"
              >
                <Unlink className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLinkBarOpen(false);
                editor.commands.focus();
              }}
              title="Cancel"
              aria-label="Cancel link edit"
              className="inline-flex h-8 items-center justify-center rounded-md p-1.5 text-ink-muted hover:bg-raised hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <EditorContent
        editor={editor}
        className="tiptap-content p-4 min-h-[200px] text-sm text-ink"
      />
    </div>
  );
}
