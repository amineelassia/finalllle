import React, { useState, useEffect } from 'react';
import { Shield } from 'lucide-react';
import { UserProfile, ViewState } from '../../types';
import { supabase } from '../../lib/supabase';
import { Icon3D } from '../../components/ui/Icon3D';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';
import { api } from '../../lib/api';

export const LeaderboardView: React.FC<{ user: UserProfile; setView: (v: ViewState) => void }> = ({ user, setView }) => {
    const [filter, setFilter] = useState<'GLOBAL' | 'FRIENDS'>('GLOBAL');
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            setLoading(true);
            try {
                const data = await api.getLeaderboard();
                if (data) {
                    setLeaderboard(data.map((u: any, i: number) => ({
                        ...u,
                        rank: i + 1,
                        // Map vip_status to badge if available, otherwise use rank logic
                        badge: u.vip_status && u.vip_status !== 'NONE' ? u.vip_status : (i === 0 ? 'LEGEND' : (i < 5 ? 'ELITE' : null))
                    })));
                }
            } catch (e) {
                console.error(e);
            }
            setLoading(false);
        };
        fetchLeaderboard();
    }, [filter]);

    const top3 = leaderboard.slice(0, 3);
    const rest = leaderboard.slice(3);

    if (loading && leaderboard.length === 0) {
        return <div className="h-full flex items-center justify-center font-mono animate-pulse">SYNCING DATA...</div>;
    }

    // Handle case where we have fewer than 3 users
    const displayTop3 = [...top3];
    while (displayTop3.length < 3) {
        displayTop3.push({ id: `placeholder_${displayTop3.length}`, username: 'Searching...', balance: 0, rank: displayTop3.length + 1 });
    }

    return (
        <div className="px-6 pt-12 pb-32 animate-fadeIn relative z-10 h-full overflow-y-auto custom-scrollbar">
            <HolidayLights />
            <SnowSystem />

            {/* Dynamic Background for Leaderboard */}
            <div className="absolute top-0 left-0 right-0 h-[400px] bg-gradient-to-b from-[#1a237e] via-[#000000] to-transparent opacity-40 z-0 pointer-events-none" />

            {/* Header with League Info */}
            <div className="flex flex-col items-center mb-6 relative z-20">
                <div className="flex items-center gap-2 mb-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                    <Shield size={12} className="text-cyan-300" />
                    <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-widest">Diamond League</span>
                </div>
                <h2 className="text-4xl font-mono font-bold text-white tracking-tighter leading-none text-center drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] mb-6">
                    LEADERBOARD
                </h2>

                <div className="flex bg-[#111111] p-1 rounded-xl border border-white/10 shadow-lg">
                    <button
                        onClick={() => setFilter('GLOBAL')}
                        className={`px-8 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${filter === 'GLOBAL' ? 'bg-white text-black shadow-lg scale-105' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                    >
                        Global
                    </button>
                    <button
                        onClick={() => setFilter('FRIENDS')}
                        className={`px-8 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all duration-300 ${filter === 'FRIENDS' ? 'bg-white text-black shadow-lg scale-105' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
                    >
                        Alliance
                    </button>
                </div>
            </div>

            {/* Podium Section */}
            <div className="flex justify-center items-end gap-3 mb-10 px-2 min-h-[220px]">
                {/* 2nd Place */}
                <div className="flex flex-col items-center relative -mb-4 group w-1/3">
                    <div className="relative z-10 animate-float" style={{ animationDelay: '0.5s' }}>
                        <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Man%20Astronaut.png" size={64} />
                        <div className="absolute -bottom-2 -right-2 bg-slate-200 text-black font-black text-xs w-6 h-6 rounded-full flex items-center justify-center border-2 border-slate-400 shadow-lg">2</div>
                    </div>
                    <div className="w-full h-32 bg-gradient-to-b from-slate-800/80 to-transparent rounded-t-2xl border-t border-x border-slate-500/30 flex flex-col items-center justify-start pt-8 shadow-[0_0_30px_rgba(255,255,255,0.05)] backdrop-blur-md relative overflow-hidden mt-[-10px]">
                        <div className="absolute inset-0 bg-slate-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="text-xs font-bold text-slate-200 truncate max-w-[80%] mb-1">{displayTop3[1].username}</span>
                        <div className="text-[9px] font-mono text-slate-400">
                            {(displayTop3[1].balance / 1000).toFixed(1)}k
                        </div>
                    </div>
                </div>

                {/* 1st Place */}
                <div className="flex flex-col items-center z-20 group w-1/3">
                    <div className="relative z-10 mb-2 animate-float">
                        <div className="absolute inset-0 bg-yellow-500/30 blur-2xl rounded-full" />
                        <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Person%20Mage.png" size={88} className="relative z-10" />
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20">
                            <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Crown.png" size={48} className="drop-shadow-[0_0_15px_gold]" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 bg-yellow-400 text-black font-black text-sm w-8 h-8 rounded-full flex items-center justify-center border-2 border-white shadow-[0_0_20px_rgba(234,179,8,0.6)] z-20">1</div>
                    </div>
                    <div className="w-full h-40 bg-gradient-to-b from-yellow-900/40 to-transparent rounded-t-2xl border-t border-x border-yellow-500/50 flex flex-col items-center justify-start pt-10 shadow-[0_0_50px_rgba(234,179,8,0.15)] backdrop-blur-xl relative overflow-hidden mt-[-15px]">
                        <div className="absolute inset-0 bg-gradient-to-b from-yellow-500/10 to-transparent animate-pulse-slow" />
                        <span className="text-sm font-bold text-yellow-100 truncate max-w-[90%] mb-1">{displayTop3[0].username}</span>
                        <div className="px-3 py-1 bg-yellow-900/50 rounded-full text-[10px] font-mono text-yellow-200 border border-yellow-500/50 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                            {(displayTop3[0].balance / 1000000).toFixed(2)}M
                        </div>
                    </div>
                </div>

                {/* 3rd Place */}
                <div className="flex flex-col items-center relative -mb-8 group w-1/3">
                    <div className="relative z-10 animate-float" style={{ animationDelay: '1s' }}>
                        <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Woman%20Astronaut.png" size={60} />
                        <div className="absolute -bottom-2 -right-2 bg-orange-700 text-white font-black text-xs w-6 h-6 rounded-full flex items-center justify-center border-2 border-orange-400 shadow-lg">3</div>
                    </div>
                    <div className="w-full h-28 bg-gradient-to-b from-orange-950/80 to-transparent rounded-t-2xl border-t border-x border-orange-700/30 flex flex-col items-center justify-start pt-8 shadow-[0_0_30px_rgba(251,146,60,0.05)] backdrop-blur-md relative overflow-hidden mt-[-10px]">
                        <div className="absolute inset-0 bg-orange-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <span className="text-xs font-bold text-orange-200 truncate max-w-[80%] mb-1">{displayTop3[2].username}</span>
                        <div className="text-[9px] font-mono text-orange-400">
                            {(displayTop3[2].balance / 1000).toFixed(1)}k
                        </div>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="space-y-3 pb-24">
                {rest.map((entry, index) => {
                    const isCurrentUser = entry.id === user.id;
                    return (
                        <div
                            key={entry.id}
                            className={`backdrop-blur-sm p-3 rounded-2xl flex items-center justify-between border transition-all active:scale-[0.98] group ${isCurrentUser ? 'bg-cyan-500/20 border-cyan-500/50 shadow-[0_0_15px_rgba(34,211,238,0.2)]' : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/10'}`}
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 flex items-center justify-center font-mono font-bold text-sm ${isCurrentUser ? 'text-cyan-400' : 'text-mono-dim'}`}>
                                    {entry.rank}
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-800 to-black p-0.5 border border-white/10">
                                        <Icon3D src={`https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/${index % 2 === 0 ? 'Person' : 'Man'}%20Technologist.png`} size={36} />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold text-white leading-none mb-1 group-hover:text-cyan-200 transition-colors">{entry.username}</span>
                                        {entry.badge ? (
                                            <span className="text-[8px] text-cyan-300 uppercase tracking-widest bg-cyan-900/30 px-1.5 py-0.5 rounded w-fit border border-cyan-500/20">{entry.badge}</span>
                                        ) : (
                                            <span className="text-[8px] text-mono-dim uppercase tracking-wider">Member</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-xs font-mono font-bold text-white group-hover:text-cyan-300 transition-colors">{(entry.balance).toLocaleString()}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
