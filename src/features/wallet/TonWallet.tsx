import React, { useEffect } from 'react';
import { TonConnectButton, useTonWallet, useTonConnectUI } from '@tonconnect/ui-react';
import { Wallet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../auth/AuthContext';

export const TonWallet = () => {
    const wallet = useTonWallet();
    const [tonConnectUI] = useTonConnectUI();
    const { user } = useAuth();

    useEffect(() => {
        if (wallet && user) {
            // Wallet connected, save address to Supabase
            const saveWallet = async () => {
                try {
                    const { error } = await supabase
                        .from('users')
                        .update({ wallet_address: wallet.account.address } as any) // cast to any if types aren't updated yet
                        .eq('id', user.id);

                    if (error) {
                        console.error('Error saving wallet:', error);
                    } else {
                        console.log('Wallet saved:', wallet.account.address);
                    }
                } catch (err) {
                    console.error('Exception saving wallet:', err);
                }
            };
            saveWallet();
        }
    }, [wallet, user]);

    return (
        <div className="void-glass p-3 rounded-xl border border-white/5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${wallet ? 'bg-cyan-500/10 text-cyan-400' : 'bg-white/5 text-white/50'}`}>
                    <Wallet size={16} />
                </div>
                <div>
                    <div className="text-xs font-bold text-white">
                        {wallet ? 'Account Linked' : 'Quantum Wallet'}
                    </div>
                    <div className="text-[10px] text-mono-dim font-mono truncate max-w-[120px]">
                        {wallet ? `${wallet.account.address.slice(0, 4)}...${wallet.account.address.slice(-4)}` : 'Not connected'}
                    </div>
                </div>
            </div>

            <div className="scale-75 origin-right translate-x-3">
                <TonConnectButton />
            </div>
        </div>
    );
};
