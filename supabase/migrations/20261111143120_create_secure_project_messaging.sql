CREATE TABLE IF NOT EXISTS public.project_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_project_messages_thread ON public.project_messages(project_id, created_at);
ALTER TABLE public.project_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_messages FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.project_messages TO authenticated;
DROP POLICY IF EXISTS "Project participants read messages" ON public.project_messages;
CREATE POLICY "Project participants read messages" ON public.project_messages FOR SELECT TO authenticated
USING (
  (SELECT public.is_afterhours_admin())
  OR EXISTS (SELECT 1 FROM public.client_projects p WHERE p.id = project_id AND p.client_id = (SELECT auth.uid()))
);
DROP POLICY IF EXISTS "Project participants send messages" ON public.project_messages;
CREATE POLICY "Project participants send messages" ON public.project_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = (SELECT auth.uid())
  AND (
    (SELECT public.is_afterhours_admin())
    OR EXISTS (SELECT 1 FROM public.client_projects p WHERE p.id = project_id AND p.client_id = (SELECT auth.uid()))
  )
);
CREATE TABLE IF NOT EXISTS public.project_chat_reads (
  project_id uuid NOT NULL REFERENCES public.client_projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, user_id)
);
ALTER TABLE public.project_chat_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.project_chat_reads FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.project_chat_reads TO authenticated;
DROP POLICY IF EXISTS "Participants read own read position" ON public.project_chat_reads;
CREATE POLICY "Participants read own read position" ON public.project_chat_reads FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "Participants insert own read position" ON public.project_chat_reads;
CREATE POLICY "Participants insert own read position" ON public.project_chat_reads FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (
    (SELECT public.is_afterhours_admin())
    OR EXISTS (SELECT 1 FROM public.client_projects p WHERE p.id = project_id AND p.client_id = (SELECT auth.uid()))
  )
);
DROP POLICY IF EXISTS "Participants update own read position" ON public.project_chat_reads;
CREATE POLICY "Participants update own read position" ON public.project_chat_reads FOR UPDATE TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (
    (SELECT public.is_afterhours_admin())
    OR EXISTS (SELECT 1 FROM public.client_projects p WHERE p.id = project_id AND p.client_id = (SELECT auth.uid()))
  )
);
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'project_messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.project_messages;
  END IF;
END $$;
