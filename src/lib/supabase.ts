import { createClient } from '@supabase/supabase-js';
import { AssessmentRecord, SystemSettings } from '../types/quote';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://fbqqqpzosgnaepblofxo.supabase.co';

const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZicXFxcHpvc2duYWVwYmxvZnhvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NTkwMzQsImV4cCI6MjExMjIzNTAzNH0.C32hCZmo8MRyIxb1zGvPZD0GIrcMt2kpJ16Wibu_xLA';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export async function fetchAllAssessments(): Promise<AssessmentRecord[]> {
  const { data, error } = await supabase
    .from('assessments')
    .select('payload')
    .order('updated_at', { ascending: false });

  if (error || !data) {
    throw error || new Error('Failed to load assessments');
  }

  return data.map((row) => row.payload as AssessmentRecord);
}

export async function upsertAssessment(
  record: AssessmentRecord,
  effectiveTotal: number
): Promise<void> {
  const { error } = await supabase.from('assessments').upsert(
    {
      id: record.id,
      reference: record.reference,
      date: record.date,
      client_name: record.clientName || '',
      client_phone: record.clientPhone || '',
      location: record.location || '',
      status: record.status,
      effective_total: effectiveTotal,
      payload: record,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    throw error;
  }
}

export async function deleteAssessmentById(id: string): Promise<void> {
  const { error } = await supabase.from('assessments').delete().eq('id', id);
  if (error) {
    throw error;
  }
}

export async function fetchRemoteSettings(): Promise<Partial<SystemSettings> | null> {
  const { data, error } = await supabase
    .from('app_settings')
    .select('settings')
    .eq('id', 'default')
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data.settings as Partial<SystemSettings>;
}

export async function saveRemoteSettings(settings: SystemSettings): Promise<void> {
  await supabase.from('app_settings').upsert(
    {
      id: 'default',
      settings,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );
}
