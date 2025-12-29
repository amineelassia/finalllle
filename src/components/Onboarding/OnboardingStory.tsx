import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

interface OnboardingStoryProps {
    onComplete: () => void;
}

const STORIES = [
    {
        id: 1,
        title: "Welcome to TON Vortex",
        description: "The ultimate viral mining protocol on TON.",
        emoji: "🌪️",
        bg: "from-blue-600 to-purple-900"
    },
    {
        id: 2,
        title: "Tap to Earn",
        description: "Tap the vortex to mine $FROST tokens instantly.",
        emoji: "💰",
        bg: "from-purple-600 to-blue-900"
    },
    {
        id: 3,
        title: "Passive Mining",
        description: "Upgrade your rig to mine even while you sleep.",
        emoji: "⛏️",
        bg: "from-indigo-600 to-black"
    },
    {
        id: 4,
        title: "Invite Friends",
        description: "Earn 10% of everything your referrals mine.",
        emoji: "👥",
        bg: "from-green-600 to-teal-900"
    },
    {
        id: 5,
        title: "Ready to Start?",
        description: "Join the revolution today.",
        emoji: "🚀",
        bg: "from-orange-600 to-red-900",
        isLast: true
    }
];

export const OnboardingStory: React.FC<OnboardingStoryProps> = ({ onComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);

    const handleNext = () => {
        if (currentIndex < STORIES.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
            onComplete();
        }
    };

    const handleSkip = () => {
        onComplete();
    };

    const currentStory = STORIES[currentIndex];

    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
            {/* Progress Bar */}
            <div className="flex gap-1 p-2 pt-4 absolute top-0 left-0 right-0 z-10 safe-area-top">
                {STORIES.map((story, idx) => (
                    <div key={story.id} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-white"
                            initial={{ width: "0%" }}
                            animate={{ width: idx < currentIndex ? "100%" : idx === currentIndex ? "100%" : "0%" }}
                            transition={{ duration: idx === currentIndex ? 5 : 0 }}
                            onAnimationComplete={() => {
                                if (idx === currentIndex && !story.isLast) {
                                    handleNext();
                                }
                            }}
                        />
                    </div>
                ))}
            </div>

            {/* Content */}
            <AnimatePresence mode='wait'>
                <motion.div
                    key={currentIndex}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className={`flex-1 flex flex-col items-center justify-center p-8 bg-gradient-to-br ${currentStory.bg}`}
                    onClick={handleNext}
                >
                    <div className="text-8xl mb-8 animate-bounce">{currentStory.emoji}</div>
                    <h1 className="text-4xl font-bold text-center mb-4">{currentStory.title}</h1>
                    <p className="text-lg text-center text-white/80">{currentStory.description}</p>
                </motion.div>
            </AnimatePresence>

            {/* Controls */}
            <div className="p-6 pb-12 flex justify-between items-center bg-black/20 backdrop-blur-sm absolute bottom-0 w-full">
                <button onClick={handleSkip} className="text-white/60 font-medium px-4 py-2">
                    Skip
                </button>
                <button
                    onClick={handleNext}
                    className="bg-white text-black px-6 py-3 rounded-full font-bold flex items-center gap-2 active:scale-95 transition-transform"
                >
                    {currentStory.isLast ? "Start Playing" : "Next"} <ChevronRight size={20} />
                </button>
            </div>
        </div>
    );
};
