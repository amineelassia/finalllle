import React from 'react';

export enum ViewState {
  HOME = 'HOME',
  TASKS = 'TASKS',
  MINE = 'MINE',
  FRIENDS = 'FRIENDS',
  SHOP = 'SHOP',
  PROFILE = 'PROFILE',
  LEADERBOARD = 'LEADERBOARD',
  PREMIUM = 'PREMIUM',
  NOTIFICATIONS = 'NOTIFICATIONS'
}

export interface VipStatus {
  active: boolean;
  type: 'harvester' | 'overcharge' | 'singularity' | 'pass' | 'luck' | 'council' | null;
  expiresAt: number | null; // null for lifetime
}

export interface UserProfile {
  id: string;
  username: string;
  balance: number;
  energy: number;
  maxEnergy: number;
  level: number;
  miningActive: boolean;
  miningEndTime: number; // Timestamp
  claimableAmount: number;
  vip: VipStatus[]; // Can have multiple active VIP perks
  isCouncil?: boolean;
  // Admin / DB Fields

  is_banned?: boolean;
  role?: string;
  mining_active?: boolean; // For raw DB compatibility
  mining_end_time?: number;
  onboarding_seen?: boolean;
}

export interface VipItem {
  id: string;
  name: string;
  description: string;
  priceTon: number;
  durationSeconds: number | null; // null represents lifetime
  icon: React.ReactNode;
  color: string;
  benefits: string[];
}


export interface FeatureFlag {
    id: string;
    is_enabled: boolean;
    rules: {
        min_level?: number;
        percentage?: number;
        allowed_ids?: string[];
    };
}

export interface GameEvent {

  id: string;
  title: string;
  description?: string;
  type: 'STORY' | 'UPDATE' | 'PROMO' | 'QUEST' | 'MAINTENANCE';
  image_url?: string;
  priority: number;
  action_type?: 'OPEN_PAGE' | 'REWARD' | 'EXTERNAL_LINK' | 'NONE';
  action_value?: string;
  active: boolean;
}

export interface Task {
  id: string;
  title: string;
  reward: number;
  type: 'SOCIAL' | 'DAILY' | 'PARTNER';
  icon: string;
  isCompleted: boolean;
  url?: string;
}

export interface Friend {
  id: string;
  username: string;
  tier: 1 | 2; // 1 = Direct (10%), 2 = Indirect (2.5%)
  earned: number;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  balance: number;
  rank: number;
  avatar?: string;
  badge?: string;
}

export interface AppNotification {
  id: string;
  type: 'INFO' | 'SUCCESS' | 'ERROR' | 'REWARD' | 'VIP' | 'SYSTEM';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface Toast {
  id: string;
  type: 'SUCCESS' | 'ERROR' | 'INFO';
  message: string;
  action?: () => void;
  actionLabel?: string;
}