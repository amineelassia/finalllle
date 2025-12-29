
import React, { useState, useEffect } from 'react';
import { UserProfile, Task, FeatureFlag } from '../../types';
import { api } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import {
    LayoutDashboard, Users, Settings, DollarSign,
    Activity, FileText, Lock, LogOut, CheckCircle,
    XCircle, Megaphone, ShieldAlert, Clock, ChevronRight,
    Search, Trash2, Edit3, UserPlus, Save, Zap
} from 'lucide-react';

export const AdminApp: React.FC = () => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [key, setKey] = useState('');
    const [role, setRole] = useState<'SUPERADMIN' | 'ADMIN' | 'MODERATOR'>('MODERATOR');
    const [error, setError] = useState('');

    const [view, setView] = useState<'DASHBOARD' | 'USERS' | 'FINANCE' | 'SETTINGS' | 'TASKS' | 'EVENTS' | 'NOTIFICATIONS' | 'ANTI_CHEAT' | 'AUDIT' | 'BROADCAST' | 'FEATURE_FLAGS'>('DASHBOARD');

    // Data State
    const [stats, setStats] = useState<any>(null);
    const [users, setUsers] = useState<any[]>([]);
    const [withdrawals, setWithdrawals] = useState<any[]>([]);
    const [settings, setSettings] = useState<any>({});
    const [flags, setFlags] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [events, setEvents] = useState<any[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    const [featureFlags, setFeatureFlags] = useState<FeatureFlag[]>([]);
    const [query, setQuery] = useState('');
    const [broadcastMsg, setBroadcastMsg] = useState('');

    const [taskForm, setTaskForm] = useState({ id: '', title: '', reward: 1000, type: 'SOCIAL', action_url: '', icon_url: '' });
    const [eventForm, setEventForm] = useState({ title: '', description: '', type: 'UPDATE', priority: 0, active: true, start_at: '', end_at: '' });
    const [notifForm, setNotifForm] = useState({ title: '', message: '', target_rules: {} });


    // --- AUTH ---
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) {
                setKey(session.access_token);
                setIsAuthenticated(true);
                fetchAdminRole(session.user.id);
            }
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
                setKey(session.access_token);
                setIsAuthenticated(true);
                fetchAdminRole(session.user.id);
            } else {
                setIsAuthenticated(false);
                setKey('');
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const fetchAdminRole = async (userId: string) => {
        const { data } = await supabase.from('admins').select('role').eq('user_id', userId).single();
        if (data) setRole(data.role as any);
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
            if (authErr) throw authErr;
        } catch (e: any) {
            setError(e.message || 'Access Denied');
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
    };

    // --- EFFECTS ---
    useEffect(() => {
        if (!isAuthenticated || !key) return;
        const load = async () => {
            try {
                if (view === 'DASHBOARD') {
                    const s = await api.adminGetStats(key);
                    setStats(s);
                    if (s.settings) setSettings(s.settings);
                }
                if (view === 'USERS') {
                    const u = await api.adminGetUsers(key, query);
                    setUsers(u);
                }
                if (view === 'FINANCE') {
                    const w = await api.adminGetWithdrawals(key);
                    setWithdrawals(w);
                }
                if (view === 'SETTINGS') {
                    const s = await api.adminGetStats(key);
                    if (s.settings) setSettings(s.settings);
                }
                if (view === 'ANTI_CHEAT') {
                    const f = await api.adminGetAntiCheatFlags(key);
                    setFlags(f);
                }
                if (view === 'TASKS') {
                    const t = await api.adminGetTasks(key);
                    setTasks(t);
                }
                if (view === 'EVENTS') {
                    const e = await api.adminGetEvents(key);
                    setEvents(e);
                }
                if (view === 'NOTIFICATIONS') {
                    const n = await api.adminGetNotificationHistory(key);
                    setNotifications(n);
                }
                if (view === 'AUDIT') {
                    const l = await api.adminGetAuditLogs(key);
                    setAuditLogs(l);
                }
                if (view === 'FEATURE_FLAGS') {
                    const f = await api.adminGetFeatureFlags(key);
                    setFeatureFlags(f);
                }
            } catch (err) {
                console.error('Load fail:', err);
            }
        };
        load();
        const interval = setInterval(load, 15000);
        return () => clearInterval(interval);
    }, [isAuthenticated, view, query, key]);

    // --- ACTIONS ---
    const handleBroadcast = async () => {
        if (!broadcastMsg) return;
        if (!confirm(`Warning: This will notify ALL registered users immediately. Send?`)) return;
        const res = await api.adminBroadcast(key, broadcastMsg);
        alert(`Broadcast delivered to ${res.delivered} operatives.`);
        setBroadcastMsg('');
    };

    const handleUserAction = async (id: string, action: string, value?: any) => {
        if (role === 'MODERATOR' && action !== 'VIEW') return alert('Permission Denied');
        if (!confirm(`Confirm Action: ${action}?`)) return;
        await api.adminUserAction(key, id, action, value);
        if (view === 'USERS') {
            const u = await api.adminGetUsers(key, query);
            setUsers(u);
        }
    };

    const handleWithdrawal = async (id: string, status: 'APPROVED' | 'REJECTED') => {
        if (role === 'MODERATOR') return alert('Permission Denied');
        const tx = status === 'APPROVED' ? prompt('Enter TX Hash (Optional):') : null;
        await api.adminProcessWithdrawal(key, id, status, tx || undefined);
        const w = await api.adminGetWithdrawals(key);
        setWithdrawals(w);
    };

    const handleSettingChange = async (k: string, v: any) => {
        if (role !== 'SUPERADMIN') return alert('Super Admin Privilege Required');
        const newSettings = { ...settings, [k]: v };
        setSettings(newSettings);
        await api.adminUpdateSettings(key, newSettings);
    };

    const handleTaskSave = async () => {
        if (!taskForm.id || !taskForm.title) return alert('ID and Title required');
        await api.adminUpsertTask(key, taskForm as any);
        setTaskForm({ id: '', title: '', reward: 1000, type: 'SOCIAL', action_url: '', icon_url: '' });
        const t = await api.adminGetTasks(key);
        setTasks(t);
    };

    const handleFlagToggle = async (id: string, current: boolean) => {
        await api.adminUpdateFeatureFlag(key, { id, is_enabled: !current });
        const f = await api.adminGetFeatureFlags(key);
        setFeatureFlags(f);
    };

    const handleEventSave = async () => {
        if (!eventForm.title) return alert('Title required');
        await api.adminCreateEvent(key, eventForm);
        setEventForm({ title: '', description: '', type: 'UPDATE', priority: 0, active: true, start_at: '', end_at: '' });
        const e = await api.adminGetEvents(key);
        setEvents(e);
    };

    const handleEventDelete = async (id: string) => {
        if (!confirm('Delete Event?')) return;
        await api.adminDeleteEvent(key, id);
        const e = await api.adminGetEvents(key);
        setEvents(e);
    };

    const handleSendNotification = async () => {
        if (!notifForm.title || !notifForm.message) return alert('Title and Message required');
        if (!confirm('Send Broadcast? This action is irreversible.')) return;

        await api.adminSendNotification(key, notifForm);
        setNotifForm({ title: '', message: '', target_rules: {} });
        alert('Campaign Initialized.');
        const n = await api.adminGetNotificationHistory(key);
        setNotifications(n);
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4">
                <div className="w-full max-w-sm bg-black border border-white/5 p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                    <div className="flex justify-center mb-8">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                            <Lock size={30} className="text-white" />
                        </div>
                    </div>
                    <h1 className="text-2xl font-mono font-black text-white mb-2 tracking-tighter text-center">CORE SYSTEM</h1>
                    <p className="text-xs text-gray-500 mb-8 text-center uppercase tracking-widest font-mono">Restricted Access Module</p>
                    {error && <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] p-3 rounded mb-6 text-center animate-shake font-bold">{error}</div>}
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">Identity</label>
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm focus:border-white/30 outline-none transition-all" placeholder="admin@vortex.sys" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] text-gray-500 uppercase tracking-widest ml-1">Cyber-Key</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm focus:border-white/30 outline-none transition-all" placeholder="••••••••" />
                        </div>
                        <button type="submit" className="w-full bg-white text-black font-black py-4 rounded-xl text-xs uppercase tracking-[0.2em] hover:bg-white/90 active:scale-95 transition-all mt-4">Initialize Session</button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white font-mono flex">
            {/* Sidebar */}
            <div className="w-72 border-r border-white/5 flex flex-col bg-[#050505] h-screen fixed left-0 top-0 z-50">
                <div className="p-8 border-b border-white/5">
                    <div className="text-2xl font-black tracking-tighter text-white">VORTEX <span className="text-white/20">OS</span></div>
                    <div className="flex items-center gap-2 mt-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">System {role}</span>
                    </div>
                </div>

                <nav className="flex-1 p-6 space-y-1 overflow-y-auto custom-scrollbar">
                    <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.2em] mb-4 ml-2">Modules</p>
                    <NavBtn icon={LayoutDashboard} label="Dashboard" active={view === 'DASHBOARD'} onClick={() => setView('DASHBOARD')} />
                    <NavBtn icon={Users} label="Operatives" active={view === 'USERS'} onClick={() => setView('USERS')} />
                    <NavBtn icon={ShieldAlert} label="Live Firewall" active={view === 'ANTI_CHEAT'} onClick={() => setView('ANTI_CHEAT')} />
                    <NavBtn icon={DollarSign} label="Financials" active={view === 'FINANCE'} onClick={() => setView('FINANCE')} />
                    <NavBtn icon={FileText} label="Task Engine" active={view === 'TASKS'} onClick={() => setView('TASKS')} />
                    <NavBtn icon={Zap} label="Events / Live Ops" active={view === 'EVENTS'} onClick={() => setView('EVENTS')} />
                    <NavBtn icon={Megaphone} label="Notifications" active={view === 'NOTIFICATIONS'} onClick={() => setView('NOTIFICATIONS')} />

                    <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.2em] mt-8 mb-4 ml-2">Communications</p>
                    <NavBtn icon={Megaphone} label="Broadcast" active={view === 'BROADCAST'} onClick={() => setView('BROADCAST')} />
                    <NavBtn icon={Clock} label="Audit Logs" active={view === 'AUDIT'} onClick={() => setView('AUDIT')} />

                    {/* Root Control - Access Simplified for Dev */}
                    <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.2em] mt-8 mb-4 ml-2">Root Control</p>
                    <NavBtn icon={Settings} label="System Config" active={view === 'SETTINGS'} onClick={() => setView('SETTINGS')} />
                    <NavBtn icon={Zap} label="Feature Flags" active={view === 'FEATURE_FLAGS'} onClick={() => setView('FEATURE_FLAGS')} />
                </nav>

                <div className="p-6 border-t border-white/5 bg-black/50">
                    <button onClick={handleLogout} className="flex items-center justify-center gap-2 text-white/40 hover:text-white transition-colors w-full p-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/5 hover:border-white/10 hover:bg-white/5">
                        <LogOut size={14} /> Terminate
                    </button>
                </div>
            </div>

            {/* Main Viewport */}
            <div className="flex-1 ml-72 p-12 overflow-y-auto h-screen bg-[#080808]">
                <div className="max-w-6xl mx-auto animate-fadeIn">

                    {view === 'DASHBOARD' && stats && (
                        <div className="space-y-12">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Command Center</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Global metrics and live synchronization</p>
                            </header>

                            <div className="grid grid-cols-3 gap-6">
                                <StatsBox title="Total Users" value={stats.totalUsers} color="text-white" icon={Users} />
                                <StatsBox title="Active Users (24h)" value={stats.active24h} color="text-green-500" icon={Activity} />
                                <StatsBox title="New Today" value={stats.newUsers} color="text-blue-500" icon={UserPlus} />
                                <StatsBox title="Avg Session" value={`${stats.avgSessionTime || 0}s`} color="text-yellow-500" icon={Clock} />
                                <StatsBox title="Alerts / Flags" value={stats.flaggedUsers || 0} color="text-red-500" icon={ShieldAlert} />
                                <StatsBox title="Notifs Sent" value={stats.notificationsSent || 0} color="text-purple-500" icon={Megaphone} />
                            </div>

                            <div className="grid grid-cols-2 gap-8 mt-12">
                                <section className="void-glass p-8 rounded-2xl border border-white/5">
                                    <h3 className="text-xs font-black uppercase tracking-widest mb-6 opacity-40">Quick Controls</h3>
                                    <div className="space-y-4">
                                        <SettingItem label="Maintenance Protocol" desc="Disable all gameplay immediately" checked={settings.maintenance_mode} onChange={(v) => handleSettingChange('maintenance_mode', v)} />
                                        <SettingItem label="Withdrawal Gateway" desc="Pause all TON payouts" checked={settings.withdrawals_enabled} onChange={(v) => handleSettingChange('withdrawals_enabled', v)} />
                                    </div>
                                </section>
                                <section className="void-glass p-8 rounded-2xl border border-white/5 bg-white/[0.02]">
                                    <h3 className="text-xs font-black uppercase tracking-widest mb-6 opacity-40">Economy Logic</h3>
                                    <div className="space-y-6">
                                        <div>
                                            <div className="flex justify-between mb-2">
                                                <span className="text-[10px] font-bold text-gray-400 uppercase">Global Mining Rate</span>
                                                <span className="text-[10px] font-mono text-white">{settings.mining_rate || 1.0}x</span>
                                            </div>
                                            <input type="range" min="0.1" max="5.0" step="0.1" value={settings.mining_rate || 1.0} onChange={(e) => handleSettingChange('mining_rate', parseFloat(e.target.value))} className="w-full accent-white h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                        </div>
                                    </div>
                                </section>
                            </div>
                        </div>
                    )}

                    {view === 'USERS' && (
                        <div className="space-y-8">
                            <header className="flex justify-between items-end">
                                <div>
                                    <h2 className="text-4xl font-black tracking-tighter mb-2">Operatives</h2>
                                    <p className="text-gray-500 text-sm uppercase tracking-widest">Active database search and manual overrides</p>
                                </div>
                                <div className="relative group">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-hover:text-white transition-colors" size={16} />
                                    <input type="text" placeholder="UUID or Username..." value={query} onChange={e => setQuery(e.target.value)} className="bg-black border border-white/10 rounded-xl p-4 pl-12 text-sm w-80 text-white focus:border-white/30 transition-all outline-none" />
                                </div>
                            </header>

                            <div className="bg-black border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
                                <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-[#050505] text-gray-500 uppercase text-[9px] font-black tracking-[0.2em] border-b border-white/5 text-center">
                                        <tr>
                                            <th className="p-5 w-12">Status</th>
                                            <th className="p-5 text-left">Internal Name</th>
                                            <th className="p-5">Ledger Balance</th>
                                            <th className="p-5">Growth Risk</th>
                                            <th className="p-5 text-right pr-8">Command</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/[0.03]">
                                        {users.map(u => (
                                            <tr key={u.id} className="hover:bg-white/[0.02] transition-colors group text-center">
                                                <td className="p-5">
                                                    <div className={`w-2 h-2 rounded-full mx-auto ${u.is_banned ? 'bg-red-500' : 'bg-green-500'}`}></div>
                                                </td>
                                                <td className="p-5 text-left">
                                                    <div className="font-black text-white group-hover:text-white transition-colors">{u.username || 'ANONYMOUS'}</div>
                                                    <div className="text-[10px] text-gray-600 font-mono mt-0.5">{u.id}</div>
                                                </td>
                                                <td className="p-5 font-mono text-white text-md tracking-tighter">
                                                    {Number(u.balance).toLocaleString()} <span className="text-[9px] text-gray-600">PTS</span>
                                                </td>
                                                <td className="p-5">
                                                    <span className={`text-[10px] font-black px-2 py-1 rounded bg-black border ${u.risk_score > 50 ? 'border-red-500/50 text-red-500' : 'border-white/10 text-gray-500'}`}>
                                                        {u.risk_score}%
                                                    </span>
                                                </td>
                                                <td className="p-5 text-right pr-8">
                                                    <div className="flex justify-end gap-2 opacity-100 transition-opacity">
                                                        <ActionBtn onClick={() => handleUserAction(u.id, 'CLEAR_FLAGS')} icon={Edit3} label="Audit" className="border-white/10 text-gray-400" />
                                                        <ActionBtn onClick={() => handleUserAction(u.id, 'BAN', !u.is_banned)} icon={u.is_banned ? CheckCircle : Trash2} label={u.is_banned ? 'Restore' : 'Ban'} className={u.is_banned ? 'border-green-500/30 text-green-500' : 'border-red-500/30 text-red-500'} />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                    {view === 'TASKS' && (
                        <div className="space-y-8">
                            <header className="flex justify-between items-end">
                                <div>
                                    <h2 className="text-4xl font-black tracking-tighter mb-2">Task Engine</h2>
                                    <p className="text-gray-500 text-sm uppercase tracking-widest">Global mission lifecycle management</p>
                                </div>
                            </header>

                            <div className="bg-black border border-white/5 p-8 rounded-2xl">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] mb-6 opacity-40">Create New Mission</h3>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <label className="text-[9px] text-gray-600 uppercase font-black">Internal ID</label>
                                            <input placeholder="e.g. FOLLOW_X_CORE" value={taskForm.id} onChange={e => setTaskForm({ ...taskForm, id: e.target.value })} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] text-gray-600 uppercase font-black">Mission Title</label>
                                            <input placeholder="e.g. Follow us on X" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                        </div>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="space-y-1">
                                            <label className="text-[9px] text-gray-600 uppercase font-black">Reward Amount</label>
                                            <input type="number" value={taskForm.reward} onChange={e => setTaskForm({ ...taskForm, reward: parseInt(e.target.value) })} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[9px] text-gray-600 uppercase font-black">Target URL</label>
                                            <input placeholder="https://x.com/..." value={taskForm.action_url} onChange={e => setTaskForm({ ...taskForm, action_url: e.target.value })} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <button onClick={handleTaskSave} className="w-full bg-white text-black font-black py-4 rounded-xl text-xs uppercase tracking-[0.2em] hover:bg-cyan-400 transition-all">Initialize Mission</button>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                {tasks.map((t: any) => (
                                    <div key={t.id} className="bg-black border border-white/5 p-6 rounded-2xl flex justify-between items-center group hover:border-white/10 transition-all">
                                        <div className="flex items-center gap-6">
                                            <div className="p-4 bg-white/5 rounded-xl border border-white/5">
                                                <FileText size={20} className="text-gray-500" />
                                            </div>
                                            <div>
                                                <div className="font-black text-white uppercase tracking-wide">{t.title}</div>
                                                <div className="text-[10px] text-gray-500 font-mono mt-1">{t.id} • {t.type}</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-12">
                                            <div className="text-right">
                                                <div className="text-sm font-black text-cyan-400">+{Number(t.reward).toLocaleString()}</div>
                                                <div className="text-[9px] text-gray-600 uppercase font-black">Reward</div>
                                            </div>
                                            <button className="p-3 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {view === 'EVENTS' && (
                        <div className="space-y-8">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Live Operations</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Manage dynamic events, stories, and promotions</p>
                            </header>

                            <div className="bg-black border border-white/5 p-6 rounded-2xl">
                                <h3 className="text-xs font-black uppercase tracking-widest mb-6">Create New Event</h3>
                                <div className="grid grid-cols-2 gap-4 mb-4">
                                    <input placeholder="Title" value={eventForm.title} onChange={e => setEventForm({ ...eventForm, title: e.target.value })} className="bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                    <select value={eventForm.type} onChange={e => setEventForm({ ...eventForm, type: e.target.value })} className="bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm">
                                        <option value="UPDATE">UPDATE</option>
                                        <option value="STORY">STORY</option>
                                        <option value="PROMO">PROMO</option>
                                        <option value="QUEST">QUEST</option>
                                        <option value="MAINTENANCE">MAINTENANCE</option>
                                    </select>
                                    <textarea placeholder="Description" value={eventForm.description} onChange={e => setEventForm({ ...eventForm, description: e.target.value })} className="bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm col-span-2" />
                                </div>
                                <button onClick={handleEventSave} className="bg-white text-black px-4 py-2 rounded-lg font-bold text-xs uppercase">Publish Event</button>
                            </div>

                            <div className="space-y-4">
                                {events.map((e: any) => (
                                    <div key={e.id} className="bg-black border border-white/5 p-6 rounded-xl flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${e.active ? 'bg-green-900 text-green-200' : 'bg-gray-800 text-gray-400'}`}>{e.active ? 'ACTIVE' : 'INACTIVE'}</span>
                                                <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-gray-300">{e.type}</span>
                                            </div>
                                            <div className="font-bold text-white">{e.title}</div>
                                            <div className="text-sm text-gray-500">{e.description}</div>
                                        </div>
                                        <button onClick={() => handleEventDelete(e.id)} className="text-red-500 hover:bg-red-900/20 p-2 rounded"><Trash2 size={16} /></button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {view === 'NOTIFICATIONS' && (
                        <div className="space-y-8">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Bot Campaigns</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Broadcast messages via Telegram Bot</p>
                            </header>

                            <div className="bg-black border border-white/5 p-6 rounded-2xl">
                                <h3 className="text-xs font-black uppercase tracking-widest mb-6">Create Broadcast</h3>
                                <div className="space-y-4 max-w-xl">
                                    <input placeholder="Internal Title (Campaign Name)" value={notifForm.title} onChange={e => setNotifForm({ ...notifForm, title: e.target.value })} className="w-full bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />
                                    <textarea placeholder="Message Content (Supports HTML)" value={notifForm.message} onChange={e => setNotifForm({ ...notifForm, message: e.target.value })} className="w-full h-32 bg-white/5 border border-white/10 p-3 rounded-lg text-white text-sm" />

                                    <div className="p-4 border border-white/10 rounded-lg bg-white/5">
                                        <div className="text-[10px] text-gray-500 font-bold uppercase mb-2">Targeting Rule (JSON)</div>
                                        <textarea
                                            placeholder='{"min_level": 5}'
                                            value={JSON.stringify(notifForm.target_rules)}
                                            onChange={e => {
                                                try {
                                                    setNotifForm({ ...notifForm, target_rules: JSON.parse(e.target.value) })
                                                } catch (err) {
                                                    // Allow editing
                                                }
                                            }}
                                            className="w-full h-10 bg-black border border-white/10 p-2 rounded text-xs font-mono text-green-500"
                                        />
                                    </div>

                                    <button onClick={handleSendNotification} className="w-full bg-white text-black font-black py-4 rounded-xl text-xs uppercase tracking-[0.2em] hover:bg-cyan-400 transition-all">
                                        Launch Campaign
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <h3 className="text-xs font-black uppercase tracking-widest mb-4">History</h3>
                                {notifications.map((n: any) => (
                                    <div key={n.id} className="bg-black border border-white/5 p-4 rounded-xl flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${n.status === 'COMPLETED' ? 'bg-green-900 text-green-200' : 'bg-yellow-900 text-yellow-200'}`}>{n.status}</span>
                                                <span className="text-white font-bold">{n.title}</span>
                                            </div>
                                            <div className="text-xs text-gray-500 max-w-md truncate">{n.message}</div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xl font-mono font-bold text-white">{n.sent_count} / {n.total_users}</div>
                                            <div className="text-[9px] text-gray-600 uppercase">Delivered</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {view === 'BROADCAST' && (
                        <div className="space-y-12 max-w-2xl">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Transmissions</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Unified broadcast to all operatives</p>
                            </header>

                            <div className="void-glass p-10 rounded-2xl border border-white/5 bg-white/[0.01]">
                                <div className="mb-8">
                                    <label className="text-[10px] text-gray-600 font-black uppercase tracking-[0.2em] mb-4 block">Message Content</label>
                                    <textarea
                                        value={broadcastMsg}
                                        onChange={e => setBroadcastMsg(e.target.value)}
                                        className="w-full h-40 bg-black border border-white/10 rounded-xl p-5 text-sm text-white focus:border-white/30 outline-none transition-all resize-none"
                                        placeholder="Enter transmission details..."
                                    />
                                </div>
                                <div className="flex bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl mb-8 gap-4">
                                    <ShieldAlert className="text-yellow-500 shrink-0" size={20} />
                                    <p className="text-[10px] text-yellow-500/80 leading-relaxed font-bold uppercase tracking-wider">
                                        Warning: This action triggers a push notification to all users across the Telegram grid.
                                        Ensure content is verified by high command.
                                    </p>
                                </div>
                                <button onClick={handleBroadcast} disabled={!broadcastMsg} className="w-full bg-white text-black font-black py-5 rounded-xl text-xs uppercase tracking-[0.2em] hover:bg-cyan-400 transition-all disabled:opacity-20 flex items-center justify-center gap-3">
                                    <Megaphone size={16} /> Initialize Global Broadcast
                                </button>
                            </div>
                        </div>
                    )}

                    {view === 'AUDIT' && (
                        <div className="space-y-8">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Audit Registry</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Immutable log of administrative operations</p>
                            </header>

                            <div className="space-y-3">
                                {auditLogs.map((log: any) => (
                                    <div key={log.id} className="bg-black border border-white/5 p-5 rounded-xl flex items-center justify-between group hover:border-white/10 transition-colors">
                                        <div className="flex items-center gap-6">
                                            <div className="p-3 bg-white/5 rounded-lg">
                                                <Clock size={16} className="text-gray-500" />
                                            </div>
                                            <div>
                                                <div className="text-sm font-black text-white">{log.action}</div>
                                                <div className="text-[10px] text-gray-500 font-mono mt-0.5">{log.admin_email}</div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-[10px] text-gray-500 font-mono uppercase">{new Date(log.created_at).toLocaleString()}</div>
                                            <div className="text-[9px] text-white/40 mt-1 max-w-xs truncate">{JSON.stringify(log.details)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {view === 'FEATURE_FLAGS' && (
                        <div className="space-y-8">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Feature Control</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">A/B Testing and Rollout Management</p>
                            </header>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {featureFlags.map((flag) => (
                                    <div key={flag.id} className="bg-black border border-white/5 p-6 rounded-2xl flex justify-between items-center group hover:border-white/20 transition-all">
                                        <div>
                                            <div className="text-xl font-black text-white mb-2 uppercase tracking-wide">{flag.id.replace(/_/g, ' ')}</div>
                                            <div className="flex gap-2 mb-4">
                                                {Object.entries(flag.rules || {}).map(([k, v]) => (
                                                    <span key={k} className="text-[10px] bg-white/10 px-2 py-1 rounded text-gray-400 uppercase font-bold">{k}: {v}</span>
                                                ))}
                                            </div>
                                            <div className="text-[10px] text-gray-500 font-mono">ID: {flag.id}</div>
                                        </div>
                                        <div className="flex flex-col items-center gap-2">
                                            <button
                                                onClick={() => handleFlagToggle(flag.id, flag.is_enabled)}
                                                className={`w-16 h-8 rounded-full p-1 transition-all duration-300 ${flag.is_enabled ? 'bg-green-500' : 'bg-gray-800'}`}
                                            >
                                                <div className={`w-6 h-6 rounded-full bg-white shadow-lg transform transition-transform duration-300 ${flag.is_enabled ? 'translate-x-8' : 'translate-x-0'}`} />
                                            </button>
                                            <span className={`text-[9px] font-black uppercase tracking-widest ${flag.is_enabled ? 'text-green-500' : 'text-gray-500'}`}>{flag.is_enabled ? 'Active' : 'Disabled'}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {view === 'FINANCE' && (
                        <div className="space-y-8">
                            <header>
                                <h2 className="text-4xl font-black tracking-tighter mb-2">Financial Gateway</h2>
                                <p className="text-gray-500 text-sm uppercase tracking-widest">Process withdrawal requests and audits</p>
                            </header>

                            <div className="bg-black border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
                                <table className="w-full text-left text-sm border-collapse">
                                    <thead className="bg-[#050505] text-gray-500 uppercase text-[9px] font-black tracking-[0.2em] border-b border-white/5 text-center">
                                        <tr>
                                            <th className="p-5 w-12">Status</th>
                                            <th className="p-5 text-left">Operative</th>
                                            <th className="p-5">Amount (TON)</th>
                                            <th className="p-5 text-left">Wallet Address</th>
                                            <th className="p-5 text-right w-48">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/[0.03]">
                                        {withdrawals.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="p-8 text-center text-gray-600 font-mono text-xs">NO PENDING TRANSACTIONS</td>
                                            </tr>
                                        )}
                                        {withdrawals.map((w: any) => (
                                            <tr key={w.id} className="hover:bg-white/[0.02] transition-colors group text-center">
                                                <td className="p-5">
                                                    <div className={`w-2 h-2 rounded-full mx-auto ${w.status === 'APPROVED' ? 'bg-green-500' : (w.status === 'REJECTED' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse')}`}></div>
                                                </td>
                                                <td className="p-5 text-left">
                                                    <div className="font-black text-white">{w.user?.username || 'Unknown'}</div>
                                                    <div className="text-[10px] text-gray-600 font-mono">{new Date(w.created_at).toLocaleDateString()}</div>
                                                </td>
                                                <td className="p-5 font-mono text-white font-bold">
                                                    {(w.amount / 1000).toFixed(2)} k
                                                </td>
                                                <td className="p-5 text-left font-mono text-[10px] text-gray-500 max-w-[150px] truncate" title={w.wallet_address}>
                                                    {w.wallet_address}
                                                </td>
                                                <td className="p-5 text-right">
                                                    {w.status === 'PENDING' ? (
                                                        <div className="flex justify-end gap-2">
                                                            <button onClick={() => handleWithdrawal(w.id, 'APPROVED')} className="p-2 rounded bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white transition-all"><CheckCircle size={14} /></button>
                                                            <button onClick={() => handleWithdrawal(w.id, 'REJECTED')} className="p-2 rounded bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all"><XCircle size={14} /></button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-50">{w.status}</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const NavBtn = ({ icon: Icon, label, active, onClick }: any) => (
    <button onClick={onClick} className={`w-full flex items-center gap-4 p-4 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${active ? 'bg-white text-black shadow-[0_4px_20px_rgba(255,255,255,0.1)]' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}>
        <Icon size={18} className={active ? 'text-black' : 'text-gray-500'} /> {label}
    </button>
);

const StatsBox = ({ title, value, color, icon: Icon }: any) => (
    <div className="bg-black p-8 rounded-2xl border border-white/5 shadow-2xl relative overflow-hidden group">
        <div className="absolute -right-4 -top-4 text-white opacity-[0.02] group-hover:opacity-[0.05] transition-opacity">
            <Icon size={120} />
        </div>
        <div className="text-gray-600 text-[10px] uppercase font-black tracking-[0.25em] mb-4">{title}</div>
        <div className={`text-3xl font-black font-mono tracking-tighter ${color}`}>{value}</div>
    </div>
);

const SettingItem = ({ label, desc, checked, onChange }: any) => (
    <div className="flex items-center justify-between group">
        <div>
            <div className="text-xs font-black text-white uppercase tracking-wider mb-1 group-hover:text-cyan-400 transition-colors">{label}</div>
            <div className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">{desc}</div>
        </div>
        <button onClick={() => onChange(!checked)} className={`w-14 h-7 rounded-full p-1 transition-all duration-500 ${checked ? 'bg-white' : 'bg-white/10'}`}>
            <div className={`w-5 h-5 rounded-full transition-all duration-500 ${checked ? 'translate-x-7 bg-black' : 'translate-x-0 bg-white/20'}`} />
        </button>
    </div>
);

const ActionBtn = ({ icon: Icon, label, onClick, className }: any) => (
    <button
        onClick={onClick}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest hover:bg-white hover:text-black hover:border-white transition-all ${className}`}
    >
        <Icon size={12} /> {label}
    </button>
);
