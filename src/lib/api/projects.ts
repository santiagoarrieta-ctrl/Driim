import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { Project } from '@/types'

function dbRowToProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string,
    user_id: row.user_id as string,
    name: row.name as string,
    description: (row.description as string) ?? undefined,
    color: row.color as string,
    note_count: (row.note_count as number) ?? 0,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  }
}

export async function fetchProjects(userId: string): Promise<Project[]> {
  if (!isSupabaseConfigured()) return []
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) throw error
  return (data ?? []).map(dbRowToProject)
}

export async function createProject(
  project: Omit<Project, 'id' | 'created_at' | 'updated_at' | 'note_count'>
): Promise<Project> {
  if (!isSupabaseConfigured()) throw new Error('Supabase not configured')
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: project.user_id,
      name: project.name,
      description: project.description ?? null,
      color: project.color,
    })
    .select()
    .single()
  if (error) throw error
  return dbRowToProject(data)
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<void> {
  if (!isSupabaseConfigured()) return
  const { error } = await supabase
    .from('projects')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}

export async function deleteProject(id: string): Promise<void> {
  if (!isSupabaseConfigured()) return
  const { error } = await supabase.from('projects').delete().eq('id', id)
  if (error) throw error
}
