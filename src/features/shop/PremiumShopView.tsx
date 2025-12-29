import React, { useState } from 'react';
import { UserProfile, VipItem, ViewState } from '../../types';
import { useAuth } from '../auth/AuthContext';
import { Sparkles, Zap, Crown, Key, Dices, Users, ShieldCheck, X, CheckCircle, ChevronLeft } from 'lucide-react';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { supabase } from '../../lib/supabase';
import { useNotifications } from '../notifications/NotificationContext';
import { sendTelegramNotification, notifyVipPurchase } from '../../lib/telegramBot';

interface PremiumShopViewProps {
    user: UserProfile;
    setView: (view: ViewState) => void;
}

// Enhanced VIP Item Data with Tags
const VIP_ITEMS: (VipItem & { tag?: string; tagColor?: string })[] = [
    {
        id: 'vip_status_life',
        name: 'Singularity Status',
        description: 'Golden Name, Avatar Frame, VIP Chat',
        priceTon: 10,
        durationSeconds: null,
        icon: <Crown className="w-8 h-8 text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]" />,
        color: 'from-amber-900/40 to-yellow-900/20 border-amber-500/50',
        benefits: ['Golden Username', 'Exclusive Avatar Frame', 'VIP Chat Access'],
        tag: 'LEGENDARY',
        tagColor: 'bg-amber-500'
    },
    {
        id: 'vip_harvester_7d',
        name: 'Void Harvester',
        description: '2x Passive Mining & Auto-claim (4h)',
        priceTon: 5,
        durationSeconds: 7 * 24 * 60 * 60,
        icon: <Zap className="w-6 h-6 text-purple-400" />,
        color: 'from-purple-900/40 to-indigo-900/20 border-purple-500/50',
        benefits: ['2x Mining Speed', 'Auto-claim every 4h'],
        tag: 'POPULAR',
        tagColor: 'bg-purple-500'
    },
    {
        id: 'vip_energy_24h',
        name: 'Stellar Overcharge',
        description: 'Instant Refill & 3x Recharge Speed',
        priceTon: 0.5,
        durationSeconds: 24 * 60 * 60,
        icon: <Sparkles className="w-6 h-6 text-yellow-400" />,
        color: 'from-yellow-900/40 to-orange-900/20 border-yellow-500/50',
        benefits: ['Instant 100% Energy', '3x Recharge Rate'],
        tag: 'STARTER',
        tagColor: 'bg-blue-500'
    },
    {
        id: 'vip_pass_30d',
        name: 'Wormhole Pass',
        description: 'Shop Discount & Early Access',
        priceTon: 8,
        durationSeconds: 30 * 24 * 60 * 60,
        icon: <Key className="w-6 h-6 text-pink-400" />,
        color: 'from-pink-900/40 to-rose-900/20 border-pink-500/50',
        benefits: ['10% Shop Discount', 'Early Access', 'No Ads']
    },
    {
        id: 'vip_luck_3d',
        name: 'Quantum Luck',
        description: '+5% Crit Chance & Better Drops',
        priceTon: 3,
        durationSeconds: 3 * 24 * 60 * 60,
        icon: <Dices className="w-6 h-6 text-emerald-400" />,
        color: 'from-emerald-900/40 to-teal-900/20 border-emerald-500/50',
        benefits: ['+5% Crit Click', '+10% Drop Rate']
    },
    {
        id: 'vip_council_seat',
        name: 'Council of the Void',
        description: 'Voting Rights & Rev Share',
        priceTon: 10,
        durationSeconds: null,
        icon: <Users className="w-6 h-6 text-white" />,
        color: 'from-gray-900/60 to-gray-800/40 border-white/30',
        benefits: ['Governance Voting', 'Dev Direct Line', 'Revenue Share'],
        tag: 'LIMITED',
        tagColor: 'bg-red-500'
    }
];

export const PremiumShopView: React.FC<PremiumShopViewProps> = ({ user, setView }) => {
    const [tonConnectUI] = useTonConnectUI();
    const { refreshUser } = useAuth();
    const { addToast } = useNotifications();
    const [purchasingId, setPurchasingId] = useState<string | null>(null);

    const handlePurchase = async (item: VipItem) => {
        if (!tonConnectUI.connected) {
            return tonConnectUI.openModal();
        }

        setPurchasingId(item.id);

        const transaction = {
            validUntil: Math.floor(Date.now() / 1000) + 600, // 10 min
            messages: [
                {
                    address: "UQBAI4p8k39kr1ZSFI438iXA-ABLmTquYZ39uE5q-u77vfO8", // Replace with real Merchant Address
                    amount: (item.priceTon * 1000000000).toString(),
                    payload: "",
                }
            ]
        };

        try {
            const result = await tonConnectUI.sendTransaction(transaction);
            console.log('Transaction success:', result);

            // Notify backend about the transaction
            const { error: rpcError } = await supabase.rpc('buy_vip', {
                p_user_id: user.id,
                p_item_id: item.id,
                p_tx_hash: result.boc
            });

            if (!rpcError) {
                await refreshUser();
                setPurchasingId(null);

                addToast({
                    type: 'SUCCESS',
                    message: `${item.name} Acquired!`
                });

                sendTelegramNotification(
                    (window as any).Telegram?.WebApp?.initDataUnsafe?.user?.id || '12345',
                    notifyVipPurchase(user.username, item.name)
                );

                alert(`Successfully purchased ${item.name}!`);
            } else {
                addToast({ type: 'ERROR', message: 'Sync failed.' });
                throw rpcError;
            }
        } catch (e) {
            console.error('Transaction failed/cancelled', e);
            setPurchasingId(null);
        }
    };

    return (
        <div className="h-full overflow-y-auto pb-24 relative custom-scrollbar">
            {/* Background Ambience */}
            <div className="fixed inset-0 pointer-events-none z-0">
                <div className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-[radial-gradient(circle_at_50%_50%,rgba(88,28,135,0.15),transparent_70%)] animate-pulse-slow"></div>
                <div className="absolute top-[20%] right-[-10%] w-[80%] h-[80%] bg-[radial-gradient(circle_at_50%_50%,rgba(236,72,153,0.1),transparent_60%)] animate-float"></div>
            </div>

            {/* Header */}
            <div className="sticky top-0 z-20 bg-black/60 backdrop-blur-xl border-b border-white/10 px-4 py-4 flex items-center justify-between">
                <button onClick={() => setView(ViewState.SHOP)} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 active:scale-95 transition-all">
                    <ChevronLeft size={20} className="text-white" />
                </button>
                <div className="flex flex-col items-center">
                    <h2 className="text-lg font-bold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 animate-text-shimmer bg-[length:200%_auto]">
                        PREMIUM ANOMALY
                    </h2>
                    <span className="text-[10px] text-gray-400 tracking-[0.2em] font-mono uppercase">VIP ACQUISITION</span>
                </div>
                <div className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1.5 backdrop-blur-md ${tonConnectUI.connected ? 'bg-green-900/20 border-green-500/30 text-green-400' : 'bg-red-900/20 border-red-500/30 text-red-400'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${tonConnectUI.connected ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500 animate-pulse'}`} />
                    {tonConnectUI.connected ? 'CONNECTED' : 'OFFLINE'}
                </div>
            </div>

            {/* Content */}
            <div className="px-4 pt-6 space-y-6 relative z-10">
                {/* Hero / Best Deal */}
                <div className="relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-600/20 to-yellow-600/20 rounded-2xl blur-xl opacity-60 group-hover:opacity-80 transition-opacity"></div>
                    <div className="relative bg-gradient-to-br from-gray-900 to-black border border-amber-500/40 rounded-2xl p-6 overflow-hidden">
                        <div className="absolute top-0 right-0 p-3 opacity-10 pointer-events-none">
                            <Crown size={120} />
                        </div>

                        <div className="flex justify-between items-start mb-4">
                            <div className="space-y-1">
                                <div className="inline-block px-2 py-0.5 bg-amber-500/20 border border-amber-500/30 rounded text-[10px] font-bold text-amber-300 tracking-wider mb-2">
                                    ULTIMATE STATUS
                                </div>
                                <h3 className="text-2xl font-bold text-white">Singularity Status</h3>
                                <p className="text-sm text-gray-400 max-w-[80%]">Lifetime access to exclusive features. Be the king of the void.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 mb-6">
                            {['Golden Username', 'Exclusive Avatar', 'VIP Chat', 'Priority Support'].map(b => (
                                <div key={b} className="flex items-center gap-2 text-xs text-amber-100/80">
                                    <CheckCircle size={12} className="text-amber-500" /> {b}
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => handlePurchase(VIP_ITEMS[0])}
                            disabled={user.vip.some(v => v.type === 'singularity') || purchasingId === 'vip_status_life'}
                            className="w-full py-4 bg-gradient-to-r from-amber-600 to-yellow-600 rounded-xl font-bold text-black uppercase tracking-widest shadow-[0_0_20px_rgba(245,158,11,0.3)] hover:shadow-[0_0_30px_rgba(245,158,11,0.5)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                        >
                            {purchasingId === 'vip_status_life' ? (
                                <span className="animate-pulse">PROCESSING...</span>
                            ) : user.vip.some(v => v.type === 'singularity') ? (
                                <span>OWNED</span>
                            ) : (
                                <>
                                    <span>PURCHASE FOR 10 TON</span>
                                    <ShieldCheck size={16} className="text-black/60" />
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* Other Items Grid */}
                <div className="grid grid-cols-1 gap-4">
                    {VIP_ITEMS.slice(1).map((item) => {
                        const isActive = user.vip.some(v => v.type === (item.id.includes('council') ? 'council' : item.id.split('_')[1] as any));
                        const isPurchasing = purchasingId === item.id;

                        return (
                            <div
                                key={item.id}
                                className={`relative group p-4 rounded-xl border backdrop-blur-xl bg-gradient-to-br transition-all duration-300 ${item.color} ${isActive ? 'opacity-80 scale-[0.99] grayscale-[0.3]' : 'hover:scale-[1.02] hover:shadow-lg'}`}
                            >
                                {item.tag && !isActive && (
                                    <div className={`absolute -top-2 -right-2 px-2 py-0.5 rounded text-[9px] font-bold text-white shadow-lg z-20 ${item.tagColor}`}>
                                        {item.tag}
                                    </div>
                                )}

                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 shadow-inner group-hover:scale-110 transition-transform">
                                            {item.icon}
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-base leading-tight">{item.name}</h3>
                                            <div className="text-[10px] text-gray-400 font-mono mt-0.5">
                                                {item.durationSeconds ? `${Math.round(item.durationSeconds / 86400)} DAYS` : 'LIFETIME'}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold text-white font-mono">{item.priceTon} TON</div>
                                        <div className="text-[10px] text-gray-500">≈ ${(item.priceTon * 5.50).toFixed(2)}</div>
                                    </div>
                                </div>

                                <p className="text-xs text-gray-300 mb-4 pl-1 leading-relaxed border-l-2 border-white/10 pl-3">
                                    {item.description}
                                </p>

                                <button
                                    onClick={() => handlePurchase(item)}
                                    disabled={isActive || !!purchasingId}
                                    className={`w-full py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2
                                        ${isActive
                                            ? 'bg-white/10 text-white/40 cursor-default border border-white/5'
                                            : 'bg-white text-black hover:bg-gray-200 shadow-[0_0_10px_rgba(255,255,255,0.1)]'
                                        }`}
                                >
                                    {isPurchasing ? (
                                        <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                                    ) : isActive ? (
                                        <>ACTIVE <CheckCircle size={12} /></>
                                    ) : (
                                        'ACQUIRE'
                                    )}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer Disclaimer */}
            <div className="mt-8 mb-6 px-8 text-center space-y-2 relative z-10 opacity-60">
                <div className="w-12 h-1 bg-white/10 rounded-full mx-auto mb-4"></div>
                <p className="text-[9px] text-gray-500 leading-relaxed font-mono">
                    Transactions are processed securely on the TON blockchain.
                    Prices are dynamic and subject to network gas fees.
                </p>
                <div className="flex justify-center gap-4 text-[10px] text-gray-600">
                    <span>Terms</span>
                    <span>•</span>
                    <span>Support</span>
                    <span>•</span>
                    <span>Restore</span>
                </div>
            </div>
        </div>
    );
};
