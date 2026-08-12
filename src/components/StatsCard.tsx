import React from 'react';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: React.ElementType;
    color?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple';
    trend?: {
        value: number;
        isPositive: boolean;
        label?: string;
    };
    subtitle?: string;
    className?: string;
}

const colorMap = {
    primary: 'bg-primary/10 text-primary dark:bg-primary/20',
    success: 'bg-success/10 text-success dark:bg-success/20',
    warning: 'bg-warning/10 text-warning dark:bg-warning/20',
    error: 'bg-error/10 text-error dark:bg-error/20',
    info: 'bg-info/10 text-info dark:bg-info/20',
    purple: 'bg-purple-500/10 text-purple-500 dark:bg-purple-500/20',
};

const StatsCard: React.FC<StatsCardProps> = ({
    title,
    value,
    icon: Icon,
    color = 'primary',
    trend,
    subtitle,
    className = ''
}) => {
    const getTrendColor = (isPositive: boolean) => {
        return isPositive ? 'text-success' : 'text-error';
    };

    return (
        <div className={`card card-hover ${className}`}>
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    <p className="text-sm font-medium text-waterloo dark:text-bodydark2">
                        {title}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-boxdark dark:text-white">
                        {value}
                    </p>
                    {subtitle && (
                        <p className="mt-0.5 text-xs text-waterloo dark:text-bodydark2">
                            {subtitle}
                        </p>
                    )}
                    {trend && (
                        <p className={`mt-1 flex items-center gap-0.5 text-xs ${getTrendColor(trend.isPositive)}`}>
                            {trend.isPositive ? (
                                <ArrowUpIcon className="h-3 w-3" />
                            ) : (
                                <ArrowDownIcon className="h-3 w-3" />
                            )}
                            {Math.abs(trend.value)}%
                            <span className="text-waterloo dark:text-bodydark2">
                                {trend.label || 'vs last month'}
                            </span>
                        </p>
                    )}
                </div>
                <div className={`rounded-xl p-3 ${colorMap[color]}`}>
                    <Icon className="h-6 w-6" />
                </div>
            </div>
        </div>
    );
};

export default StatsCard;