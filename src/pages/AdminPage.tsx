import { useCallback, useEffect, useState } from 'react';
import { Activity, CreditCard, LayoutDashboard, Mail, Settings, Shield, ShieldCheck, TicketCheck, Users } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useTranslation } from '@/lib/i18n';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AdminStatsCards from '@/components/admin/AdminStatsCards';
import AdminPlansTab from '@/components/admin/AdminPlansTab';
import AdminEmailTab from '@/components/admin/AdminEmailTab';
import AdminUserTable, { type AdminUser } from '@/components/admin/AdminUserTable';
import AdminSupportTab from '@/components/admin/AdminSupportTab';
import AdminAuditTab from '@/components/admin/AdminAuditTab';
import AdminSettingsTab from '@/components/admin/AdminSettingsTab';

interface Stats { total_users: number; total_vaults: number; total_storage_bytes: number; latest_activity: string | null; new_7d: number; new_30d: number; active: number; trialing: number; expired: number; tickets_open: number; signups: { date: string; users: number }[] }
async function adminCall(action: string, params: Record<string, unknown> = {}) { const { data, error } = await supabase.functions.invoke('admin', { body: { action, ...params } }); if (error) throw error; if (data?.error) throw new Error(data.error); return data; }
const tabs = ['overview','users','plans','support','audit','email','settings'] as const;

export default function AdminPage() {
  const { setView, lang } = useAppStore();
  const { t } = useTranslation(lang);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [total, setTotal] = useState(0);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const initialTab = new URLSearchParams(window.location.search).get('tab');
  const [activeTab, setActiveTab] = useState(tabs.includes(initialTab as typeof tabs[number]) ? initialTab! : 'overview');
  const isAdmin = roles.includes('admin');

  const loadData = useCallback(async () => {
    setLoading(true); setDenied(false);
    try {
      const capabilities = await adminCall('capabilities');
      setRoles(capabilities.roles);
      const [usersRes, statsRes] = await Promise.all([adminCall('list_users', { page, search }), adminCall('stats')]);
      setUsers(usersRes.users); setTotal(usersRes.total); setStats(statsRes);
    } catch { setDenied(true); }
    finally { setLoading(false); }
  }, [page, search]);
  useEffect(() => { void loadData(); }, [loadData]);
  const changeTab = (value: string) => { setActiveTab(value); window.history.replaceState(null, '', `/admin?tab=${value}`); };

  if (denied) return <div className="min-h-screen bg-background"><SiteHeader /><main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center"><Shield className="size-12 text-destructive" /><h1 className="text-2xl font-bold">{t('adminRestricted')}</h1><Button className="min-h-11" onClick={() => setView('vault')}>Vaulty Link</Button></main></div>;
  return <div className="flex min-h-screen flex-col bg-background"><SiteHeader showBack onBack={() => setView('vault')} /><main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-foreground">{t('admin')}</h1><p className="text-sm text-muted-foreground">{roles.join(' · ') || '…'}</p></div><Button variant="outline" className="min-h-11" onClick={loadData}><Activity />{t('refresh')}</Button></div>
    <Tabs value={activeTab} onValueChange={changeTab}><TabsList className="flex h-auto flex-wrap justify-start gap-1"><TabsTrigger className="min-h-11" value="overview"><LayoutDashboard />{t('adminOverview')}</TabsTrigger><TabsTrigger className="min-h-11" value="users"><Users />{t('adminUsers')}</TabsTrigger><TabsTrigger className="min-h-11" value="plans"><CreditCard />{t('adminSubscriptions')}</TabsTrigger><TabsTrigger className="min-h-11" value="support"><TicketCheck />{t('adminSupport')}</TabsTrigger>{isAdmin && <TabsTrigger className="min-h-11" value="audit"><ShieldCheck />{t('adminAudit')}</TabsTrigger>}{isAdmin && <TabsTrigger className="min-h-11" value="email"><Mail />Email</TabsTrigger>}{isAdmin && <TabsTrigger className="min-h-11" value="settings"><Settings />{t('adminSettings')}</TabsTrigger>}</TabsList>
      {loading && !stats ? <p className="py-16 text-center text-muted-foreground">Vaulty Link…</p> : <>
        <TabsContent value="overview" className="mt-5 space-y-5">{stats && <><AdminStatsCards stats={stats} /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{[['Nuovi 7 giorni',stats.new_7d],['Nuovi 30 giorni',stats.new_30d],['Piani attivi',stats.active],['In prova',stats.trialing],['Ticket aperti',stats.tickets_open]].map(([label,value]) => <div key={label} className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-bold text-foreground">{value}</p></div>)}</div><div className="h-72 rounded-xl border border-border bg-card p-4"><h2 className="text-sm font-semibold">Iscrizioni · 30 giorni</h2><ResponsiveContainer width="100%" height="90%"><AreaChart data={stats.signups}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tickFormatter={value => value.slice(5)} /><YAxis allowDecimals={false} /><Tooltip /><Area type="monotone" dataKey="users" stroke="#0fa968" fill="#0fa96833" /></AreaChart></ResponsiveContainer></div></>}</TabsContent>
        <TabsContent value="users" className="mt-5"><AdminUserTable users={users} onAction={async (action,params) => { await adminCall(action,params); }} onRefresh={loadData} readOnly={!isAdmin} search={search} onSearch={value => { setSearch(value); setPage(1); }} total={total} page={page} onPage={setPage} /></TabsContent>
        <TabsContent value="plans" className="mt-5"><AdminPlansTab users={users} totalUsers={total} /></TabsContent>
        <TabsContent value="support" className="mt-5"><AdminSupportTab /></TabsContent>
        {isAdmin && <TabsContent value="audit" className="mt-5"><AdminAuditTab /></TabsContent>}
        {isAdmin && <TabsContent value="email" className="mt-5"><AdminEmailTab users={users} /></TabsContent>}
        {isAdmin && <TabsContent value="settings" className="mt-5"><AdminSettingsTab /></TabsContent>}
      </>}
    </Tabs></main><SiteFooter /></div>;
}
