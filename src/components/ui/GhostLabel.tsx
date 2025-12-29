import React from 'react';

export const GhostLabel: React.FC<{ text: string; className?: string }> = ({ text, className = "" }) => (
    <div className={`text-[10px] uppercase tracking-[0.25em] text-mono-dim font-bold mb-2 ${className}`}>
        {text}
    </div>
);
