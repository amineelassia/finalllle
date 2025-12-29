import React from 'react';
import { Zap, Snowflake, Pickaxe, Rocket, Stars } from 'lucide-react';
import { UserProfile, ViewState } from '../../types';
import { Panel } from '../../components/ui/Panel';
import { Icon3D } from '../../components/ui/Icon3D';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';

import { supabase } from '../../lib/supabase';
import { api } from '../../lib/api';
import { useTonConnectUI } from '@tonconnect/ui-react';

const MERCHANT_WALLET = 'UQBAI4p8k39kr1ZSFI438iXA-ABLmTquYZ39uE5q-u77vfO8';

interface MiningViewProps {
    user: UserProfile;
    startMining: () => void;
    claimMining: () => void;
    setView: (v: ViewState) => void;
}

export const MiningView: React.FC<MiningViewProps> = ({ user, startMining, claimMining, setView }) => {
    const [tonConnectUI] = useTonConnectUI();

    // ... existing math ...
    const isActive = user.miningActive;
    const isReady = isActive && Date.now() >= user.miningEndTime;
    const timeLeft = Math.max(0, user.miningEndTime - Date.now());
    const h = Math.floor(timeLeft / 3600000);
    const m = Math.floor((timeLeft % 3600000) / 60000);
    const s = Math.floor((timeLeft % 60000) / 1000);
    const timeString = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    const totalTime = 4 * 60 * 60 * 1000;
    const progress = isActive ? Math.min(100, ((totalTime - timeLeft) / totalTime) * 100) : 0;

    const handleSolarFlarePurchase = async () => {
        if (!tonConnectUI.connected) {
            return tonConnectUI.openModal();
        }

        const price = 1.0;
        const nanoTons = (price * 1000000000).toString();

        try {
            const result = await tonConnectUI.sendTransaction({
                validUntil: Math.floor(Date.now() / 1000) + 600,
                messages: [{
                    address: MERCHANT_WALLET,
                    amount: nanoTons,
                    payload: '',
                }]
            });

            // In a real app, you'd verify the transaction on backend
            // For now, we assume success if wallet returns success, but DO NOT insert into DB from client
            alert('Solar Flare Activated! (Transaction sent, waiting for backend indexer)');
            // api.verifyTransaction(result.boc); // Future Implementation
        } catch (e) {
            console.error(e);
            alert('Transaction Failed');
        }
    };

    const handleStartMining = async () => {
        try {
            await api.startMining();
            startMining(); // Optimistic update or refresh user
        } catch (e) { console.error(e); }
    };

    const handleClaimMining = async () => {
        try {
            await api.claimMining();
            claimMining(); // Optimistic update or refresh user
        } catch (e) { console.error(e); }
    };

    return (
        <div className="flex flex-col h-full px-6 pt-20 pb-32 animate-fadeIn relative z-10 overflow-y-auto custom-scrollbar">
            {/* ... Effects ... */}
            <HolidayLights />
            <SnowSystem />
            <div className="flex items-center gap-3 mb-2">
                <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Pick.png" size={42} fallbackIcon={Pickaxe} />
                <h2 className="text-4xl font-mono font-bold text-white tracking-tighter">Frost Lab</h2>
            </div>
            <p className="text-mono-light text-xs tracking-widest uppercase mb-8">Passive Accumulation</p>

            {/* ... Panel Code ... */}
            <Panel className="mb-4 bg-white/5 border-white/10 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-20"><Snowflake size={100} /></div>
                <div className="flex flex-col items-center justify-center py-6 relative z-10">
                    <div className="w-32 h-32 mb-6 relative">
                        <div className={`absolute inset-0 bg-cyan-500/20 rounded-full blur-xl transition-all duration-1000 ${isActive ? 'scale-110 opacity-60' : 'scale-90 opacity-0'}`} />
                        <Icon3D
                            src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Natural%20environment/Snowflake.png"
                            size={128}
                            className={`transition-transform duration-[10s] ${isActive ? 'animate-[spin_10s_linear_infinite]' : 'grayscale opacity-80'}`}
                            fallbackIcon={Snowflake}
                        />
                    </div>
                    <div className="text-xs font-mono text-cyan-300 uppercase tracking-widest mb-1">{isActive ? (isReady ? 'STORAGE FULL' : 'GENERATING...') : 'OFFLINE'}</div>
                    <div className="text-5xl font-mono font-bold text-white mb-2 drop-shadow-md">{Math.floor(user.claimableAmount).toLocaleString()}</div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5 mb-2 max-w-[200px]">
                        <div className={`h-full transition-all duration-1000 ease-linear ${isReady ? 'bg-cyan-400 shadow-[0_0_10px_cyan]' : 'bg-white'}`} style={{ width: `${isReady ? 100 : progress}%` }} />
                    </div>
                    <div className="text-[10px] font-mono text-mono-dim h-4">{isActive && !isReady ? timeString : ''}</div>
                </div>
            </Panel>

            <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="void-glass p-3 rounded-xl flex flex-col items-center justify-center border border-white/5">
                    <div className="text-[10px] text-mono-dim uppercase tracking-wider mb-1">Yield Rate</div>
                    <div className="text-xl font-bold text-white flex items-center gap-1">2.5 <span className="text-xs text-mono-light font-normal">/ sec</span></div>
                </div>
                <div className="void-glass p-3 rounded-xl flex flex-col items-center justify-center border border-white/5">
                    <div className="text-[10px] text-mono-dim uppercase tracking-wider mb-1">Cycle Time</div>
                    <div className="text-xl font-bold text-white">4h</div>
                </div>
            </div>

            <button
                onClick={async () => {
                    if (!isActive) await handleStartMining();
                    else if (isReady) await handleClaimMining();
                }}
                disabled={(isActive && !isReady)}
                className={`w-full py-4 rounded-xl font-mono font-bold text-sm tracking-widest uppercase transition-all mb-4 flex items-center justify-center gap-2 ${!isActive ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:scale-[1.02] active:scale-[0.98]' : isReady ? 'bg-cyan-400 text-black animate-pulse shadow-[0_0_30px_cyan]' : 'bg-white/5 text-white/40 border border-white/10 cursor-not-allowed'}`}
            >
                {!isActive ? (<>Start Extraction <Zap size={16} /></>) : isReady ? (<>Claim Frost <Snowflake size={16} /></>) : (<>Extracting...</>)}
            </button>

            <div className="mb-8 relative group">
                <div className="absolute inset-0 bg-yellow-500/20 rounded-2xl blur-md opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="void-glass p-4 rounded-2xl border border-yellow-500/30 flex items-center justify-between relative z-10 hover:border-yellow-500/60 transition-colors cursor-pointer active:scale-[0.98]">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center border border-yellow-500/20 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                            <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Travel%20and%20places/Rocket.png" size={32} fallbackIcon={Rocket} />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-bold text-white">Solar Flare</span>
                                <span className="px-1.5 py-0.5 bg-yellow-500 text-black text-[9px] font-bold rounded uppercase tracking-wider">Premium</span>
                            </div>
                            <div className="text-[10px] text-yellow-200/70 font-mono tracking-tight">x2 Mining Speed (1h)</div>
                        </div>
                    </div>
                    <button onClick={handleSolarFlarePurchase} className="px-4 py-2 bg-[#FCD34D] text-black text-[10px] font-bold uppercase tracking-widest rounded-lg shadow-[0_0_15px_rgba(252,211,77,0.4)] hover:scale-105 active:scale-95 transition-all">1 TON</button>
                </div>
            </div>

            <div className="border-t border-white/10 pt-6">
                <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Upgrades</span>
                    <span className="text-[10px] text-cyan-300 cursor-pointer">View All</span>
                </div>
                <div onClick={() => setView(ViewState.SHOP)} className="void-glass p-3 rounded-xl flex items-center gap-4 border border-white/5 active:scale-[0.98] transition-transform">
                    <div className="w-12 h-12 bg-white/5 rounded-lg flex items-center justify-center p-1">
                        <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Activities/Crystal%20Ball.png" size={32} fallbackIcon={Stars} />
                    </div>
                    <div className="flex-1">
                        <div className="text-sm font-bold text-white">Ice Globe</div>
                        <div className="text-[10px] text-mono-dim">Passive +5/sec Mining</div>
                    </div>
                    <div className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold text-white">10K</div>
                </div>
            </div>
        </div>
    );
};
