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
        'group relative flex rounded-[16px] border border-black/8 dark:border-white/9 bg-[#f6f6f5] dark:bg-[#161618] p-5 transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white dark:hover:bg-[#1c1c20] hover:border-black/15 dark:hover:border-white/15',
        layout === 'grid'
          ? 'flex-col justify-between gap-4'
          : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
      )}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-editorial text-lg font-medium leading-snug text-[#141414] dark:text-[#f4f4f2] group-hover:text-[#7c69ef] dark:group-hover:text-[#b4a7ff] transition-colors duration-150 line-clamp-2">
            {idea.title}
          </h3>
          <button
            type="button"
            onClick={handleFavClick}
            className={cn(
              'shrink-0 rounded-lg p-1.5 transition-colors duration-150 cursor-pointer',
              idea.is_favourite
                ? 'text-[#7c69ef] dark:text-[#b4a7ff] hover:bg-[#7c69ef]/10'
                : 'text-[#737373]/50 hover:text-[#525252] dark:text-[#71717a]/50 dark:hover:text-[#a1a1aa]'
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
          <p className="text-sm text-[#5e554a] dark:text-[#aaa398] line-clamp-2 leading-relaxed">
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
              className="rounded-md bg-[#efe9df]/70 dark:bg-[#262421] px-2 py-0.5 text-xs text-[#5e554a] dark:text-[#aaa398]"
            >
              #{tag.name}
            </span>
          ))}
        {idea.tags && idea.tags.length > 3 && (
          <span className="font-mono-meta text-[11px] text-[#7b7266] dark:text-[#8a847a]">
            +{idea.tags.length - 3}
          </span>
        )}
        <span className="font-mono-meta text-[11px] text-[#7b7266] dark:text-[#8a847a] ml-auto sm:ml-1">
          {formatRelativeDate(idea.updated_at)}
        </span>
      </div>
    </Link>
  );
}
