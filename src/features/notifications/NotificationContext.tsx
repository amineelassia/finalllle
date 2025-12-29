import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../auth/AuthContext';
import { AppNotification, Toast } from '../../types';

interface NotificationContextType {
    notifications: AppNotification[];
    unreadCount: number;
    addToast: (toast: Omit<Toast, 'id'>) => void;
    markAsRead: (id: string) => Promise<void>;
    refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({
    notifications: [],
    unreadCount: 0,
    addToast: () => { },
    markAsRead: async () => { },
    refreshNotifications: async () => { },
});

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [toasts, setToasts] = useState<Toast[]>([]);

    const fetchNotifications = async () => {
        if (!user?.id || user.id.startsWith('temp_')) return;

        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (!error && data) {
            setNotifications(data.map(n => ({
                id: n.id,
                type: n.type as any,
                title: n.title,
                message: n.message,
                isRead: n.is_read,
                createdAt: n.created_at
            })));
        }
    };

    useEffect(() => {
        fetchNotifications();
        // Periodic check every 30s
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [user?.id]);

    const addToast = (toast: Omit<Toast, 'id'>) => {
        const id = Math.random().toString(36).substring(7);
        const newToast = { ...toast, id };
        setToasts(prev => [...prev, newToast]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 5000);
    };

    const markAsRead = async (id: string) => {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', id);

        if (!error) {
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
        }
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            addToast,
            markAsRead,
            refreshNotifications: fetchNotifications
        }}>
            {children}
            {/* Render Toasts Container */}
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-full max-w-[90%] pointer-events-none">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`pointer-events-auto flex items-center justify-between p-4 rounded-xl border backdrop-blur-md animate-slideInDown shadow-2xl ${toast.type === 'SUCCESS' ? 'bg-green-500/20 border-green-500/30 text-green-400' :
                            toast.type === 'ERROR' ? 'bg-red-500/20 border-red-500/30 text-red-400' :
                                'bg-cyan-500/20 border-cyan-500/30 text-cyan-400'
                            }`}
                    >
                        <span className="text-xs font-bold">{toast.message}</span>
                        {toast.action && (
                            <button
                                onClick={() => {
                                    toast.action?.();
                                    setToasts(prev => prev.filter(t => t.id !== toast.id));
                                }}
                                className="ml-4 px-3 py-1 bg-white/10 hover:bg-white/20 rounded-md text-[10px] uppercase font-bold tracking-wider"
                            >
                                {toast.actionLabel || 'View'}
                            </button>
                        )}
                    </div>
                ))}
            </div>
        </NotificationContext.Provider>
    );
};
