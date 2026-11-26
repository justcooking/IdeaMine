import React from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { Idea } from '../../types/domain';
import { cn, formatRelativeDate } from '../../lib/utils';
import { Badge, StatusBadge } from '../../components/ui/Badge';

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

  return (
    <Link
      to={`/ideas/${idea.id}`}
      className={cn(
        'group relative flex rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 transition-all hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-sm',
        layout === 'grid' ? 'flex-col justify-between gap-4' : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
            {idea.title}
          </h3>
          <button
            type="button"
            onClick={handleFavClick}
            className={cn(
              'shrink-0 rounded-lg p-1.5 transition-colors cursor-pointer',
              idea.is_favourite
                ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                : 'text-zinc-300 hover:text-zinc-500 dark:text-zinc-600 dark:hover:text-zinc-400'
            )}
            aria-label={idea.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Star className={cn('h-4 w-4', idea.is_favourite && 'fill-current')} />
          </button>
        </div>

        {excerpt && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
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
        {idea.tags &&
          idea.tags.slice(0, 3).map((tag) => (
            <span
              key={tag.id}
              className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
            >
              #{tag.name}
            </span>
          ))}
        {idea.tags && idea.tags.length > 3 && (
          <span className="text-[11px] text-zinc-400">+{idea.tags.length - 3}</span>
        )}
        <span className="text-xs text-zinc-400 dark:text-zinc-500 ml-auto sm:ml-1">
          {formatRelativeDate(idea.updated_at)}
        </span>
      </div>
    </Link>
  );
}
