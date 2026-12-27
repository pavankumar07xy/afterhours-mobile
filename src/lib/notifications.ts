import { supabase } from "./supabase";

export type AppNotification = {
  id: string;
  user_id: string;
  project_id: string | null;
  type: "message" | "project" | "milestone" | "deliverable";
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
};

function requireSupabase() {
  if (!supabase) throw new Error("Supabase not configured.");
  return supabase;
}

async function getCurrentUserId(client: NonNullable<typeof supabase>) {
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("Please sign in.");

  return data.user.id;
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  const client = requireSupabase();
  const userId = await getCurrentUserId(client);
  const { data, error } = await client
    .from("notifications")
    .select("id,user_id,project_id,type,title,body,is_read,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw error;

  return (data ?? []) as AppNotification[];
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const client = requireSupabase();
  const userId = await getCurrentUserId(client);
  const { count, error } = await client
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<void> {
  const client = requireSupabase();
  const userId = await getCurrentUserId(client);
  const { error } = await client
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function markAllNotificationsRead(): Promise<void> {
  const client = requireSupabase();
  const userId = await getCurrentUserId(client);
  const { error } = await client
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  if (error) throw error;
}
