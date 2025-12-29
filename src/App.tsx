import React, { useState, useEffect } from 'react';
import { TonConnectUIProvider } from '@tonconnect/ui-react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2, Settings, Lock } from 'lucide-react';

import { Navigation } from './components/layout/Navigation';
import { ViewState, UserProfile } from './types';
import { INITIAL_USER } from './constants';
import { api } from './lib/api';


// Features
import { VoidSolsticeView } from './features/home/VoidSolsticeView';
import { ShopView } from './features/shop/ShopView';
import { MiningView } from './features/mining/MiningView';
import { TasksView } from './features/tasks/TasksView';
import { LeaderboardView } from './features/leaderboard/LeaderboardView';
import { FriendsView } from './features/friends/FriendsView';
import { ProfileView } from './features/profile/ProfileView';
import { PremiumShopView } from './features/shop/PremiumShopView';
import { NotificationView } from './features/notifications/NotificationView';
import { AdminApp } from './features/admin/AdminApp';
import { OnboardingStory } from './components/Onboarding/OnboardingStory';

// Contexts
import { AuthProvider } from './features/auth/AuthContext';
import { NotificationProvider } from './features/notifications/NotificationContext';

import './index.css';

const MANIFEST_URL = import.meta.env.VITE_TON_MANIFEST_URL || 'https://flux-airdrop.vercel.app/tonconnect-manifest.json';

function GameApp() {
  const [currentView, setView] = useState<ViewState>(ViewState.HOME);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [loading, setLoading] = useState(true);
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // 1. Initial Login & Setup
  useEffect(() => {
    const init = async () => {
      try {
        const userData = await api.login();
        setUser(userData);

        // Check Onboarding Status
        const status = await api.getUserStatus();
        if (!status.onboarding_seen) {
          setShowOnboarding(true);
        }

      } catch (e: any) {
        console.error("Login/Auth failed:", e);
        if (e.message?.includes('503') || e.message?.includes('Maintenance')) setIsMaintenance(true);
        if (e.message?.includes('403') || e.message?.includes('BANNED')) setIsBanned(true);
      } finally {
        setLoading(false);
      }

      // Telegram Theme Sync
      const tg = (window as any).Telegram?.WebApp;
      if (tg) {
        tg.ready();
        tg.expand();
        // Force black bg as per request, but good to have fallback
        document.documentElement.style.setProperty('--tg-theme-bg-color', '#000000');
        document.documentElement.style.setProperty('--tg-theme-text-color', '#ffffff');
      }
    };
    init();

    // 2. Poll for Sync
    const interval = setInterval(async () => {
      try {
        const updated = await api.login();
        if (updated) setUser(updated);
        setIsMaintenance(false);
      } catch (e: any) {
        if (e.message?.includes('503') || e.message?.includes('Maintenance')) setIsMaintenance(true);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleOnboardingComplete = async () => {
    setShowOnboarding(false);
    await api.completeOnboarding();
  };

  // 3. Visual Game Loop (Energy Prediction)
  useEffect(() => {
    const interval = setInterval(() => {
      setUser(prev => {
        if (!prev) return prev;
        const newEnergy = Math.min(prev.maxEnergy, prev.energy + (prev.miningActive ? 0.5 : 2));
        return { ...prev, energy: newEnergy };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const startMining = async () => {
    try {
      const updatedUser = await api.startMining();
      setUser(updatedUser);
    } catch (e) { console.error(e); }
  };

  const claimMining = async () => {
    try {
      const updatedUser = await api.claimMining();
      setUser(updatedUser);
    } catch (e) { console.error(e); }
  };

  // Legacy handler for local purchases if needed, though ShopView might handle it
  const handleBuyItem = (price: number) => {
    if (user.balance >= price) {
      setUser(prev => ({ ...prev, balance: prev.balance - price }));
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-cyan-500"><Loader2 className="animate-spin" size={40} /></div>;
  }

  if (isMaintenance) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8 text-center">
        <div className="w-24 h-24 mb-8 text-cyan-500 animate-pulse"><Settings size={96} /></div>
        <h1 className="text-2xl font-mono font-bold text-white mb-4 tracking-tighter uppercase">Protocol Offline</h1>
        <p className="text-gray-500 text-xs font-mono leading-relaxed">The core is undergoing scheduled maintenance and optimization. Synchronization will resume shortly.</p>
        <div className="mt-8 text-[10px] text-cyan-900 font-mono animate-pulse">STATUS: OPTIMIZING_VORTEX</div>
      </div>
    );
  }

  if (isBanned) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-8 text-center border-4 border-red-900">
        <div className="w-24 h-24 mb-8 text-red-500"><Lock size={96} /></div>
        <h1 className="text-2xl font-mono font-bold text-red-500 mb-4 tracking-tighter uppercase">Access Terminated</h1>
        <p className="text-gray-400 text-xs font-mono leading-relaxed">Your account has been flagged for violation of the Void Protocols. Access to the airdrop is permanently revoked.</p>
        <div className="mt-8 text-[10px] text-red-900 font-mono">REASON: PROTOCOL_BREACH</div>
      </div>
    );
  }

  return (
    <TonConnectUIProvider manifestUrl={MANIFEST_URL}>
      <AuthProvider>
        <NotificationProvider>
          {showOnboarding && <OnboardingStory onComplete={handleOnboardingComplete} />}
          <div className="min-h-screen bg-void-bg text-white font-sans overflow-hidden select-none">

            <main className="h-screen w-full">
              <div className="max-w-md mx-auto h-full relative">
                {currentView === ViewState.HOME && <VoidSolsticeView user={user} setUser={setUser} setView={setView} />}
                {currentView === ViewState.SHOP && <ShopView user={user} setView={setView} handleBuyItem={handleBuyItem} />}
                {currentView === ViewState.PREMIUM && <PremiumShopView user={user} setView={setView} />}
                {currentView === ViewState.MINE && <MiningView user={user} startMining={startMining} claimMining={claimMining} setView={setView} />}
                {currentView === ViewState.TASKS && <TasksView user={user} onUpdate={setUser} />}
                {currentView === ViewState.LEADERBOARD && <LeaderboardView user={user} setView={setView} />}
                {currentView === ViewState.FRIENDS && <FriendsView user={user} />}
                {currentView === ViewState.PROFILE && <ProfileView user={user} setView={setView} />}
                {currentView === ViewState.NOTIFICATIONS && <NotificationView setView={setView} />}
              </div>
            </main>
            <Navigation currentView={currentView} setView={setView} />
          </div>
        </NotificationProvider>
      </AuthProvider>
    </TonConnectUIProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<AdminApp />} />
        <Route path="/" element={<GameApp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}