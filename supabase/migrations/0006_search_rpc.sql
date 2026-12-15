-- Phase 5: Comprehensive Full-Text + Substring Search across ideas, entries, tags, and references
-- Uses SECURITY INVOKER so PostgreSQL RLS enforces user isolation automatically.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION public.search_ideas(
  p_query text,
  p_include_archived boolean DEFAULT false
)
RETURNS TABLE (
  idea_id uuid,
  rank real
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_clean text := trim(coalesce(p_query, ''));
  v_escaped text;
  v_tsquery tsquery;
BEGIN
  IF v_clean = '' THEN
    RETURN;
  END IF;

  v_escaped := regexp_replace(v_clean, '([%_\\])', '\\\1', 'g');
  v_tsquery := websearch_to_tsquery('english', v_clean);

  RETURN QUERY
  SELECT
    i.id AS idea_id,
    GREATEST(
      coalesce(ts_rank(i.search_vector, v_tsquery), 0)::real,
      CASE WHEN i.title ILIKE '%' || v_escaped || '%' ESCAPE '\' THEN 0.8::real ELSE 0::real END,
      CASE WHEN coalesce(i.description, '') ILIKE '%' || v_escaped || '%' ESCAPE '\' THEN 0.5::real ELSE 0::real END
    ) AS rank
  FROM public.ideas i
  WHERE i.deleted_at IS NULL
    AND (p_include_archived OR i.is_archived = false)
    AND (
      i.search_vector @@ v_tsquery
      OR i.title ILIKE '%' || v_escaped || '%' ESCAPE '\'
      OR coalesce(i.description, '') ILIKE '%' || v_escaped || '%' ESCAPE '\'
      OR coalesce(i.content_text, '') ILIKE '%' || v_escaped || '%' ESCAPE '\'
      OR EXISTS (
        SELECT 1 FROM public.development_entries de
        WHERE de.idea_id = i.id
          AND (
            to_tsvector('english', de.content) @@ v_tsquery
            OR de.content ILIKE '%' || v_escaped || '%' ESCAPE '\'
          )
      )
      OR EXISTS (
        SELECT 1 FROM public.idea_tags it
        JOIN public.tags t ON t.id = it.tag_id
        WHERE it.idea_id = i.id
          AND t.name ILIKE '%' || v_escaped || '%' ESCAPE '\'
      )
      OR EXISTS (
        SELECT 1 FROM public."references" r
        WHERE r.idea_id = i.id
          AND (
            r.title ILIKE '%' || v_escaped || '%' ESCAPE '\'
            OR r.url ILIKE '%' || v_escaped || '%' ESCAPE '\'
            OR coalesce(r.description, '') ILIKE '%' || v_escaped || '%' ESCAPE '\'
          )
      )
    )
  ORDER BY rank DESC, i.updated_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_ideas(text, boolean) TO authenticated;
