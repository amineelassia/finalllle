import React, { useState, useEffect } from 'react';
import { ClipboardList, Calendar, CheckCircle2, ChevronRight, Snowflake } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { api } from '../../lib/api';
import { UserProfile } from '../../types';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';
import { Icon3D } from '../../components/ui/Icon3D';
import { GhostLabel } from '../../components/ui/GhostLabel';
import { useNotifications } from '../notifications/NotificationContext';
import { sendTelegramNotification, notifyTaskComplete } from '../../lib/telegramBot';

export const TasksView: React.FC<{ user: UserProfile; onUpdate: (user: UserProfile) => void }> = ({ user, onUpdate }) => {
    const { addToast } = useNotifications();
    const [tasks, setTasks] = useState<any[]>([]);
    const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
    const [taskTab, setTaskTab] = useState<'ALL' | 'SOCIAL' | 'PARTNER'>('ALL');
    const [loading, setLoading] = useState(true);
    const [loadingAction, setLoadingAction] = useState<string | null>(null);

    useEffect(() => {
        const fetchTasks = async () => {
            if (!user?.id) return;
            setLoading(true);
            try {
                // 1. Get task definitions
                const { data: taskDefs } = await supabase.from('tasks').select('*');

                // 2. Get user completions
                const { data: completions } = await supabase
                    .from('user_tasks')
                    .select('task_id')
                    .eq('user_id', user.id);

                if (taskDefs) setTasks(taskDefs);
                if (completions) setCompletedIds(new Set(completions.map(c => c.task_id)));
            } catch (err) {
                console.error("Fetch tasks failed:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchTasks();
    }, [user?.id]);

    const handleTaskClick = async (taskId: string, actionUrl: string | null) => {
        if (completedIds.has(taskId) || loadingAction === taskId) return;

        setLoadingAction(taskId);
        try {
            // In real TMA, we would open the URL and check back
            if (actionUrl) {
                window.open(actionUrl, '_blank');
            }

            if (actionUrl) {
                window.open(actionUrl, '_blank');
            }

            // Secure API Call
            const updatedUser = await api.completeTask(taskId);

            if (updatedUser) {
                setCompletedIds(prev => new Set([...Array.from(prev), taskId]));
                onUpdate(updatedUser as any);

                // Trigger Visual Toast
                addToast({
                    type: 'SUCCESS',
                    message: 'Deed Synchronized! +1,000 Frost'
                });

                // Trigger Telegram Notification (Async)
                const task = tasks.find(t => t.id === taskId);
                if (task) {
                    sendTelegramNotification(
                        (window as any).Telegram?.WebApp?.initDataUnsafe?.user?.id || '12345',
                        notifyTaskComplete(user.username, task.title, task.reward)
                    );
                }
            } else {
                console.error('Task sync failed');
                addToast({ type: 'ERROR', message: 'Sync failed. Try again.' });
            }
        } finally {
            setLoadingAction(null);
        }
    };

    return (
        <div className="px-6 pt-20 pb-32 animate-fadeIn relative z-10 h-full overflow-y-auto custom-scrollbar">
            <HolidayLights />
            <SnowSystem />
            <div className="flex items-center gap-3 mb-2">
                <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Clipboard.png" size={42} fallbackIcon={ClipboardList} />
                <h2 className="text-4xl font-mono font-bold text-white tracking-tighter">Deeds</h2>
            </div>
            <p className="text-mono-light text-xs tracking-widest uppercase mb-8">Winter Protocols</p>
            <div className="mb-8">
                <GhostLabel text="Daily Log" />
                <div className="void-glass p-0 rounded-2xl overflow-hidden border border-white/10 relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent opacity-50" />
                    <div className="p-5 flex justify-between items-center relative z-10">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-cyan-500/20 rounded-xl flex items-center justify-center border border-cyan-500/30 text-white">
                                <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Calendar.png" size={32} fallbackIcon={Calendar} />
                            </div>
                            <div>
                                <div className="text-sm font-bold text-white mb-1">Daily Check-in</div>
                                <div className="text-xs text-cyan-300 font-mono">+1,000 Frost</div>
                            </div>
                        </div>
                        <button
                            onClick={() => handleTaskClick('daily_checkin', null)}
                            disabled={completedIds.has('daily_checkin')}
                            className={`px-4 py-2 text-xs font-bold rounded-lg uppercase tracking-wider transition-transform active:scale-95 ${completedIds.has('daily_checkin') ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-white text-black hover:bg-cyan-50 shadow-[0_0_15px_rgba(255,255,255,0.3)]'}`}
                        >
                            {completedIds.has('daily_checkin') ? 'DONE' : 'Claim'}
                        </button>
                    </div>
                    <div className="bg-white/5 p-3 flex justify-between gap-1">
                        {[1, 2, 3, 4, 5, 6, 7].map(day => (
                            <div key={day} className={`h-1.5 flex-1 rounded-full ${day === 1 ? 'bg-cyan-400 shadow-[0_0_5px_cyan]' : 'bg-white/10'}`} />
                        ))}
                    </div>
                </div>
            </div>
            <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
                {['ALL', 'SOCIAL', 'PARTNER'].map(tab => (
                    <button key={tab} onClick={() => setTaskTab(tab as any)} className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all ${taskTab === tab ? 'bg-white text-black border-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' : 'bg-transparent text-white/50 border-white/10 hover:border-white/30'}`}>{tab}</button>
                ))}
            </div>
            <div className="space-y-3">
                {tasks.filter(t => t.id !== 'daily_checkin' && (taskTab === 'ALL' || t.type === taskTab)).map(task => {
                    const isCompleted = completedIds.has(task.id);
                    return (
                        <div
                            key={task.id}
                            onClick={() => handleTaskClick(task.id, task.action_url)}
                            className={`void-glass p-4 rounded-xl flex items-center justify-between group active:scale-[0.98] transition-all border ${isCompleted ? 'border-green-500/20 opacity-70' : 'border-white/5 hover:border-white/20 cursor-pointer'}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                                    <Icon3D
                                        src={task.icon_url?.startsWith('http') ? task.icon_url : "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Clipboard.png"}
                                        size={32}
                                        className={isCompleted ? "" : "grayscale group-hover:grayscale-0 transition-all"}
                                        fallbackIcon={ClipboardList}
                                    />
                                </div>
                                <div>
                                    <div className="font-bold text-white text-sm mb-1">{task.title}</div>
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-3 h-3 rounded-full bg-white/20 flex items-center justify-center"><Snowflake size={8} /></div>
                                        <span className="text-[10px] font-mono text-mono-light tracking-wider">+{Number(task.reward).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isCompleted ? 'bg-green-500/20 text-green-400' : 'bg-white/10 text-white group-hover:bg-white/20'}`}>
                                {isCompleted ? <CheckCircle2 size={16} /> : <ChevronRight size={16} />}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
