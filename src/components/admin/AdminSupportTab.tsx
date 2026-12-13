import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

type Ticket = { id: string; sender_name: string; category: string; subject: string; message: string; platform: string; status: string; created_at: string };
const call = async (action: string, params: Record<string, unknown> = {}) => {
  const { data, error } = await supabase.functions.invoke('admin', { body: { action, ...params } });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
};

export default function AdminSupportTab() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<Record<string, string>>({});
  const load = useCallback(async () => { setLoading(true); try { const data = await call('list_tickets'); setTickets(data.tickets); } catch { toast.error('Errore caricamento ticket'); } finally { setLoading(false); } }, []);
  useEffect(() => { void load(); }, [load]);
  const update = async (id: string, status: string) => { try { await call('update_ticket', { ticket_id: id, status }); setTickets(items => items.map(item => item.id === id ? { ...item, status } : item)); } catch { toast.error('Errore aggiornamento ticket'); } };
  const reveal = async (id: string) => { try { const data = await call('ticket_contact', { ticket_id: id }); setContacts(previous => ({ ...previous, [id]: data.reply_contact || '—' })); } catch { toast.error('Contatto non disponibile'); } };
  const visible = tickets.filter(ticket => filter === 'all' || ticket.status === filter);
  return <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><Select value={filter} onValueChange={setFilter}><SelectTrigger className="min-h-11 w-48" aria-label="Filtra ticket"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tutti</SelectItem><SelectItem value="open">Aperti</SelectItem><SelectItem value="in_progress">In lavorazione</SelectItem><SelectItem value="resolved">Risolti</SelectItem><SelectItem value="closed">Chiusi</SelectItem></SelectContent></Select><Button variant="outline" className="min-h-11" onClick={load}><RefreshCw />Aggiorna</Button></div>{loading ? <p>Caricamento…</p> : visible.length === 0 ? <p className="text-sm text-muted-foreground">Nessun ticket.</p> : <div className="grid gap-4">{visible.map(ticket => <article key={ticket.id} className="rounded-xl border border-border bg-card p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><Badge>{ticket.category}</Badge><h3 className="mt-2 font-semibold text-foreground">{ticket.subject}</h3><p className="text-xs text-muted-foreground">{ticket.sender_name} · {new Date(ticket.created_at).toLocaleString('it-IT')}</p></div><Select value={ticket.status} onValueChange={value => update(ticket.id, value)}><SelectTrigger className="min-h-11 w-44" aria-label={`Stato ${ticket.subject}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="open">Aperto</SelectItem><SelectItem value="in_progress">In lavorazione</SelectItem><SelectItem value="resolved">Risolto</SelectItem><SelectItem value="closed">Chiuso</SelectItem></SelectContent></Select></div><p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{ticket.message}</p><div className="mt-3 flex min-h-11 items-center gap-2"><Button variant="ghost" className="min-h-11" onClick={() => reveal(ticket.id)}><Eye />Mostra contatto</Button>{contacts[ticket.id] && <span className="break-all text-xs text-foreground">{contacts[ticket.id]}</span>}</div></article>)}</div>}</section>;
}
