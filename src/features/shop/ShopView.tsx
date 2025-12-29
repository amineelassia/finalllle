import React from 'react';
import { X, ShoppingBag, Snowflake, Gift, ChevronRight, Lock, Wallet } from 'lucide-react';
import { UserProfile, ViewState } from '../../types';
import { SHOP_ITEMS } from '../../data/shop';
import { supabase } from '../../lib/supabase';
import { Icon3D } from '../../components/ui/Icon3D';
import { HolidayLights, SnowSystem } from '../../components/ui/HolidayEffects';
import { GhostLabel } from '../../components/ui/GhostLabel';

import { useTonConnectUI } from '@tonconnect/ui-react';
import { toUserFriendlyAddress } from '@tonconnect/sdk';

interface ShopViewProps {
    user: UserProfile;
    setView: (v: ViewState) => void;
    handleBuyItem: (price: number) => void;
}

const MERCHANT_WALLET = 'UQBAI4p8k39kr1ZSFI438iXA-ABLmTquYZ39uE5q-u77vfO8';

export const ShopView: React.FC<ShopViewProps> = ({ user, setView, handleBuyItem }) => {
    const [tonConnectUI] = useTonConnectUI();

    const handleTonPurchase = async (item: typeof SHOP_ITEMS[0]) => {
        if (!item.tonPrice) return;
        if (!tonConnectUI.connected) {
            return tonConnectUI.openModal();
        }

        const nanoTons = (item.tonPrice * 1000000000).toString();

        const transaction = {
            validUntil: Math.floor(Date.now() / 1000) + 600,
            messages: [
                {
                    address: MERCHANT_WALLET,
                    amount: nanoTons,
                    payload: '',
                }
            ]
        };

        try {
            const result = await tonConnectUI.sendTransaction(transaction);

            // 1. Record in DB
            await supabase.from('transactions').insert({
                user_id: user.id,
                type: 'PURCHASE',
                amount: item.tonPrice,
                currency: 'TON',
                metadata: { item_id: item.id, item_name: item.name, tx_hash: result.boc }
            });

            // 2. Apply Effect (Optimistic)
            alert(`Purchase successful! You bought ${item.name}. Refresh to see update.`);
        } catch (e) {
            console.error(e);
            alert('Transaction cancelled or failed.');
        }
    };
    return (
        <div className="px-6 pt-12 pb-32 animate-fadeIn relative z-20 h-full overflow-y-auto custom-scrollbar">
            {/* Close Button */}
            <div className="absolute top-6 right-6 z-50">
                <button onClick={() => setView(ViewState.HOME)} className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 active:scale-95 transition-all backdrop-blur-md border border-white/10">
                    <X size={20} className="text-white" />
                </button>
            </div>

            <HolidayLights />
            <SnowSystem />

            {/* Header */}
            <div className="mb-6 mx-2 relative group cursor-pointer" onClick={() => setView(ViewState.PREMIUM)}>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600/50 to-pink-600/50 rounded-2xl blur-md opacity-70 group-hover:opacity-100 transition-all animate-pulse" />
                <div className="relative bg-black/60 backdrop-blur-xl border border-purple-500/50 rounded-2xl p-4 flex items-center justify-between overflow-hidden hover:scale-[1.02] transition-transform">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-full border border-purple-500/30">
                            <Gift className="text-purple-300 w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-md font-bold text-white tracking-wider">PREMIUM ANOMALY</h3>
                            <p className="text-[10px] text-purple-200 font-mono uppercase">VIP Status • Boosts • Exclusive</p>
                        </div>
                    </div>
                    <ChevronRight className="text-purple-400" />
                </div>
            </div>

            <div className="flex flex-col items-center mb-8 relative z-10">
                <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center border border-cyan-500/20 mb-4 shadow-[0_0_30px_rgba(34,211,238,0.1)]">
                    <Icon3D src="https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Shopping%20Bags.png" size={48} fallbackIcon={ShoppingBag} />
                </div>
                <h2 className="text-3xl font-mono font-bold text-white tracking-widest text-center">BLACK MARKET</h2>
                <div className="flex items-center gap-2 mt-2 px-3 py-1 bg-white/5 rounded-full border border-white/5">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[10px] text-mono-light uppercase tracking-widest">Live Exchange</span>
                </div>
            </div>

            {/* User Balance Context */}
            <div className="sticky top-0 z-30 bg-void-bg/80 backdrop-blur-xl border-b border-white/10 -mx-6 px-6 py-3 flex justify-between items-center mb-6">
                <span className="text-xs text-mono-dim font-bold uppercase tracking-wider">Your Balance</span>
                <div className="flex items-center gap-2">
                    <Snowflake size={14} className="text-cyan-400" />
                    <span className="text-lg font-mono font-bold text-white">{user.balance.toLocaleString()}</span>
                </div>
            </div>

            {/* Featured Item */}
            {(() => {
                const featured = SHOP_ITEMS.find(i => i.id === 10);
                if (featured) {
                    const priceLabel = featured.tonPrice ? `${featured.tonPrice} TON` : featured.price.toLocaleString();
                    return (
                        <div className="mb-8 relative group cursor-pointer" onClick={() => featured.tonPrice ? handleTonPurchase(featured) : handleBuyItem(featured.price)}>
                            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/20 to-purple-500/20 rounded-3xl blur-xl opacity-50 group-hover:opacity-100 transition-opacity" />
                            <div className="void-glass p-6 rounded-3xl border border-white/10 relative z-10 flex items-center justify-between overflow-hidden">
                                <div className="absolute top-0 right-0 px-3 py-1 bg-yellow-500 text-black text-[9px] font-bold uppercase tracking-widest rounded-bl-xl z-20">
                                    Legendary
                                </div>
                                <div className="flex flex-col z-10 max-w-[60%]">
                                    <span className="text-xs text-yellow-500 font-bold uppercase tracking-wider mb-1">Special Offer</span>
                                    <h3 className="text-xl font-bold text-white leading-tight mb-2">{featured.name}</h3>
                                    <p className="text-[10px] text-mono-light leading-relaxed mb-4">{featured.desc}</p>
                                    <div className="flex items-center gap-2 bg-black/40 w-fit px-3 py-1.5 rounded-lg border border-white/10">
                                        {featured.tonPrice ? <Wallet size={12} className="text-cyan-400" /> : <Snowflake size={12} className="text-cyan-400" />}
                                        <span className="text-sm font-mono font-bold">{priceLabel}</span>
                                    </div>
                                </div>
                                <div className="relative w-24 h-24">
                                    <div className="absolute inset-0 bg-white/10 rounded-full blur-xl animate-pulse-slow" />
                                    <Icon3D src={featured.image} size={96} className="animate-float" fallbackIcon={Gift} />
                                </div>
                            </div>
                        </div>
                    );
                }
            })()}

            <GhostLabel text="Supplies" />

            {/* Grid */}
            <div className="grid grid-cols-2 gap-3 pb-10">
                {SHOP_ITEMS.filter(i => i.id !== 10).map((item) => {
                    const isTonItem = !!item.tonPrice;
                    const canAfford = isTonItem ? true : user.balance >= item.price; // Always assume can try to pay TON
                    const priceLabel = isTonItem ? `${item.tonPrice} TON` : item.price.toLocaleString();

                    return (
                        <div
                            key={item.id}
                            onClick={() => isTonItem ? handleTonPurchase(item) : handleBuyItem(item.price)}
                            className={`
                    void-glass rounded-2xl p-3 flex flex-col justify-between border transition-all duration-300 relative overflow-hidden group
                    ${canAfford ? 'border-white/5 hover:border-cyan-500/50 cursor-pointer active:scale-[0.98]' : 'border-white/5 opacity-60 grayscale-[0.5]'}
                 `}
                        >
                            {/* Hover Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/0 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />

                            <div className="flex justify-center mb-3 relative">
                                <div className="w-16 h-16 relative">
                                    <div className={`absolute inset-0 bg-white/5 rounded-full blur-lg transition-all ${canAfford ? 'group-hover:bg-cyan-400/20' : ''}`} />
                                    <Icon3D
                                        src={item.image}
                                        size={64}
                                        className="transform group-hover:scale-110 transition-transform duration-300 relative z-10"
                                        fallbackIcon={Gift}
                                    />
                                </div>
                            </div>

                            <div className="relative z-10">
                                <div className="font-bold text-white text-sm leading-tight mb-1 truncate">{item.name}</div>
                                <div className="text-[9px] text-mono-dim font-medium uppercase tracking-wider leading-tight mb-3 h-8 overflow-hidden">{item.desc}</div>

                                <button
                                    className={`
                           w-full py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all
                           ${canAfford
                                            ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.1)] group-hover:bg-cyan-400 group-hover:shadow-[0_0_20px_cyan]'
                                            : 'bg-white/5 text-white/20 border border-white/5'
                                        }
                        `}
                                >
                                    {canAfford ? (
                                        <>Buy <ChevronRight size={10} /></>
                                    ) : (
                                        <span className="flex items-center gap-1"><Lock size={8} /> Locked</span>
                                    )}
                                </button>
                                <div className="mt-2 text-center">
                                    <span className={`text-[10px] font-mono ${canAfford ? 'text-cyan-300' : 'text-mono-dim'}`}>
                                        {priceLabel}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
