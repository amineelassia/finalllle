import React from 'react';

export const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
    <div className={`void-glass rounded-[24px] p-6 ${className}`}>
        {children}
    </div>
);
