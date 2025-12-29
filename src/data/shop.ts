export interface ShopItem {
    id: number;
    name: string;
    price: number; // In-game currency
    tonPrice?: number; // TON price (optional)
    image: string;
    desc: string;
    type: 'CONSUMABLE' | 'PERMANENT' | 'VIP'; // Item type
}

export const SHOP_ITEMS: ShopItem[] = [
    { id: 1, name: "Sugar Twist", price: 0, tonPrice: 0.5, type: 'CONSUMABLE', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Food/Candy.png", desc: "Refills 50% Energy" },
    { id: 2, name: "Frost Spark", price: 0, tonPrice: 1.0, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Sparkles.png", desc: "+1 Energy Regen/s" },
    { id: 3, name: "Swirl Pop", price: 0, tonPrice: 1.5, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Food/Lollipop.png", desc: "+2 Base Tap Strength" },
    { id: 101, name: "VIP Status", price: 0, tonPrice: 5.0, type: 'VIP', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Gem%20Stone.png", desc: "x2 Mining, Gold Name, Premium Support" },
    { id: 102, name: "Super Booster", price: 0, tonPrice: 0.5, type: 'CONSUMABLE', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Travel%20and%20places/Rocket.png", desc: "Instantly Fill Energy & +10k Points" },
    { id: 4, name: "Ice Globe", price: 0, tonPrice: 2.0, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Activities/Crystal%20Ball.png", desc: "Passive +5/sec Mining" },
    { id: 5, name: "Winter Star", price: 0, tonPrice: 3.0, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Travel%20and%20places/Star.png", desc: "+10% Mining Speed" },
    { id: 6, name: "Gilded Bell", price: 0, tonPrice: 4.0, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Bell.png", desc: "+500 Max Energy" },
    { id: 7, name: "The 25th", price: 0, tonPrice: 6.0, type: 'CONSUMABLE', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Spiral%20Calendar.png", desc: "Auto-Mine (24h)" },
    { id: 8, name: "Evergreen", price: 0, tonPrice: 7.5, type: 'CONSUMABLE', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Activities/Christmas%20Tree.png", desc: "x2 Tap Multiplier (2h)" },
    { id: 9, name: "Gift Sock", price: 0, tonPrice: 8.0, type: 'CONSUMABLE', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Socks.png", desc: "x2 Loot Box Chance" },
    { id: 10, name: "Ice Crown", price: 0, tonPrice: 10.0, type: 'PERMANENT', image: "https://raw.githubusercontent.com/Tarikul-Islam-Anik/Animated-Fluent-Emojis/master/Emojis/Objects/Crown.png", desc: "Unlocks Ice Skin & Legendary Status" },
];
