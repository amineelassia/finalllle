import React, { useState, useRef, useEffect } from 'react';
import { ShoppingBag, Timer, Snowflake, Flame, Bell } from 'lucide-react';
import { UserProfile, ViewState } from '../../types';
import { HolidayLights, SnowSystem, SnowParticle } from '../../components/ui/HolidayEffects';
import { Icon3D } from '../../components/ui/Icon3D';
import { api } from '../../lib/api';
import { useNotifications } from '../notifications/NotificationContext';

interface VoidSolsticeViewProps {
    user: UserProfile;
    setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
    setView: (v: ViewState) => void;
}

export const VoidSolsticeView: React.FC<VoidSolsticeViewProps> = ({ user, setUser, setView }) => {
    const { unreadCount } = useNotifications();

    // Event State
    const [clicks, setClicks] = useState<{ id: number, x: number, y: number, text?: string, color?: string, combo?: number }[]>([]);
    const [ripples, setRipples] = useState<{ id: number }[]>([]);

    // Server Sync State
    const pendingTaps = useRef(0);
    const isSyncing = useRef(false);

    useEffect(() => {
        const interval = setInterval(async () => {
            if (pendingTaps.current > 0 && !isSyncing.current) {
                const count = pendingTaps.current;
                pendingTaps.current = 0; // Reset immediately
                isSyncing.current = true;

                try {
                    const updatedUser = await api.tap(count);
                    // Reconcile state? simpler to just update balance/energy if needed, 
                    // but optimistic UI is smoother. We might overwrite if we just set user.
                    // Ideally we only sync if the diff is large. For now, let's update.
                    setUser(prev => ({ ...prev, balance: updatedUser.balance, energy: updatedUser.energy }));
                } catch (e) {
                    console.error("Tap sync failed", e);
                    // Revert? (Optional: subtract balance)
                } finally {
                    isSyncing.current = false;
                }
            }
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    // Combo State
    const [combo, setCombo] = useState(0);
    const comboTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastTapTime = useRef(0);

    const handleTap = (e: React.MouseEvent | React.TouchEvent) => {
        const isEmpty = user.energy < 2;
        const touch = 'touches' in e ? e.touches[0] : e as React.MouseEvent;
        const now = Date.now();

        if (window.navigator?.vibrate) window.navigator.vibrate([10, 30, 10]);

        // -- Combo Logic --
        let newCombo = combo;
        if (now - lastTapTime.current < 400) {
            newCombo = combo + 1;
        } else {
            newCombo = 1;
        }
        setCombo(newCombo);
        lastTapTime.current = now;

        if (comboTimer.current) clearTimeout(comboTimer.current);
        comboTimer.current = setTimeout(() => setCombo(0), 1000);

        const intensityScale = Math.min(1 + newCombo * 0.02, 1.2);
        const target = e.currentTarget as HTMLElement;
        target.animate([
            { transform: 'scale(1)', filter: 'brightness(1) drop-shadow(0 0 0px rgba(255,255,255,0))' },
            { transform: `scale(${0.94 / intensityScale})`, filter: 'brightness(1.8) drop-shadow(0 0 30px rgba(255,255,255,0.6))' },
            { transform: `scale(${1.02 * intensityScale})`, filter: 'brightness(1.2) drop-shadow(0 0 15px rgba(255,255,255,0.3))' },
            { transform: 'scale(1)', filter: 'brightness(1) drop-shadow(0 0 0px rgba(255,255,255,0))' }
        ], {
            duration: 300,
            easing: 'cubic-bezier(0.19, 1, 0.22, 1)',
            fill: 'none'
        });

        // Ripple
        const rid = now;
        setRipples(prev => [...prev, { id: rid }]);
        setTimeout(() => setRipples(prev => prev.filter(r => r.id !== rid)), 600);

        if (isEmpty) return;

        // Reward
        const finalReward = 1;

        // Queue for Server
        pendingTaps.current += 1;

        let tapColor = '#ffffff';
        if (newCombo >= 10) tapColor = '#a5f3fc'; // Light Cyan
        if (newCombo >= 25) tapColor = '#22d3ee'; // Cyan
        if (newCombo >= 50) tapColor = '#e879f9'; // Magenta

        const id = now + Math.random();
        setClicks(prev => [
            ...prev,
            { id, x: touch.clientX, y: touch.clientY, text: `+${finalReward}`, color: tapColor, combo: newCombo },
            { id: id + 1, x: touch.clientX + (Math.random() * 40 - 20), y: touch.clientY + (Math.random() * 40 - 20), color: '#ffffff' }
        ]);
        setTimeout(() => setClicks(prev => prev.filter(c => c.id !== id && c.id !== id + 1)), 800);

        setUser(prev => ({ ...prev, balance: prev.balance + finalReward, energy: prev.energy - 2 }));
    };

    const energyPercent = user.maxEnergy > 0 ? (user.energy / user.maxEnergy) * 100 : 0;
    const ringSpeed = Math.max(2, 20 - combo * 0.5);
    let comboColor = '#ffffff';
    let comboScale = 1 + Math.min(combo, 30) * 0.02;

    if (combo >= 40) { comboColor = '#e879f9'; }
    else if (combo >= 16) { comboColor = '#22d3ee'; }

    return (
        <div className="flex flex-col h-full items-center justify-center relative select-none touch-none z-10 overflow-hidden">
            {/* Dynamic Aurora Background */}
            <div className="absolute inset-0 bg-black z-0">
                <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_0%,_#1e1b4b_0%,_transparent_70%)] opacity-80 animate-pulse-slow"></div>
                <div className="absolute top-[30%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-cyan-900/10 rounded-full blur-[120px] pointer-events-none"></div>
                <div className="absolute bottom-0 right-0 w-[80%] h-[60%] bg-[radial-gradient(circle_at_100%_100%,_#312e81_0%,_transparent_60%)] opacity-60"></div>
            </div>

            {/* Profile Link */}
            <div onClick={() => setView(ViewState.PROFILE)} className="absolute top-6 left-6 z-50 flex items-center gap-3 animate-fadeIn cursor-pointer hover:opacity-80 transition-opacity group">
                <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.3)] group-hover:border-cyan-500/30 transition-colors">
                    <span className="text-sm font-bold text-white">{(user?.username || 'O').substring(0, 1).toUpperCase()}</span>
                </div>
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-white tracking-wide drop-shadow-md">{user?.username || 'Operative'}</span>
                    <span className="text-[10px] text-white/50 font-mono tracking-wider flex items-center gap-1">
                        LVL {user?.level || 1}
                        <span className="w-1 h-1 rounded-full bg-cyan-500"></span>
                    </span>
                </div>
            </div>

            {/* Shop & Notification Links */}
            <div className="absolute top-6 right-6 z-50 flex items-center gap-3 animate-fadeIn">
                <button
                    onClick={() => setView(ViewState.NOTIFICATIONS)}
                    className="relative w-10 h-10 flex items-center justify-center rounded-full bg-white/5 border border-white/10 backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.3)] active:scale-95 transition-all group hover:bg-white/10"
                >
                    <Bell size={18} className="text-white group-hover:text-cyan-200 transition-colors" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-[8px] font-bold text-white border-2 border-black animate-bounce shadow-[0_0_5px_rgba(239,68,68,0.5)]">
                            {unreadCount}
                        </span>
                    )}
                </button>
                <button onClick={() => setView(ViewState.SHOP)} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-md shadow-[0_0_15px_rgba(0,0,0,0.3)] active:scale-95 transition-all group hover:bg-white/10 hover:border-white/20">
                    <ShoppingBag size={16} className="text-white group-hover:text-cyan-200 transition-colors" />
                    <span className="text-xs font-bold text-white group-hover:text-cyan-200 transition-colors">MARKET</span>
                </button>
            </div>

            <HolidayLights />
            <SnowSystem />
            <div className="void-vignette" />

            {/* Main Balance Display */}
            <div className="absolute top-[12%] z-20 text-center w-full px-8">
                <div className="flex justify-center items-center gap-3 mb-2 opacity-80">
                    <div className="h-px w-8 bg-gradient-to-r from-transparent to-cyan-500/50"></div>
                    <span className="text-[10px] font-mono tracking-[0.25em] text-cyan-100/80 shadow-black drop-shadow-sm">TON VORTEX</span>
                    <div className="h-px w-8 bg-gradient-to-l from-transparent to-cyan-500/50"></div>
                </div>

                <div className="flex justify-center items-center gap-1.5 mb-6 text-white/40">
                    <Timer size={10} />
                    <span className="text-[9px] font-mono tracking-widest">12 DAYS LEFT</span>
                </div>

                <h1 className="text-6xl font-mono font-black text-white leading-none tracking-tighter drop-shadow-[0_0_40px_rgba(34,211,238,0.15)] transition-all duration-100 scale-100 hover:scale-105">
                    {(user?.balance || 0).toLocaleString()}
                </h1>
            </div>

            {/* Central Snowman Tap Target */}
            <div className="relative z-30 cursor-pointer tap-highlight mt-16">
                <div onMouseDown={handleTap} onTouchStart={handleTap} className="relative w-[320px] h-[320px] flex items-center justify-center group">
                    {combo > 1 && (
                        <div
                            className="absolute -top-20 z-50 font-black italic tracking-tighter pointer-events-none transition-all duration-75"
                            style={{
                                color: comboColor,
                                transform: `scale(${comboScale}) rotate(${Math.sin(combo) * 5}deg)`,
                                textShadow: `0 0 20px ${comboColor}80, 0 0 10px black`
                            }}
                        >
                            <div className="flex flex-col items-center">
                                <span className="text-6xl drop-shadow-2xl">x{combo}</span>
                                <span className="text-xs font-mono tracking-widest bg-black/60 px-2 py-0.5 rounded border border-white/10 backdrop-blur-sm">COMBO</span>
                            </div>
                        </div>
                    )}

                    {ripples.map(r => (<div key={r.id} className="absolute inset-0 border border-cyan-400/30 rounded-full animate-ripple-out pointer-events-none" />))}

                    {/* Frosty Backdrop */}
                    <div className="absolute inset-8 rounded-full bg-gradient-to-b from-cyan-900/10 to-transparent backdrop-blur-[2px] border border-white/5 shadow-[0_0_80px_rgba(34,211,238,0.05)]" />

                    {/* Rotating Elements */}
                    <div className="absolute inset-4 rounded-full border border-dashed border-white/10 pointer-events-none opacity-30" style={{ animation: `spin ${ringSpeed * 2}s linear infinite` }} />
                    <div className="absolute inset-0 rounded-full border border-dotted border-cyan-500/10 pointer-events-none opacity-30" style={{ animation: `spin ${ringSpeed * 3}s linear infinite reverse` }} />

                    {/* The Snowman */}
                    <div className="relative z-10 transition-transform duration-75 group-active:scale-95 group-active:rotate-1 origin-bottom">
                        <div className="absolute inset-0 bg-cyan-400/10 blur-[60px] rounded-full animate-pulse-slow mix-blend-screen" />
                        <Icon3D
                            src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Travel%20and%20places/Snowman.png"
                            size={260}
                            className="filter drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] contrast-110 brightness-105 animate-float"
                            fallbackIcon={Snowflake}
                        />
                    </div>
                </div>
            </div>

            {/* Energy Bar */}
            <div className="absolute bottom-32 w-full px-8 z-20 max-w-md">
                <div className="flex justify-between items-end mb-2 px-1">
                    <div className="flex items-center gap-1.5">
                        <div className={`p-1 rounded bg-white/5 border border-white/5 ${user.energy < 100 ? "text-red-400" : "text-cyan-400"}`}>
                            <Flame size={10} fill="currentColor" />
                        </div>
                        <span className="text-[10px] font-mono font-bold text-mono-light uppercase tracking-widest">
                            Energy Grid
                        </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-white">{Math.floor(energyPercent)}%</span>
                </div>

                {/* Segmented Energy Bar */}
                <div className="w-full h-3 bg-black/60 backdrop-blur-md rounded-full overflow-hidden border border-white/10 p-0.5 flex gap-0.5 shadow-inner">
                    {[...Array(10)].map((_, i) => (
                        <div
                            key={i}
                            className={`h-full flex-1 rounded-sm transition-all duration-300 ${i < (energyPercent / 10) ? (user.energy < 200 ? 'bg-red-500 shadow-[0_0_10px_red]' : 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]') : 'bg-white/5'}`}
                            style={{ opacity: i < (energyPercent / 10) ? 1 : 0.2 }}
                        />
                    ))}
                </div>
            </div>
            {clicks.map(c => <SnowParticle key={c.id} x={c.x} y={c.y} text={c.text} color={c.color} combo={c.combo} />)}
        </div>
    );
};
