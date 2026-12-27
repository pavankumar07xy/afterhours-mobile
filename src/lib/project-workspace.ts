import { fetchClientProject, type ClientProject } from "./client-projects";
import { supabase } from "./supabase";

export type ProjectMilestoneStatus =
  | "upcoming"
  | "in_progress"
  | "completed";

export type ProjectMilestone = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: ProjectMilestoneStatus;
  position: number;
};

export type ClientProjectWorkspace = {
  project: ClientProject;
  milestones: ProjectMilestone[];
  deliverables: ProjectDeliverable[];
};

export type ProjectDeliverable = {
  id: string;
  file_name: string;
  storage_path: string;
};

export async function loadProjectWorkspace(projectId: string) {
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error("Please sign in.");

  const project = await supabase
    .from("client_projects")
    .select("id")
    .eq("id", projectId)
    .eq("client_id", auth.user.id)
    .maybeSingle();

  if (project.error) throw project.error;
  if (!project.data) throw new Error("Project unavailable.");

  const [milestones, deliverables] = await Promise.all([
    supabase
      .from("project_milestones")
      .select("id,project_id,title,description,status,position")
      .eq("project_id", projectId)
      .order("position", { ascending: true }),
    supabase
      .from("project_deliverables")
      .select("id,file_name,storage_path")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
  ]);

  if (milestones.error) throw milestones.error;
  if (deliverables.error) throw deliverables.error;

  return {
    milestones: (milestones.data ?? []) as ProjectMilestone[],
    deliverables: (deliverables.data ?? []) as ProjectDeliverable[],
  };
}

export async function getDeliverableUrl(path: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.storage
    .from("project-deliverables")
    .createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function fetchClientProjectWorkspace(
  projectId: string,
): Promise<ClientProjectWorkspace | null> {
  const project = await fetchClientProject(projectId);
  if (!project) return null;
  if (!supabase) throw new Error("Supabase is not configured.");

  const workspace = await loadProjectWorkspace(project.id);

  return {
    project,
    ...workspace,
  };
}
