/* src/components/auth/PasswordStrength.tsx */
import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordStrengthProps {
    password: string;
    showRequirements?: boolean;
}

interface Requirement {
    key: string;
    label: string;
    met: boolean;
}

const PasswordStrength: React.FC<PasswordStrengthProps> = ({
    password,
    showRequirements = true
}) => {
    const requirements: Requirement[] = [
        { key: 'length', label: 'At least 8 characters', met: password.length >= 8 },
        { key: 'uppercase', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
        { key: 'lowercase', label: 'Lowercase letter', met: /[a-z]/.test(password) },
        { key: 'number', label: 'Number', met: /\d/.test(password) },
        { key: 'special', label: 'Special character', met: /[^a-zA-Z0-9]/.test(password) },
    ];

    const score = requirements.filter(r => r.met).length;

    const getStrengthLabel = (score: number): { label: string; color: string } => {
        const map = [
            { score: 0, label: 'Very Weak', color: 'text-red-500' },
            { score: 1, label: 'Weak', color: 'text-red-400' },
            { score: 2, label: 'Fair', color: 'text-orange-400' },
            { score: 3, label: 'Good', color: 'text-yellow-400' },
            { score: 4, label: 'Strong', color: 'text-green-400' },
            { score: 5, label: 'Very Strong', color: 'text-green-500' },
        ];
        return map[score] || map[0];
    };

    const strength = getStrengthLabel(score);
    const percentage = (score / 5) * 100;

    if (!password) return null;

    return (
        <div className="mt-2 space-y-2">
            {/* Progress bar */}
            <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 rounded-full bg-gray-700 overflow-hidden">
                    <div
                        className={`h-full transition-all duration-300 bg-${strength.color.replace('text-', '')}`}
                        style={{ width: `${percentage}%` }}
                    />
                </div>
                <span className={`text-xs font-medium ${strength.color}`}>
                    {strength.label}
                </span>
            </div>

            {/* Requirements checklist */}
            {showRequirements && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    {requirements.map((req) => (
                        <div
                            key={req.key}
                            className={`flex items-center gap-1.5 text-xs ${req.met ? 'text-green-400' : 'text-gray-500'}`}
                        >
                            {req.met ? <Check size={12} /> : <X size={12} />}
                            <span>{req.label}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PasswordStrength;