import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Gift, AlertOctagon, Info } from 'lucide-react';
import { GameEvent } from '../../types';
import { api } from '../../lib/api';

export const EventManager: React.FC = () => {
    const [events, setEvents] = useState<GameEvent[]>([]);
    const [currentEvent, setCurrentEvent] = useState<GameEvent | null>(null);

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const activeEvents = await api.getActiveEvents();
                if (activeEvents && activeEvents.length > 0) {
                    // Sort by priority (higher first)
                    const sorted = activeEvents.sort((a: any, b: any) => b.priority - a.priority);
                    setEvents(sorted);
                    setCurrentEvent(sorted[0]);
                }
            } catch (e) {
                console.error("Failed to fetch events:", e);
            }
        };
        fetchEvents();
    }, []);

    const handleClose = async (event: GameEvent) => {
        // Mark as seen in backend
        try {
            await api.markEventSeen(event.id);
        } catch (e) { console.error(e); }

        // Remove from local list and show next if any
        setEvents(prev => {
            const next = prev.slice(1);
            setCurrentEvent(next.length > 0 ? next[0] : null);
            return next;
        });
    };

    const handleAction = (event: GameEvent) => {
        if (event.action_type === 'EXTERNAL_LINK' && event.action_value) {
            window.open(event.action_value, '_blank');
        }
        handleClose(event);
    };

    if (!currentEvent) return null;

    // Special Case for Maintenance - Blocking
    if (currentEvent.type === 'MAINTENANCE') {
        return (
            <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-8 text-center">
                <AlertOctagon size={64} className="text-red-500 mb-4 animate-pulse" />
                <h1 className="text-2xl font-bold text-white mb-2">{currentEvent.title}</h1>
                <p className="text-gray-400">{currentEvent.description}</p>
            </div>
        );
    }

    // Default Modal UI
    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4"
            >
                <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-gray-900 border border-white/10 rounded-2xl overflow-hidden max-w-sm w-full shadow-2xl"
                >
                    {currentEvent.image_url && (
                        <div className="h-40 w-full bg-gray-800">
                            <img src={currentEvent.image_url} alt={currentEvent.title} className="w-full h-full object-cover" />
                        </div>
                    )}

                    <div className="p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <span className={`text-xs font-bold px-2 py-1 rounded-full mb-2 inline-block
                                    ${currentEvent.type === 'PROMO' ? 'bg-purple-900 text-purple-200' :
                                        currentEvent.type === 'UPDATE' ? 'bg-blue-900 text-blue-200' :
                                            currentEvent.type === 'QUEST' ? 'bg-yellow-900 text-yellow-200' : 'bg-gray-800'
                                    }`}
                                >
                                    {currentEvent.type}
                                </span>
                                <h2 className="text-xl font-bold text-white">{currentEvent.title}</h2>
                            </div>
                            <button onClick={() => handleClose(currentEvent)} className="text-gray-400 hover:text-white">
                                <X size={24} />
                            </button>
                        </div>

                        <p className="text-gray-300 text-sm mb-6 leading-relaxed">
                            {currentEvent.description}
                        </p>

                        <button
                            onClick={() => handleAction(currentEvent)}
                            className="w-full bg-white text-black font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-200 transition-colors"
                        >
                            {currentEvent.action_type === 'EXTERNAL_LINK' ? <><ExternalLink size={18} /> Open Link</> :
                                currentEvent.action_type === 'REWARD' ? <><Gift size={18} /> Claim Reward</> :
                                    "Got it"}
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
};
