import React from 'react';

interface SpinnerProps {
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
    color?: string;
}

const sizeMap = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',
    xl: 'h-16 w-16 border-4',
};

const Spinner: React.FC<SpinnerProps> = ({
    size = 'md',
    className = '',
    color = 'border-primary'
}) => {
    return (
        <div className={`flex items-center justify-center ${className}`}>
            <div
                className={`
          ${sizeMap[size]} 
          animate-spin rounded-full 
          border-t-transparent 
          ${color}
        `}
                style={{
                    borderWidth: size === 'sm' ? '2px' : size === 'md' ? '3px' : '4px'
                }}
            />
        </div>
    );
};

export default Spinner;