import React from 'react';
import { X, Shield, Trophy, Zap, Pickaxe, Wallet, ChevronRight, Lock } from 'lucide-react';
import { UserProfile, ViewState } from '../../types';
import { LEVEL_THRESHOLDS } from '../../constants';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';
import { Icon3D } from '../../components/ui/Icon3D';
import { GhostLabel } from '../../components/ui/GhostLabel';
import { TonWallet } from '../wallet/TonWallet';

interface ProfileViewProps {
    user: UserProfile;
    setView: (v: ViewState) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ user, setView }) => {
    const currentLevelData = LEVEL_THRESHOLDS.find(l => l.level === user.level) || LEVEL_THRESHOLDS[0];
    const nextLevelData = LEVEL_THRESHOLDS.find(l => l.level === user.level + 1);

    // Calculate progress
    let progress = 100;
    let nextLevelMin = user.balance;
    let currentLevelMin = 0;

    if (nextLevelData) {
        currentLevelMin = currentLevelData.min;
        nextLevelMin = nextLevelData.min;
        const range = nextLevelMin - currentLevelMin;
        const current = user.balance - currentLevelMin;
        progress = Math.min(100, Math.max(0, (current / range) * 100));
    }

    return (
        <div className="px-6 pt-12 pb-32 animate-fadeIn relative z-20 h-full overflow-y-auto custom-scrollbar">
            <HolidayLights />
            <SnowSystem />

            {/* Close Button */}
            <div className="absolute top-6 right-6 z-50">
                <button onClick={() => setView(ViewState.HOME)} className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all backdrop-blur-md border border-white/10">
                    <X size={20} className="text-white" />
                </button>
            </div>

            {/* Title */}
            <div className="flex items-center justify-center gap-3 mb-8">
                <h2 className="text-2xl font-mono font-bold text-white tracking-widest border-b border-cyan-500/50 pb-1">OPERATIVE ID</h2>
            </div>

            {/* Hero Avatar */}
            <div className="flex flex-col items-center mb-10 relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl" />

                <div className="relative mb-4 group">
                    <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-[#1a1a1a] to-black border border-white/20 flex items-center justify-center shadow-[0_0_40px_rgba(0,0,0,0.5)] z-10 relative overflow-hidden">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_#22d3ee_0%,_transparent_50%)] opacity-20" />
                        <Icon3D
                            src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Man%20Technologist.png"
                            size={96}
                            className="z-10 animate-float"
                        />
                    </div>
                    {/* Level Badge */}
                    <div className="absolute -bottom-3 -right-3 bg-white text-black font-black text-sm px-3 py-1 rounded-lg border-2 border-black z-20 shadow-lg transform rotate-[-5deg] group-hover:rotate-0 transition-transform">
                        LVL {user.level}
                    </div>
                </div>

                <div className="text-3xl font-black text-white mb-1 tracking-tight drop-shadow-md">{user.username}</div>

                <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full border border-white/5">
                    <Shield size={12} className="text-cyan-400" />
                    <span className="text-cyan-100 text-[10px] tracking-[0.2em] uppercase font-bold">{currentLevelData.name} Rank</span>
                </div>
            </div>

            {/* Progress Card */}
            <div className="mb-8">
                <div className="flex justify-between items-end mb-2 px-1">
                    <span className="text-[10px] font-mono text-mono-dim uppercase tracking-widest">Progression</span>
                    <span className="text-[10px] font-mono text-white">{Math.floor(progress)}%</span>
                </div>
                <div className="void-glass p-5 rounded-2xl border border-white/10 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10"><Trophy size={80} /></div>

                    <div className="relative z-10">
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <div className="text-xs text-mono-dim mb-1">Current Balance</div>
                                <div className="text-xl font-bold text-white font-mono">{user.balance.toLocaleString()}</div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-mono-dim mb-1">Target</div>
                                <div className="text-xl font-bold text-white/50 font-mono">
                                    {nextLevelData ? nextLevelData.min.toLocaleString() : 'MAX'}
                                </div>
                            </div>
                        </div>

                        <div className="w-full h-4 bg-black/40 rounded-full overflow-hidden border border-white/5 p-0.5">
                            <div
                                className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.5)] transition-all duration-1000 ease-out relative"
                                style={{ width: `${progress}%` }}
                            >
                                <div className="absolute inset-0 bg-white/30 animate-pulse" />
                            </div>
                        </div>
                        <div className="mt-2 text-[10px] text-center text-mono-dim font-mono">
                            {nextLevelData ? `${(nextLevelData.min - user.balance).toLocaleString()} Frost to ${nextLevelData.name}` : 'Maximum Clearance Level Reached'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 mb-8">
                <div className="void-glass p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                        <Zap size={16} />
                    </div>
                    <div className="text-center">
                        <div className="text-lg font-bold text-white">{user.maxEnergy.toLocaleString()}</div>
                        <div className="text-[9px] text-mono-dim uppercase tracking-widest">Max Energy</div>
                    </div>
                </div>
                <div className="void-glass p-4 rounded-xl border border-white/5 flex flex-col items-center justify-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center text-green-500">
                        <Pickaxe size={16} />
                    </div>
                    <div className="text-center">
                        <div className="text-lg font-bold text-white">{user.miningActive ? 'ACTIVE' : 'IDLE'}</div>
                        <div className="text-[9px] text-mono-dim uppercase tracking-widest">Generator</div>
                    </div>
                </div>
            </div>

            {/* Settings / Integrations */}
            <GhostLabel text="System Integrations" />
            <div className="space-y-3">
                <TonWallet />

                <div className="void-glass p-4 rounded-xl flex items-center justify-between active:scale-[0.98] transition-all border border-white/5 opacity-50 cursor-not-allowed">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                            <Shield size={20} className="text-white/50" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-white/50">Security Settings</div>
                            <div className="text-[10px] text-mono-dim tracking-wider">Coming Soon</div>
                        </div>
                    </div>
                    <Lock size={14} className="text-white/20" />
                </div>
            </div>

            <div className="mt-8 text-center">
                <span className="text-[9px] text-white/10 font-mono">ID: {user.id} • V 1.0.4 • SOLSTICE_BUILD</span>
            </div>
        </div>
    );
};
