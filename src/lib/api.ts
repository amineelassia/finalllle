
import { UserProfile, Task } from "../types";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const getHeaders = () => {
    const tg = (window as any).Telegram?.WebApp;
    return {
        'Content-Type': 'application/json',
        'X-Telegram-Init-Data': tg?.initData || ''
    };
};

export const api = {
    // --- AUTH & GAME ---
    login: async (): Promise<UserProfile> => {
        const res = await fetch(`${API_URL}/login`, { method: 'POST', headers: getHeaders() });
        if (!res.ok) throw new Error('Login failed');
        return res.json();
    },
    tap: async (count: number) => {
        return fetch(`${API_URL}/tap`, { method: 'POST', headers: getHeaders(), body: JSON.stringify({ count }) }).then(r => r.json());
    },
    startMining: async () => {
        return fetch(`${API_URL}/mining/start`, { method: 'POST', headers: getHeaders() }).then(r => r.json());
    },
    claimMining: async () => {
        return fetch(`${API_URL}/mining/claim`, { method: 'POST', headers: getHeaders() }).then(r => r.json());
    },
    completeTask: async (taskId: string) => {
        return fetch(`${API_URL}/task/complete`, { method: 'POST', headers: getHeaders(), body: JSON.stringify({ taskId }) }).then(r => r.json());
    },
    getLeaderboard: async () => {
        return fetch(`${API_URL}/leaderboard`).then(r => r.json());
    },
    getReferrals: async () => {
        return fetch(`${API_URL}/referrals`, { headers: getHeaders() }).then(r => r.json());
    },

    requestWithdrawal: async (amount: number, wallet_address?: string) => {
        return fetch(`${API_URL}/withdraw`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ amount, wallet_address })
        }).then(r => r.json());
    },

    // --- ONBOARDING & EVENTS ---
    getUserStatus: async () => {
        return fetch(`${API_URL}/user/status`, { headers: getHeaders() }).then(r => r.json());
    },
    completeOnboarding: async () => {
        return fetch(`${API_URL}/onboarding/complete`, { method: 'POST', headers: getHeaders() }).then(r => r.json());
    },
    getActiveEvents: async () => {
        return fetch(`${API_URL}/events/active`, { headers: getHeaders() }).then(r => r.json());
    },
    markEventSeen: async (id: string) => {
        return fetch(`${API_URL}/events/${id}/seen`, { method: 'POST', headers: getHeaders() }).then(r => r.json());
    },
    adminCreateEvent: async (token: string, event: any) => {
        return fetch(`${API_URL}/admin/events`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(event)
        }).then(r => r.json());
    },
    adminUpdateEvent: async (token: string, id: string, event: any) => {
         return fetch(`${API_URL}/admin/events/${id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(event)
        }).then(r => r.json());
    },
    adminDeleteEvent: async (token: string, id: string) => {
        return fetch(`${API_URL}/admin/events/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminGetEvents: async (token: string) => {
        return fetch(`${API_URL}/admin/events`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },
    adminSendNotification: async (token: string, data: any) => {
        return fetch(`${API_URL}/admin/notifications/send`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(r => r.json());
    },
    adminGetNotificationHistory: async (token: string) => {
        return fetch(`${API_URL}/admin/notifications`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    // --- ADMIN ---


    adminAuth: async (email: string, key: string) => {
        const res = await fetch(`${API_URL}/admin/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password: key })
        });
        if (!res.ok) return { success: false, error: 'Failed' };
        return res.json();
    },

    adminGetStats: async (token: string) => {
        return fetch(`${API_URL}/admin/stats`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminGetUsers: async (token: string, query?: string, risk?: boolean) => {
        let param = query ? `?query=${query}` : '';
        if (risk) param += (param ? '&' : '?') + 'risk=true';
        return fetch(`${API_URL}/admin/users${param}`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminGetAntiCheatFlags: async (token: string) => {
        return fetch(`${API_URL}/admin/anti-cheat/flags`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminGetFeatureFlags: async (token: string) => {
        return fetch(`${API_URL}/admin/flags`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminUpdateFeatureFlag: async (token: string, flag: any) => {
        return fetch(`${API_URL}/admin/flags`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(flag)
        }).then(r => r.json());
    },

    adminUserAction: async (token: string, id: string, action: string, value?: any) => {
        return fetch(`${API_URL}/admin/users/${id}/action`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ action, value })
        }).then(r => r.json());
    },

    adminUpdateSettings: async (token: string, settings: any) => {
        return fetch(`${API_URL}/admin/settings`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(settings)
        }).then(r => r.json());
    },

    adminGetWithdrawals: async (token: string, status?: string) => {
        const param = status ? `?status=${status}` : '';
        return fetch(`${API_URL}/admin/withdrawals${param}`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminProcessWithdrawal: async (token: string, id: string, status: 'APPROVED' | 'REJECTED', tx_hash?: string) => {
        return fetch(`${API_URL}/admin/withdrawals/${id}/process`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ status, tx_hash })
        }).then(r => r.json());
    },

    adminUpsertTask: async (token: string, task: Task) => {
        return fetch(`${API_URL}/admin/tasks`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        }).then(r => r.json());
    },

    adminGetTasks: async (token: string) => {
        return fetch(`${API_URL}/admin/tasks`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminDeleteTask: async (token: string, id: string) => {
        return fetch(`${API_URL}/admin/tasks/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    },

    adminBroadcast: async (token: string, message: string) => {
        return fetch(`${API_URL}/admin/broadcast`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        }).then(r => r.json());
    },

    adminGetAuditLogs: async (token: string) => {
        return fetch(`${API_URL}/admin/audit-logs`, { headers: { 'Authorization': `Bearer ${token}` } }).then(r => r.json());
    }
};
