import React from 'react';
import { Link } from 'react-router-dom';
import { CheckSquare, Star } from 'lucide-react';
import type { Idea } from '../../types/domain';
import { cn, formatRelativeDate } from '../../lib/utils';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { getTaskStats } from '../../components/editor/tiptapConfig';

interface IdeaCardProps {
  idea: Idea;
  layout: 'grid' | 'list';
  onToggleFavourite: (idea: Idea) => void;
}

export function IdeaCard({ idea, layout, onToggleFavourite }: IdeaCardProps) {
  const handleFavClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavourite(idea);
  };

  const excerpt = idea.description || idea.content_text;
  const taskStats = getTaskStats(idea.content_json);

  return (
    <Link
      to={`/ideas/${idea.id}`}
      className={cn(
        'group relative flex rounded-[18px] border border-hairline bg-card p-5 shadow-[0_2px_10px_rgba(22,21,38,0.04)] dark:shadow-none transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-accent/35 hover:shadow-[0_6px_20px_rgba(91,76,230,0.07)] dark:hover:bg-[#1c1c20] dark:hover:border-white/15 dark:hover:shadow-none',
        layout === 'grid'
          ? 'flex-col justify-between gap-4'
          : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-editorial text-lg font-medium leading-snug text-ink group-hover:text-accent transition-colors duration-150 line-clamp-2">
            {idea.title}
          </h3>
          <button
            type="button"
            onClick={handleFavClick}
            className={cn(
              'shrink-0 rounded-lg p-1.5 transition-colors duration-150 cursor-pointer',
              idea.is_favourite
                ? 'text-accent hover:bg-accent-soft'
                : 'text-ink-muted/60 hover:text-ink-secondary hover:bg-raised'
            )}
            aria-label={idea.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Star
              className={cn('h-4 w-4', idea.is_favourite && 'fill-current')}
              strokeWidth={1.5}
            />
          </button>
        </div>

        {excerpt && (
          <p className="text-sm text-ink-secondary line-clamp-2 leading-relaxed">
            {excerpt}
          </p>
        )}
      </div>

      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5',
          layout === 'grid' ? 'pt-1' : 'sm:shrink-0 sm:justify-end'
        )}
      >
        {idea.category && (
          <Badge colorDot={idea.category.color}>{idea.category.name}</Badge>
        )}
        {idea.status && <StatusBadge status={idea.status} />}
        {taskStats.total > 0 && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono-meta text-[11px] font-medium',
              taskStats.completed === taskStats.total
                ? 'bg-accent-soft text-accent'
                : 'bg-raised text-ink-secondary'
            )}
            title={`${taskStats.completed} of ${taskStats.total} tasks completed`}
          >
            <CheckSquare className="h-3 w-3" strokeWidth={1.75} />
            <span>
              {taskStats.completed}/{taskStats.total}
            </span>
          </span>
        )}
        {idea.tags &&
          idea.tags.slice(0, 3).map((tag) => (
            <span
              key={tag.id}
              className="rounded-lg bg-raised px-2 py-0.5 text-xs text-ink-secondary"
            >
              #{tag.name}
            </span>
          ))}
        {idea.tags && idea.tags.length > 3 && (
          <span className="font-mono-meta text-[11px] text-ink-muted">
            +{idea.tags.length - 3}
          </span>
        )}
        <span className="font-mono-meta text-[11px] text-ink-muted ml-auto sm:ml-1">
          {formatRelativeDate(idea.updated_at)}
        </span>
      </div>
    </Link>
  );
}
