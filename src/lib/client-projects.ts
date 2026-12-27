import { supabase } from "./supabase";

export const PROJECT_STAGES = [
  { key: "planning", label: "Planning" },
  { key: "in_progress", label: "In Progress" },
  { key: "review", label: "Review" },
  { key: "completed", label: "Completed" },
] as const;

export type ProjectStatus = (typeof PROJECT_STAGES)[number]["key"];

export type ClientProject = {
  id: string;
  client_id: string | null;
  title: string;
  description: string;
  status: ProjectStatus;
  created_at: string;
};

export function getProjectStage(status: ProjectStatus) {
  const index = PROJECT_STAGES.findIndex(stage => stage.key === status);
  return index >= 0 ? index + 1 : 0;
}

export function getProjectStatusLabel(status: ProjectStatus) {
  return PROJECT_STAGES.find(stage => stage.key === status)?.label ?? "Unknown";
}

export async function fetchClientProjects(): Promise<ClientProject[]> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("Please sign in to view your projects.");
  const { data, error } = await supabase.from("client_projects")
    .select("id, client_id, title, description, status, created_at")
    .eq("client_id", authData.user.id).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ClientProject[];
}

export async function fetchClientProject(id: string): Promise<ClientProject | null> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("Please sign in to view this project.");
  const { data, error } = await supabase.from("client_projects")
    .select("id, client_id, title, description, status, created_at")
    .eq("id", id).eq("client_id", authData.user.id).maybeSingle();
  if (error) throw error;
  return data as ClientProject | null;
}
