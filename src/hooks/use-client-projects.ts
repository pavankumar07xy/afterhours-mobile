import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../lib/supabase';
import { fetchClientProject, fetchClientProjects, type ClientProject } from '../lib/client-projects';

export function useClientProjects(projectId?: string) {
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState('');
  const refreshRef = useRef<() => void>(() => {});

  useFocusEffect(useCallback(() => {
    let active = true;
    let request = 0;
    const load = async () => {
      const version = ++request;
      setLoading(true);
      setProjects([]);
      setError('');
      try {
        if (!supabase) throw new Error('The connection is unavailable. Please try again later.');
        const { data: { session }, error: authError } = await supabase.auth.getSession();
        if (!active || version !== request) return;
        setSignedIn(Boolean(session));
        if (authError && authError.name !== 'AuthSessionMissingError') throw new Error('Unable to verify your sign-in. Please try again.');
        if (!session) return;
        const item = projectId ? await fetchClientProject(projectId) : null;
        const result = projectId ? (item ? [item] : []) : await fetchClientProjects();
        if (active && version === request) setProjects(result);
      } catch (reason: unknown) {
        if (active && version === request) setError(reason instanceof Error ? reason.message : 'Unable to load projects.');
      } finally {
        if (active && version === request) setLoading(false);
      }
    };
    refreshRef.current = () => { void load(); };
    void load();
    const { data } = supabase?.auth.onAuthStateChange(() => {
      if (!active) return;
      // Clear private data immediately; query after the auth callback releases its lock.
      ++request;
      setProjects([]);
      setLoading(true);
      queueMicrotask(() => { if (active) void load(); });
    }) ?? {};
    return () => { active = false; ++request; refreshRef.current = () => {}; data?.subscription.unsubscribe(); };
  }, [projectId]));

  return { projects, loading, signedIn, error, refresh: useCallback(() => refreshRef.current(), []) };
}
