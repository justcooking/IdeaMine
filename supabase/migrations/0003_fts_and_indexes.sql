-- Full-Text Search & Performance Indexes

-- Maintain ideas.search_vector automatically
CREATE OR REPLACE FUNCTION public.ideas_update_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.content_text, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ideas_search_vector_trigger
  BEFORE INSERT OR UPDATE OF title, description, content_text
  ON public.ideas
  FOR EACH ROW EXECUTE FUNCTION public.ideas_update_search_vector();

-- GIN index for full-text search
CREATE INDEX ideas_search_vector_gin_idx ON public.ideas USING GIN (search_vector);

-- Core lookup & filtering indexes
CREATE INDEX ideas_user_active_updated_idx
  ON public.ideas (user_id, is_archived, deleted_at, updated_at DESC);

CREATE INDEX ideas_user_created_idx
  ON public.ideas (user_id, created_at DESC);

CREATE INDEX ideas_user_category_idx
  ON public.ideas (user_id, category_id);

CREATE INDEX ideas_user_favourite_idx
  ON public.ideas (user_id, is_favourite) WHERE is_favourite = true;

CREATE INDEX ideas_user_status_idx
  ON public.ideas (user_id, status) WHERE status IS NOT NULL;

CREATE INDEX development_entries_idea_idx ON public.development_entries (idea_id, created_at ASC);
CREATE INDEX references_idea_idx ON public."references" (idea_id, created_at DESC);
CREATE INDEX decisions_idea_idx ON public.decisions (idea_id, created_at DESC);
CREATE INDEX attachments_idea_idx ON public.attachments (idea_id, created_at DESC);
CREATE INDEX idea_tags_tag_idx ON public.idea_tags (tag_id);
CREATE INDEX collection_ideas_idea_idx ON public.collection_ideas (idea_id);
CREATE INDEX idea_relationships_a_idx ON public.idea_relationships (idea_a_id);
CREATE INDEX idea_relationships_b_idx ON public.idea_relationships (idea_b_id);
