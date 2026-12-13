import { useState } from 'react';
import { Crown, Database, Pencil, Search, Shield, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { canRevokeAdmin } from '@/lib/rolePolicy';

export type PlanType = 'free' | 'yearly' | 'lifetime' | 'frozen' | null;
export interface AdminUser { id: string; email: string; created_at: string; last_sign_in_at: string | null; roles: string[]; has_vault: boolean; vault_updated_at: string | null; vault_size: number; plan: PlanType; plan_expires_at: string | null; auto_renew: boolean | null; }
type Props = { users: AdminUser[]; onAction: (action: string, params: Record<string, unknown>) => Promise<void>; onRefresh: () => void; readOnly: boolean; search: string; onSearch: (value: string) => void; total: number; page: number; onPage: (page: number) => void };

export default function AdminUserTable({ users, onAction, onRefresh, readOnly, search, onSearch, total, page, onPage }: Props) {
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUser; role: 'admin' | 'manager' } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleteVaultTarget, setDeleteVaultTarget] = useState<AdminUser | null>(null);
  const [editPlanUser, setEditPlanUser] = useState<AdminUser | null>(null);
  const [editPlan, setEditPlan] = useState('none');
  const [editExpires, setEditExpires] = useState('');
  const [editAutoRenew, setEditAutoRenew] = useState(true);
  const adminCount = users.filter(user => user.roles.includes('admin')).length;

  const roleChange = async () => {
    if (!roleTarget) return;
    const has = roleTarget.user.roles.includes(roleTarget.role);
    try { await onAction('set_role', { user_id: roleTarget.user.id, role: roleTarget.role, action_type: has ? 'remove' : 'add' }); toast.success('Ruolo aggiornato'); setRoleTarget(null); onRefresh(); } catch { toast.error('Operazione rifiutata o non riuscita'); }
  };
  const remove = async (vault: boolean) => {
    const target = vault ? deleteVaultTarget : deleteTarget;
    if (!target) return;
    try { await onAction(vault ? 'delete_vault' : 'delete_user', { user_id: target.id }); setDeleteTarget(null); setDeleteVaultTarget(null); onRefresh(); } catch { toast.error('Operazione rifiutata o non riuscita'); }
  };
  const openPlan = (user: AdminUser) => { setEditPlanUser(user); setEditPlan(user.plan || 'none'); setEditExpires(user.plan_expires_at?.slice(0, 10) || ''); setEditAutoRenew(user.auto_renew ?? true); };
  const savePlan = async () => { if (!editPlanUser) return; try { await onAction('set_plan', { user_id: editPlanUser.id, plan: editPlan === 'none' ? null : editPlan, expires_at: editExpires ? `${editExpires}T23:59:59Z` : null, auto_renew: editAutoRenew }); setEditPlanUser(null); onRefresh(); } catch { toast.error('Errore aggiornamento piano'); } };

  return <>
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><Badge variant="secondary">{total} utenti</Badge><div className="relative w-full sm:w-72"><Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" /><Input aria-label="Cerca utenti" value={search} onChange={event => onSearch(event.target.value)} placeholder="Cerca email o ID…" className="min-h-11 pl-9" /></div></div>
      <div className="divide-y divide-border">{users.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Nessun utente trovato</p>}{users.map(user => <article key={user.id} className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_150px_150px_auto] lg:items-center">
        <div className="min-w-0"><p className="break-all text-sm font-medium text-foreground">{user.email}</p><div className="mt-1 flex flex-wrap gap-1">{user.roles.map(role => <Badge key={role} className="bg-primary/15 text-primary">{role}</Badge>)}<Badge variant="outline">{user.plan || 'free'}</Badge></div></div>
        <p className="text-xs text-muted-foreground">Registrato<br />{new Date(user.created_at).toLocaleDateString('it-IT')}</p><p className="text-xs text-muted-foreground">Vault<br />{user.has_vault ? `${Math.round(user.vault_size / 1024)} KB` : '—'}</p>
        {!readOnly && <div className="flex flex-wrap gap-1">
          <Button variant="ghost" size="icon" className="size-11" title="Modifica piano" onClick={() => openPlan(user)}><Pencil /></Button>
          {(['admin','manager'] as const).map(role => { const has = user.roles.includes(role); const lastAdmin = role === 'admin' && !canRevokeAdmin(has, adminCount); return <Button key={role} variant="ghost" size="icon" className="size-11" disabled={lastAdmin} title={lastAdmin ? 'Ultimo admin non revocabile' : `${has ? 'Revoca' : 'Assegna'} ${role}`} onClick={() => setRoleTarget({ user, role })}>{role === 'admin' ? <Crown className={has ? 'text-primary' : ''} /> : <Shield className={has ? 'text-primary' : ''} />}</Button>; })}
          {user.has_vault && <Button variant="ghost" size="icon" className="size-11" title="Elimina vault" onClick={() => setDeleteVaultTarget(user)}><Database /></Button>}
          <Button variant="ghost" size="icon" className="size-11" title="Elimina utente" onClick={() => setDeleteTarget(user)}><UserX className="text-destructive" /></Button>
        </div>}
      </article>)}</div>
      <div className="flex items-center justify-between border-t border-border p-4"><Button variant="outline" className="min-h-11" disabled={page <= 1} onClick={() => onPage(page - 1)}>Precedente</Button><span className="text-xs text-muted-foreground">Pagina {page} / {Math.max(1, Math.ceil(total / 25))}</span><Button variant="outline" className="min-h-11" disabled={page >= Math.ceil(total / 25)} onClick={() => onPage(page + 1)}>Successiva</Button></div>
    </div>

    <AlertDialog open={!!roleTarget} onOpenChange={() => setRoleTarget(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Conferma modifica ruolo</AlertDialogTitle><AlertDialogDescription>{roleTarget?.user.email}: {roleTarget?.role}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="min-h-11">Annulla</AlertDialogCancel><AlertDialogAction className="min-h-11" onClick={roleChange}>Conferma</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Elimina utente</AlertDialogTitle><AlertDialogDescription>Azione irreversibile. L’ultimo admin non può essere eliminato.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="min-h-11">Annulla</AlertDialogCancel><AlertDialogAction className="min-h-11 bg-destructive" onClick={() => remove(false)}>Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <AlertDialog open={!!deleteVaultTarget} onOpenChange={() => setDeleteVaultTarget(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Elimina vault cloud</AlertDialogTitle><AlertDialogDescription>I dati locali sul dispositivo non vengono modificati.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="min-h-11">Annulla</AlertDialogCancel><AlertDialogAction className="min-h-11 bg-destructive" onClick={() => remove(true)}>Elimina</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>

    <Dialog open={!!editPlanUser} onOpenChange={() => setEditPlanUser(null)}><DialogContent><DialogHeader><DialogTitle>Modifica piano</DialogTitle></DialogHeader><div className="space-y-4"><Select value={editPlan} onValueChange={setEditPlan}><SelectTrigger className="min-h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Nessuno</SelectItem><SelectItem value="free">Free / prova</SelectItem><SelectItem value="yearly">Cloud Sync €9,90/anno</SelectItem><SelectItem value="lifetime">Lifetime €49,90</SelectItem><SelectItem value="frozen">Frozen</SelectItem></SelectContent></Select><Input aria-label="Scadenza piano" type="date" value={editExpires} onChange={event => setEditExpires(event.target.value)} className="min-h-11" /><Label className="flex min-h-11 items-center justify-between">Rinnovo automatico<Switch checked={editAutoRenew} onCheckedChange={setEditAutoRenew} /></Label></div><DialogFooter><Button variant="outline" className="min-h-11" onClick={() => setEditPlanUser(null)}>Annulla</Button><Button className="min-h-11" onClick={savePlan}>Salva</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
