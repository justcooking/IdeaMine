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
}: IdeaContentCardProps) {
  return (
    <article className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 sm:p-8 space-y-6">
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
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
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
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => onStatusChange(e.target.value as IdeaStatus | '')}
                className="h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none"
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
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="Short 1-2 line summary of the idea..."
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 text-sm text-zinc-900 dark:text-zinc-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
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
          <header className="space-y-3 border-b border-zinc-100 dark:border-zinc-800 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              {idea.category && (
                <Badge colorDot={idea.category.color}>{idea.category.name}</Badge>
              )}
              {idea.status && <StatusBadge status={idea.status} />}
              {idea.is_archived && <Badge>Archived</Badge>}
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#1f1b16] dark:text-[#efe9de]">
              {idea.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 font-mono-meta text-xs text-[#7b7266] dark:text-[#8a847a]">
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

          <section className="space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#7b7266] dark:text-[#8a847a]">
                Description
              </p>
              {idea.description ? (
                <div className="rounded-[12px] bg-[#efe9df]/60 dark:bg-[#262421]/70 p-4 text-sm text-[#1f1b16] dark:text-[#efe9de] leading-relaxed whitespace-pre-wrap">
                  {idea.description}
                </div>
              ) : (
                <p className="text-sm text-[#7b7266] dark:text-[#8a847a]">
                  No description added yet
                </p>
              )}
            </div>

            {(idea.content_json || idea.content_text) && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#7b7266] dark:text-[#8a847a]">
                  Text
                </p>
                <RichTextViewer
                  contentJson={idea.content_json}
                  contentText={idea.content_text}
                />
              </div>
            )}
          </section>
        </>
      )}
    </article>
  );
}
