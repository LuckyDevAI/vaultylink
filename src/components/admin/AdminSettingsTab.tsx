import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';

type Status = { stripe: boolean; email: boolean; apple: string; nativeBilling: boolean };
export default function AdminSettingsTab() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => { void (async () => { const { data } = await supabase.functions.invoke('admin', { body: { action: 'integration_status' } }); if (data) setStatus(data); })(); }, []);
  const rows = [
    ['Pagamenti Stripe', status?.stripe ? 'Configurato' : 'Non collegato', status?.stripe],
    ['Email gestite', status?.email ? 'Configurato' : 'Non collegato', status?.email],
    ['Accesso Apple', status?.apple === 'managed_unverified' ? 'Da verificare nel provider' : 'Non collegato', null],
    ['Acquisti in-app store', status?.nativeBilling ? 'Configurato' : 'Non collegato', status?.nativeBilling],
  ] as const;
  return <div className="grid gap-3 sm:grid-cols-2">{rows.map(([name, label, ok]) => <div key={name} className="flex min-h-20 items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"><span className="text-sm text-foreground">{name}</span><Badge variant={ok ? 'default' : 'secondary'}>{label}</Badge></div>)}</div>;
}
