-- Project milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL
    REFERENCES public.client_projects(id) ON DELETE CASCADE,
  title text NOT NULL
    CHECK (char_length(trim(title)) BETWEEN 2 AND 150),
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'upcoming'
    CHECK (status IN ('upcoming','in_progress','completed')),
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_milestones_project
ON public.project_milestones(project_id, position);

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.project_milestones TO authenticated;

DROP POLICY IF EXISTS "Read assigned milestones"
ON public.project_milestones;

CREATE POLICY "Read assigned milestones"
ON public.project_milestones
FOR SELECT TO authenticated
USING (
  (SELECT public.is_afterhours_admin())
  OR EXISTS (
    SELECT 1 FROM public.client_projects p
    WHERE p.id = project_id
      AND p.client_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Admins create milestones"
ON public.project_milestones;

CREATE POLICY "Admins create milestones"
ON public.project_milestones
FOR INSERT TO authenticated
WITH CHECK ((SELECT public.is_afterhours_admin()));

DROP POLICY IF EXISTS "Admins update milestones"
ON public.project_milestones;

CREATE POLICY "Admins update milestones"
ON public.project_milestones
FOR UPDATE TO authenticated
USING ((SELECT public.is_afterhours_admin()))
WITH CHECK ((SELECT public.is_afterhours_admin()));

DROP POLICY IF EXISTS "Admins delete milestones"
ON public.project_milestones;

CREATE POLICY "Admins delete milestones"
ON public.project_milestones
FOR DELETE TO authenticated
USING ((SELECT public.is_afterhours_admin()));

-- Metadata for files shared with clients
CREATE TABLE IF NOT EXISTS public.project_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL
    REFERENCES public.client_projects(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT deliverable_path_matches_project
    CHECK (split_part(storage_path, '/', 1) = project_id::text)
);

CREATE INDEX IF NOT EXISTS idx_deliverables_project
ON public.project_deliverables(project_id);

ALTER TABLE public.project_deliverables ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE
ON public.project_deliverables TO authenticated;

DROP POLICY IF EXISTS "Read assigned deliverables"
ON public.project_deliverables;

CREATE POLICY "Read assigned deliverables"
ON public.project_deliverables
FOR SELECT TO authenticated
USING (
  (SELECT public.is_afterhours_admin())
  OR EXISTS (
    SELECT 1 FROM public.client_projects p
    WHERE p.id = project_id
      AND p.client_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Admins add deliverables"
ON public.project_deliverables;

CREATE POLICY "Admins add deliverables"
ON public.project_deliverables
FOR INSERT TO authenticated
WITH CHECK ((SELECT public.is_afterhours_admin()));

DROP POLICY IF EXISTS "Admins delete deliverables"
ON public.project_deliverables;

CREATE POLICY "Admins delete deliverables"
ON public.project_deliverables
FOR DELETE TO authenticated
USING ((SELECT public.is_afterhours_admin()));

-- Private Storage bucket: not publicly accessible
INSERT INTO storage.buckets (id, name, public)
VALUES ('project-deliverables', 'project-deliverables', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Clients can read only files under their assigned project.
DROP POLICY IF EXISTS "Read assigned project files"
ON storage.objects;

CREATE POLICY "Read assigned project files"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'project-deliverables'
  AND (
    (SELECT public.is_afterhours_admin())
    OR EXISTS (
      SELECT 1 FROM public.client_projects p
      WHERE p.id::text = split_part(name, '/', 1)
        AND p.client_id = (SELECT auth.uid())
    )
  )
);

-- Only administrators upload new files.
DROP POLICY IF EXISTS "Admins upload project files"
ON storage.objects;

CREATE POLICY "Admins upload project files"
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'project-deliverables'
  AND (SELECT public.is_afterhours_admin())
  AND EXISTS (
    SELECT 1 FROM public.client_projects p
    WHERE p.id::text = split_part(name, '/', 1)
  )
);

-- Only administrators delete files.
DROP POLICY IF EXISTS "Admins delete project files"
ON storage.objects;

CREATE POLICY "Admins delete project files"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'project-deliverables'
  AND (SELECT public.is_afterhours_admin())
);
