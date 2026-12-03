import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Compass,
  LayoutGrid,
  Lightbulb,
  List,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useToast } from '../../app/providers';
import { isSupabaseConfigured } from '../../lib/supabase';
import { updateIdea, type IdeaListScope } from '../../services/ideas.service';
import { listCategories, listTags } from '../../services/organisation.service';
import { searchIdeas, type IdeaSortOption } from '../../services/search.service';
import { IDEA_STATUSES, type Category, type Idea, type IdeaStatus, type Tag } from '../../types/domain';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { IdeaCard } from './IdeaCard';
import { AiRecallModal } from '../search/AiRecallModal';

interface IdeasListPageProps {
  scope: IdeaListScope;
  title: string;
  description: string;
}

interface LayoutOutletContext {
  openQuickCapture: () => void;
  refreshCounter: number;
}

const PAGE_SIZE = 24;

export function IdeasListPage({ scope, title, description }: IdeasListPageProps) {
  const { openQuickCapture, refreshCounter } = useOutletContext<LayoutOutletContext>();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryId = searchParams.get('category') || '';
  const tagId = searchParams.get('tag') || '';
  const status = (searchParams.get('status') as IdeaStatus | null) || '';
  const sortBy = (searchParams.get('sort') as IdeaSortOption | null) || 'updated_desc';

  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') || '');

  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [recallOpen, setRecallOpen] = useState(false);

  const [layout, setLayout] = useState<'grid' | 'list'>(() => {
    const saved = localStorage.getItem('ideamine-layout');
    return saved === 'list' ? 'list' : 'grid';
  });

  // Debounce search input (280ms)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadIdeas = useCallback(
    async (targetPage = 0, append = false) => {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const [searchRes, fetchedCategories, fetchedTags] = await Promise.all([
          searchIdeas({
            query: debouncedQuery,
            scope,
            categoryId: categoryId || undefined,
            tagId: tagId || undefined,
            status: status || undefined,
            sortBy,
            page: targetPage,
            pageSize: PAGE_SIZE,
          }),
          append ? Promise.resolve(categories) : listCategories(),
          append ? Promise.resolve(tags) : listTags(),
        ]);

        setIdeas((prev) => (append ? [...prev, ...searchRes.ideas] : searchRes.ideas));
        setHasMore(searchRes.hasMore);
        setPage(targetPage);
        if (!append) {
          setCategories(fetchedCategories);
          setTags(fetchedTags);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load ideas.', 'error');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, debouncedQuery, categoryId, tagId, status, sortBy, showToast]
  );

  useEffect(() => {
    loadIdeas(0, false);
  }, [loadIdeas, refreshCounter]);

  const setFilter = (key: 'category' | 'tag' | 'status' | 'sort', value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSearchParams({});
  };

  const hasFilters = Boolean(categoryId || tagId || status || debouncedQuery.trim());

  const handleLayoutChange = (next: 'grid' | 'list') => {
    setLayout(next);
    localStorage.setItem('ideamine-layout', next);
  };

  const handleToggleFavourite = async (idea: Idea) => {
    const nextValue = !idea.is_favourite;
    setIdeas((prev) =>
      prev
        .map((item) => (item.id === idea.id ? { ...item, is_favourite: nextValue } : item))
        .filter((item) => (scope === 'favourites' ? item.is_favourite : true))
    );

    try {
      await updateIdea(idea.id, { is_favourite: nextValue });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update favourite.', 'error');
      loadIdeas(0, false);
    }
  };

  const emptyMeta = hasFilters
    ? {
        icon: Search,
        title: 'No matching ideas',
        text: 'Try a different keyword, clear your filters, or use Memory Recall',
      }
    : scope === 'favourites'
    ? {
        icon: Star,
        title: 'No favourite ideas yet',
        text: 'Star important ideas to keep them within easy reach here',
      }
    : scope === 'archived'
    ? {
        icon: Archive,
        title: 'No archived ideas',
        text: 'Ideas you archive stay searchable and recoverable anytime',
      }
    : {
        icon: Lightbulb,
        title: 'No ideas captured yet',
        text: 'Never let an interesting idea get lost. Capture your first spark in seconds.',
      };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-editorial text-[28px] leading-[1.15] font-normal text-[#1f1b16] dark:text-[#efe9de]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[#5e554a] dark:text-[#aaa398]">
            {description.replace(/\.$/, '')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-0.5">
            <button
              type="button"
              onClick={() => handleLayoutChange('grid')}
              className={`rounded-md p-1.5 cursor-pointer transition-colors duration-150 ${
                layout === 'grid'
                  ? 'bg-[#efe9df] text-[#1f1b16] dark:bg-[#262421] dark:text-[#efe9de]'
                  : 'text-[#7b7266] hover:text-[#1f1b16] dark:text-[#8a847a] dark:hover:text-[#efe9de]'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => handleLayoutChange('list')}
              className={`rounded-md p-1.5 cursor-pointer transition-colors duration-150 ${
                layout === 'list'
                  ? 'bg-[#efe9df] text-[#1f1b16] dark:bg-[#262421] dark:text-[#efe9de]'
                  : 'text-[#7b7266] hover:text-[#1f1b16] dark:text-[#8a847a] dark:hover:text-[#efe9de]'
              }`}
              aria-label="List view"
            >
              <List className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <Button onClick={openQuickCapture}>
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>New Idea</span>
          </Button>
        </div>
      </div>

      {/* Search, Recall, Sort & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2" data-tour="search-recall">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7b7266] dark:text-[#8a847a]"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search"
              aria-label="Search ideas"
              className="h-10 w-full rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] pl-9 pr-3 text-sm text-[#1f1b16] dark:text-[#efe9de] placeholder:text-[#7b7266] dark:placeholder:text-[#8a847a] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
            />
          </div>
          <Button variant="secondary" className="h-10 shrink-0" onClick={() => setRecallOpen(true)}>
            <Compass className="h-4 w-4" strokeWidth={1.5} />
            <span>Memory Recall</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-tour="filters">
          <select
            value={categoryId}
            onChange={(e) => setFilter('category', e.target.value)}
            aria-label="Filter by category"
            className="h-9 rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-xs font-medium text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={tagId}
            onChange={(e) => setFilter('tag', e.target.value)}
            aria-label="Filter by tag"
            className="h-9 rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-xs font-medium text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
          >
            <option value="">All Tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setFilter('status', e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-xs font-medium text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none"
          >
            <option value="">All Statuses</option>
            {IDEA_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setFilter('sort', e.target.value)}
            aria-label="Sort ideas"
            className="h-9 rounded-lg border border-[rgba(31,27,22,0.1)] dark:border-[rgba(239,233,222,0.1)] bg-[#fdfbf7] dark:bg-[#1c1a18] px-3 text-xs font-medium text-[#1f1b16] dark:text-[#efe9de] focus:border-[#b45309] dark:focus:border-[#d97706] focus:outline-none ml-auto"
          >
            <option value="updated_desc">Recently updated</option>
            <option value="created_desc">Recently created</option>
            <option value="created_asc">Oldest first</option>
            <option value="title_asc">Alphabetical</option>
          </select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div
          className={
            layout === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
          }
        >
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-32 rounded-[14px] border border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] bg-[#efe9df]/50 dark:bg-[#1c1a18]"
            />
          ))}
        </div>
      ) : ideas.length === 0 ? (
        <EmptyState
          icon={emptyMeta.icon}
          title={emptyMeta.title}
          description={emptyMeta.text}
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : scope !== 'archived' ? (
              <Button variant="secondary" onClick={openQuickCapture}>
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                <span>Capture an Idea</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div
            className={
              layout === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'flex flex-col gap-3'
            }
          >
            {ideas.map((idea) => (
              <IdeaCard
                key={idea.id}
                idea={idea}
                layout={layout}
                onToggleFavourite={handleToggleFavourite}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => loadIdeas(page + 1, true)}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}

      <AiRecallModal open={recallOpen} onClose={() => setRecallOpen(false)} />
    </div>
  );
}
