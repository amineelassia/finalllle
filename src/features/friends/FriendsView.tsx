import React, { useState, useEffect } from 'react';
import { Gift, ClipboardList, ExternalLink, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { UserProfile } from '../../types';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';
import { Icon3D } from '../../components/ui/Icon3D';
import { GhostLabel } from '../../components/ui/GhostLabel';
import { api } from '../../lib/api';

export const FriendsView: React.FC<{ user: UserProfile }> = ({ user }) => {
    const [referrals, setReferrals] = useState<any[]>([]);
    const [stats, setStats] = useState({ count: 0, earned: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReferrals = async () => {
            if (!user.id) return;
            setLoading(true);

            try {
                const { referrals, totalEarned } = await api.getReferrals();

                setReferrals(referrals.map((r: any) => ({
                    id: r.id,
                    username: r.username,
                    earned: Math.floor((r.balance || 0) * 0.1), // 10% display
                    tier: 'B'
                })));
                setStats({ count: referrals.length, earned: totalEarned });
            } catch (e) {
                console.error(e);
            }

            setLoading(false);
        };

        fetchReferrals();
    }, [user.id]);

    const inviteLink = `https://t.me/FluxAirdrobot?start=${user.id}`;

    const copyLink = () => {
        navigator.clipboard.writeText(inviteLink);
        alert('Link copied to clipboard!');
    };
    return (
        <div className="px-6 pt-20 pb-32 animate-fadeIn relative z-10 h-full overflow-y-auto custom-scrollbar">
            <HolidayLights />
            <SnowSystem />

            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
                <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Wrapped%20Gift.png" size={52} fallbackIcon={Gift} />
                <div>
                    <h2 className="text-3xl font-mono font-bold text-white tracking-tighter leading-none">ALLIANCE</h2>
                    <span className="text-[10px] font-mono text-cyan-300 tracking-widest uppercase">Referral Network</span>
                </div>
            </div>

            {/* Invite Card */}
            <div className="mt-8 mb-8 relative group">
                <div className="absolute inset-0 bg-cyan-500/10 rounded-2xl blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
                <div className="void-glass p-5 rounded-2xl border border-cyan-500/30 flex flex-col items-center relative z-10">
                    <div className="w-20 h-20 mb-4 relative">
                        <div className="absolute inset-0 bg-white/20 rounded-full blur-xl animate-pulse-slow" />
                        <Icon3D
                            src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Handshake.png"
                            size={80}
                            className="animate-float"
                            fallbackIcon={Users}
                        />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-1">Invite Operatives</h3>
                    <p className="text-xs text-mono-light text-center mb-4 max-w-[200px]">
                        Earn <span className="text-cyan-300 font-bold">10%</span> of their mining output forever.
                    </p>

                    <div className="flex gap-2 w-full">
                        <button
                            onClick={copyLink}
                            className="flex-1 py-3 bg-white text-black text-xs font-bold rounded-xl uppercase tracking-wider hover:bg-cyan-50 shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            Copy Link <ClipboardList size={14} />
                        </button>
                        <button
                            onClick={() => window.open(`https://t.me/share/url?url=${encodeURIComponent(inviteLink)}&text=${encodeURIComponent('Join me in Flux Airdrop! Optimize your extraction.')}`)}
                            className="w-12 bg-white/10 rounded-xl flex items-center justify-center border border-white/10 hover:bg-white/20 active:scale-95 transition-all"
                        >
                            <ExternalLink size={18} className="text-white" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 gap-3 mb-8">
                <div className="void-glass p-3 rounded-xl border border-white/5 flex flex-col items-center">
                    <span className="text-[9px] text-mono-dim uppercase tracking-widest mb-1">Network Size</span>
                    <span className="text-xl font-bold text-white">{stats.count}</span>
                </div>
                <div className="void-glass p-3 rounded-xl border border-white/5 flex flex-col items-center">
                    <span className="text-[9px] text-mono-dim uppercase tracking-widest mb-1">Total Earned</span>
                    <span className="text-xl font-bold text-white">{(stats.earned / 1000).toFixed(1)}K</span>
                </div>
            </div>

            <GhostLabel text="Active Operatives" />
            <div className="space-y-3">
                {referrals.length === 0 && !loading && (
                    <div className="text-center py-8 text-mono-dim text-xs font-mono">
                        NO ALLIES DETECTED. SPREAD THE LINK.
                    </div>
                )}
                {referrals.map((f, i) => (
                    <div key={f.id} className="void-glass p-4 rounded-xl flex items-center justify-between group border border-white/5 hover:border-white/20 transition-all active:scale-[0.99]">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-800 to-black flex items-center justify-center border border-white/10 shadow-inner relative">
                                {i % 2 === 0 ? (
                                    <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Man%20Technologist.png" size={28} />
                                ) : (
                                    <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Woman%20Technologist.png" size={28} />
                                )}
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-cyan-900 border border-cyan-500 flex items-center justify-center text-[8px] font-bold text-cyan-200">
                                    {f.tier}
                                </div>
                            </div>
                            <div>
                                <div className="text-sm font-bold text-white leading-tight">{f.username}</div>
                                <div className="text-[10px] text-mono-dim flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                    Active Extraction
                                </div>
                            </div>
                        </div>

                        <div className="text-right">
                            <div className="text-xs font-mono font-bold text-cyan-300">+{f.earned.toLocaleString()}</div>
                            <div className="text-[9px] text-mono-dim">Potential</div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
