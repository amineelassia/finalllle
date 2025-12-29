import { Task, UserProfile, LeaderboardEntry } from "./types";

export const INITIAL_USER: UserProfile = {
  id: 'user_x',
  username: 'EarlyAdopter',
  balance: 12500,
  energy: 1000,
  maxEnergy: 1000,
  level: 1,
  miningActive: false,
  miningEndTime: 0,
  claimableAmount: 0,
  vip: []
};


export const TASKS_DATA: Task[] = [
  {
    id: '1',
    title: 'Join Community Channel',
    reward: 5000,
    type: 'SOCIAL',
    icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Loudspeaker.png',
    isCompleted: false,
    url: 'https://t.me/telegram'
  },
  {
    id: '2',
    title: 'Follow on X (Twitter)',
    reward: 2500,
    type: 'SOCIAL',
    icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Animals/Bird.png',
    isCompleted: false,
    url: 'https://twitter.com'
  },
  {
    id: '3',
    title: 'Connect TON Wallet',
    reward: 10000,
    type: 'PARTNER',
    icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Money%20Bag.png',
    isCompleted: false
  },
  {
    id: '4',
    title: 'Daily Check-in',
    reward: 1000,
    type: 'DAILY',
    icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Spiral%20Calendar.png',
    isCompleted: false
  },
  {
    id: '5',
    title: 'Invite 3 Friends',
    reward: 25000,
    type: 'SOCIAL',
    icon: 'https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/People/Handshake.png',
    isCompleted: false
  },
];

export const MOCK_FRIENDS = [
  { id: 'f1', username: 'DegenAlice', tier: 1, earned: 45000 },
  { id: 'f2', username: 'CryptoBob', tier: 1, earned: 12000 },
  { id: 'f3', username: 'LateDave', tier: 2, earned: 2500 }, // Tier 2 referral
];

export const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { id: 'u1', username: 'Satoshi_N', balance: 2500000, rank: 1, badge: 'Genesis' },
  { id: 'u2', username: 'DurovsCat', balance: 1800000, rank: 2, badge: 'OG' },
  { id: 'u3', username: 'TonWhale', balance: 1200000, rank: 3 },
  { id: 'u4', username: 'CryptoNinja', balance: 950000, rank: 4 },
  { id: 'u5', username: 'MoonBoi', balance: 800000, rank: 5 },
  { id: 'u6', username: 'GemHunter', balance: 750000, rank: 6 },
  { id: 'u7', username: 'PixelArt', balance: 600000, rank: 7 },
  { id: 'u8', username: 'TraderJoe', balance: 550000, rank: 8 },
  { id: 'u9', username: 'HodlGang', balance: 400000, rank: 9 },
  { id: 'u10', username: 'PaperHands', balance: 350000, rank: 10 },
];

// Levels based on Balance
export const LEVEL_THRESHOLDS = [
  { level: 1, name: 'Bronze', min: 0 },
  { level: 2, name: 'Silver', min: 50000 },
  { level: 3, name: 'Gold', min: 250000 },
  { level: 4, name: 'Platinum', min: 1000000 },
  { level: 5, name: 'Diamond', min: 10000000 },
];