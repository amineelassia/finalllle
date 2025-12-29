import React from 'react';
import { ViewState } from '../../types';
import { House, Pickaxe, ClipboardList, Users, Trophy } from 'lucide-react';

interface NavigationProps {
    currentView: ViewState;
    setView: (view: ViewState) => void;
}

const NavItem: React.FC<{
    view: ViewState;
    current: ViewState;
    icon: React.ElementType;
    onClick: () => void
}> = ({ view, current, icon: Icon, onClick }) => {
    const isActive = view === current;
    return (
        <button
            onClick={onClick}
            className={`relative flex items-center justify-center w-12 h-12 rounded-full transition-all duration-200 tap-highlight ${isActive ? 'scale-105' : 'scale-100 hover:bg-white/5'
                }`}
        >
            <Icon
                size={22}
                strokeWidth={isActive ? 2.5 : 1.5}
                className={`transition-all duration-300 ${isActive
                        ? 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]'
                        : 'text-mono-dim'
                    }`}
            />
            {isActive && (
                <span className="absolute -bottom-1 w-1 h-1 bg-white rounded-full" />
            )}
        </button>
    );
};

export const Navigation: React.FC<NavigationProps> = ({ currentView, setView }) => {
    return (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full flex justify-center px-4">
            {/* Minimalist Floating Pill */}
            <div className="bg-[#111111] border border-white/10 px-4 py-2 rounded-full flex items-center gap-1 sm:gap-4 shadow-2xl overflow-x-auto no-scrollbar max-w-full">
                <NavItem
                    view={ViewState.HOME}
                    current={currentView}
                    icon={House}
                    onClick={() => setView(ViewState.HOME)}
                />
                <NavItem
                    view={ViewState.MINE}
                    current={currentView}
                    icon={Pickaxe}
                    onClick={() => setView(ViewState.MINE)}
                />
                <NavItem
                    view={ViewState.TASKS}
                    current={currentView}
                    icon={ClipboardList}
                    onClick={() => setView(ViewState.TASKS)}
                />
                <NavItem
                    view={ViewState.LEADERBOARD}
                    current={currentView}
                    icon={Trophy}
                    onClick={() => setView(ViewState.LEADERBOARD)}
                />
                <NavItem
                    view={ViewState.FRIENDS}
                    current={currentView}
                    icon={Users}
                    onClick={() => setView(ViewState.FRIENDS)}
                />
            </div>
        </div>
    );
};
