import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type Entry = { id: string; actor_id: string; action: string; target: string | null; details: Record<string, unknown>; created_at: string };
export default function AdminAuditTab() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => { void (async () => { const { data, error: callError } = await supabase.functions.invoke('admin', { body: { action: 'audit_log' } }); if (callError || data?.error) setError(true); else setEntries(data.entries); })(); }, []);
  if (error) return <p role="alert">Registro non disponibile.</p>;
  return <div className="grid gap-3">{entries.length === 0 && <p className="text-sm text-muted-foreground">Nessuna azione registrata.</p>}{entries.map(entry => <article key={entry.id} className="rounded-lg border border-border bg-card p-4 text-sm"><p className="font-semibold text-primary">{entry.action}</p><p className="break-all text-xs text-muted-foreground">{entry.actor_id}{entry.target ? ` → ${entry.target}` : ''}</p><pre className="mt-2 overflow-x-auto text-xs text-muted-foreground">{JSON.stringify(entry.details)}</pre><p className="mt-2 text-xs">{new Date(entry.created_at).toLocaleString('it-IT')}</p></article>)}</div>;
}
