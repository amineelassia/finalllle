import React from 'react';
import { Bell, Check, Trash2, ChevronLeft, Info, Trophy, Star, AlertCircle } from 'lucide-react';
import { useNotifications } from './NotificationContext';
import { ViewState } from '../../types';
import { Panel } from '../../components/ui/Panel';
import { Icon3D } from '../../components/ui/Icon3D';

export const NotificationView: React.FC<{ setView: (v: ViewState) => void }> = ({ setView }) => {
    const { notifications, markAsRead, unreadCount } = useNotifications();

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'REWARD': return <Trophy size={16} className="text-yellow-400" />;
            case 'VIP': return <Star size={16} className="text-purple-400" />;
            case 'ERROR': return <AlertCircle size={16} className="text-red-400" />;
            default: return <Info size={16} className="text-cyan-400" />;
        }
    };

    return (
        <div className="flex flex-col h-full bg-black/90 animate-fadeIn relative z-50">
            {/* Header */}
            <div className="px-6 pt-12 pb-6 flex items-center justify-between border-b border-white/10 bg-black/40 backdrop-blur-md">
                <button onClick={() => setView(ViewState.HOME)} className="p-2 -ml-2 rounded-full hover:bg-white/5 active:scale-95 transition-all">
                    <ChevronLeft size={24} />
                </button>
                <div className="text-center">
                    <h2 className="text-lg font-bold tracking-widest text-white uppercase italic">Signals</h2>
                    <p className="text-[10px] text-mono-dim uppercase tracking-widest font-mono">Archive Access</p>
                </div>
                <div className="w-10 flex justify-end">
                    {unreadCount > 0 && (
                        <div className="px-2 py-0.5 rounded bg-cyan-500 text-black text-[10px] font-bold shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                            {unreadCount}
                        </div>
                    )}
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-6 py-6 pb-24 custom-scrollbar">
                {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-mono-dim space-y-4">
                        <Bell size={48} className="opacity-20 translate-y-2" />
                        <span className="text-xs uppercase tracking-[0.2em]">Silence In The Void</span>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {notifications.map(notif => (
                            <div
                                key={notif.id}
                                onClick={() => !notif.isRead && markAsRead(notif.id)}
                                className={`group relative p-4 rounded-2xl border transition-all duration-300 ${notif.isRead ? 'bg-white/2 border-white/5 opacity-60' : 'bg-white/5 border-white/10 shadow-[0_0_20px_rgba(255,255,255,0.02)] border-l-cyan-500/50'}`}
                            >
                                <div className="flex items-start gap-4">
                                    <div className={`p-2 rounded-xl border ${notif.isRead ? 'bg-white/5 border-white/10' : 'bg-cyan-500/10 border-cyan-500/20 shadow-[0_0_10px_rgba(34,211,238,0.1)]'}`}>
                                        {getTypeIcon(notif.type)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <h3 className={`text-sm font-bold ${notif.isRead ? 'text-white/70' : 'text-white'}`}>{notif.title}</h3>
                                            <span className="text-[10px] font-mono text-mono-dim italic">
                                                {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <p className="text-xs text-mono-light line-clamp-2 leading-relaxed">{notif.message}</p>
                                    </div>
                                </div>
                                {!notif.isRead && (
                                    <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse shadow-[0_0_5px_cyan]" />
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-black/80 backdrop-blur-md border-t border-white/10 flex justify-center">
                <button
                    onClick={() => setView(ViewState.HOME)}
                    className="flex items-center gap-2 text-[10px] font-bold text-mono-dim uppercase tracking-[0.3em] hover:text-white transition-colors"
                >
                    <Check size={12} /> Mark All Read
                </button>
            </div>
        </div>
    );
};
