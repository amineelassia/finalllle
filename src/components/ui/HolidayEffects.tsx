import React from 'react';
import { Snowflake } from 'lucide-react';

export const HolidayLights: React.FC = () => {
    return (
        <div className="absolute top-0 left-0 w-full flex justify-between px-4 z-0 opacity-50 overflow-hidden pointer-events-none">
            {[...Array(12)].map((_, i) => (
                <div
                    key={`light-${i}`}
                    className="w-1 h-1 bg-white rounded-full animate-twinkle"
                    style={{
                        animationDelay: `${i * 0.3}s`,
                        marginTop: i % 2 === 0 ? '-10px' : '4px', // Zigzag hang
                        boxShadow: '0 0 10px rgba(255,255,255,0.5)'
                    }}
                />
            ))}
        </div>
    );
};

export const SnowSystem: React.FC = () => {
    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {[...Array(40)].map((_, i) => (
                <div
                    key={`snow-${i}`}
                    className="absolute bg-white rounded-full animate-snow-fall"
                    style={{
                        width: Math.random() * 3 + 'px',
                        height: Math.random() * 3 + 'px',
                        left: Math.random() * 100 + '%',
                        top: -10 + '%',
                        animationDuration: (Math.random() * 5 + 8) + 's',
                        animationDelay: (Math.random() * 5) + 's',
                        opacity: Math.random() * 0.4 + 0.1
                    }}
                />
            ))}
        </div>
    );
};

export const SnowParticle: React.FC<{ x: number, y: number, text?: string, color?: string, combo?: number }> = ({ x, y, text, color = '#ffffff', combo }) => {
    const tx = (Math.random() - 0.5) * 100;
    return (
        <div
            className="fixed pointer-events-none z-50 select-none flex flex-col items-center justify-center"
            style={{
                left: x,
                top: y,
                '--tx': `${tx}px`,
                color: color,
                animation: 'spark-fall 0.8s ease-out forwards',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)'
            } as React.CSSProperties}
        >
            {text ? (
                <>
                    <span className="text-2xl font-black tracking-tighter drop-shadow-md">{text}</span>
                    {combo && combo > 4 && (
                        <span className="text-xs font-black italic tracking-widest animate-pulse drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">
                            x{combo}
                        </span>
                    )}
                </>
            ) : (
                <Snowflake size={20} className="fill-white opacity-80" style={{ color }} />
            )}
        </div>
    );
};
