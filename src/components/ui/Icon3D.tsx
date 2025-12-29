import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

export const Icon3D: React.FC<{
    src: string;
    size?: number;
    className?: string;
    fallbackIcon?: React.ElementType
}> = ({ src, size = 48, className = "", fallbackIcon: Fallback = ImageOff }) => {
    const [error, setError] = useState(false);

    if (error) {
        return (
            <div
                style={{ width: size, height: size }}
                className={`flex items-center justify-center bg-transparent rounded-lg ${className}`}
            >
                <Fallback size={size * 0.6} className="text-white/20" />
            </div>
        );
    }

    return (
        <img
            src={src}
            style={{ width: size, height: size }}
            className={`object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.4)] will-change-transform ${className}`}
            alt="3d-icon"
            onError={() => setError(true)}
            loading="lazy"
        />
    );
};
