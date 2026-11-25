-- Storage Bucket, Storage RLS, and New User Provisioning Trigger

-- 1. Private storage bucket for idea attachments (10 MB per file limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'idea-attachments',
  'idea-attachments',
  false,
  10485760,
  ARRAY[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml',
    'application/pdf', 'text/plain', 'text/markdown', 'application/json',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: users can only access objects inside their own top-level folder ({user_id}/...)
CREATE POLICY "storage_attachments_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'idea-attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_attachments_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'idea-attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "storage_attachments_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'idea-attachments'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Provision profile and 9 default categories on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, color, is_default)
  VALUES
    (NEW.id, 'Software & Applications', '#3b82f6', true),
    (NEW.id, 'Web Development', '#06b6d4', true),
    (NEW.id, 'Artificial Intelligence', '#8b5cf6', true),
    (NEW.id, 'Computer Science', '#6366f1', true),
    (NEW.id, 'Engineering', '#f59e0b', true),
    (NEW.id, 'Research', '#10b981', true),
    (NEW.id, 'Business & Startups', '#ec4899', true),
    (NEW.id, 'Personal Projects', '#14b8a6', true),
    (NEW.id, 'Miscellaneous', '#64748b', true)
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
