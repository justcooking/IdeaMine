import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { IDEA_STATUSES, type Category, type Idea, type IdeaStatus } from '../../types/domain';
import { formatFullDate } from '../../lib/utils';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { RichTextEditor } from '../../components/editor/RichTextEditor';
import { RichTextViewer } from '../../components/editor/RichTextViewer';

interface IdeaContentCardProps {
  idea: Idea;
  categories: Category[];
  editing: boolean;
  title: string;
  description: string;
  contentJson: Record<string, unknown> | null;
  contentText: string;
  categoryId: string;
  status: IdeaStatus | '';
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onContentChange: (json: Record<string, unknown>, text: string) => void;
  onCategoryChange: (value: string) => void;
  onStatusChange: (value: IdeaStatus | '') => void;
  onRequestEdit?: () => void;
  onTaskToggle?: (json: Record<string, unknown>, text: string) => void;
}

export function IdeaContentCard({
  idea,
  categories,
  editing,
  title,
  description,
  contentJson,
  contentText,
  categoryId,
  status,
  onTitleChange,
  onDescriptionChange,
  onContentChange,
  onCategoryChange,
  onStatusChange,
  onRequestEdit,
  onTaskToggle,
}: IdeaContentCardProps) {
  const selectClass =
    'h-10 rounded-lg border border-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none';

  const handleReadAreaClick = (e: React.MouseEvent) => {
    if (!onRequestEdit) return;
    if ((e.target as HTMLElement).closest('a, button, input, label, ul[data-type="taskList"]')) {
      return;
    }
    if (window.getSelection()?.toString()) return;
    onRequestEdit();
  };

  return (
    <article className="rounded-[16px] border border-hairline bg-card p-6 sm:p-8 space-y-6">
      {editing ? (
        <div className="space-y-4">
          <Input
            label="Title"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => onCategoryChange(e.target.value)}
                className={selectClass}
              >
                <option value="">Uncategorised</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => onStatusChange(e.target.value as IdeaStatus | '')}
                className={selectClass}
              >
                <option value="">No status</option>
                {IDEA_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-ink-secondary">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="Short 1-2 line summary of the idea..."
              className="w-full rounded-lg border border-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-ink-secondary">
              Text
            </label>
            <RichTextEditor
              initialJson={contentJson}
              initialText={contentText}
              onChange={onContentChange}
            />
          </div>
        </div>
      ) : (
        <>
          <header className="space-y-3 border-b border-hairline pb-5">
            <div className="flex flex-wrap items-center gap-2">
              {idea.category && (
                <Badge colorDot={idea.category.color}>{idea.category.name}</Badge>
              )}
              {idea.status && <StatusBadge status={idea.status} />}
              {idea.is_archived && <Badge>Archived</Badge>}
            </div>

            <h1
              onClick={handleReadAreaClick}
              title={onRequestEdit ? 'Click to edit (E)' : undefined}
              className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-ink cursor-text hover:text-accent/90 transition-colors"
            >
              {idea.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 font-mono-meta text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                Created {formatFullDate(idea.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                Updated {formatFullDate(idea.updated_at)}
              </span>
            </div>
          </header>

          <section
            onClick={handleReadAreaClick}
            title={onRequestEdit ? 'Click to edit (E)' : undefined}
            className="space-y-5 cursor-text"
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-ink-muted">
                Description
              </p>
              {idea.description ? (
                <div className="rounded-[12px] bg-raised/70 p-4 text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {idea.description}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  No description added yet
                </p>
              )}
            </div>

            {(idea.content_json || idea.content_text) && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-ink-muted">
                  Text
                </p>
                <RichTextViewer
                  contentJson={idea.content_json}
                  contentText={idea.content_text}
                  onTaskToggle={onTaskToggle}
                />
              </div>
            )}
          </section>
        </>
      )}
    </article>
  );
}
