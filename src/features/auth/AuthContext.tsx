import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { api } from '../../lib/api';
import { UserProfile, VipStatus } from '../../types';
import { INITIAL_USER } from '../../constants';

interface AuthContextType {
    user: UserProfile | null;
    isLoading: boolean;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    isLoading: true,
    refreshUser: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const initUser = async () => {
        try {
            const tg = (window as any).Telegram?.WebApp;
            const tgUser = tg?.initDataUnsafe?.user;
            const startParam = tg?.initDataUnsafe?.start_param; // For referrals

            // Development fallback
            const telegramId = tgUser?.id || 123456789;
            const username = tgUser?.username || 'DevUser';
            const firstName = tgUser?.first_name || 'Developer';

            console.log('Authenticating user:', telegramId);

            // CALL SECURE BACKEND
            const dbUserRes = await api.login();
            const dbUser = dbUserRes as any;

            if (dbUser) {
                // Parse VIP status if exists (backend usually sends raw DB fields, we might need mapping if types mismatch)
                // Assuming backend returns exactly UserProfile shape or close to it
                // We need to map DB snake_case to Frontend camelCase if the backend returns raw DB rows

                // Note: Our new backend returns the raw DB row from `users` table:
                // id, telegram_id, balance, energy, ...

                const vipList: VipStatus[] = []; // VIP logic to be added later if needed

                const mappedUser: UserProfile = {
                    id: dbUser.id,
                    username: dbUser.username || 'Operative',
                    balance: Number(dbUser.balance),
                    energy: Number(dbUser.energy),
                    maxEnergy: Number(dbUser.max_energy),
                    level: 1, // Calculate level
                    miningActive: dbUser.mining_active,
                    miningEndTime: Number(dbUser.mining_end_time),
                    claimableAmount: Number(dbUser.claimable_amount),
                    vip: vipList,
                    isCouncil: false // Reserved
                };

                const LEVEL_THRESHOLDS = [
                    { level: 1, min: 0 },
                    { level: 2, min: 50000 },
                    { level: 3, min: 250000 },
                    { level: 4, min: 1000000 },
                    { level: 5, min: 10000000 },
                ];
                const level = [...LEVEL_THRESHOLDS].reverse().find(l => mappedUser.balance >= l.min)?.level || 1;
                mappedUser.level = level;

                setUser(mappedUser);
            } else {
                console.error("Auth returned no data");
                setUser(INITIAL_USER);
            }

        } catch (e) {
            console.error("Auth initialization failed:", e);
            // Fallback for demo if backend is offline
            // setUser(INITIAL_USER); 
            // Better to show error state or retry
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        initUser();
    }, []);

    const refreshUser = async () => {
        await initUser();
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
};
