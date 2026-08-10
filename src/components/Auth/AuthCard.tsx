/* src/components/auth/AuthCard.tsx */
import React from 'react';

interface AuthCardProps {
    children: React.ReactNode;
    title?: string;
    subtitle?: string;
    logo?: string;
}

const AuthCard: React.FC<AuthCardProps> = ({
    children,
    title,
    subtitle,
    logo
}) => {
    return (
        <div className="flex min-h-screen items-center justify-center bg-[#0F172A] p-4 sm:p-8">
            <div className="w-full max-w-[1050px] overflow-hidden rounded-[32px] bg-[#1C2434] shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/5">
                <div className="grid grid-cols-1 items-center gap-12 p-8 md:p-20 md:grid-cols-2">
                    {/* Left side - branding */}
                    <div className="flex flex-col items-center md:items-start">
                        {logo && (
                            <div className="hidden rounded-2xl bg-white p-6 shadow-lg md:inline-block">
                                <img src={logo} alt="Logo" className="w-full max-w-[280px] object-contain" />
                            </div>
                        )}
                        {title && (
                            <h1 className="mb-6 text-center text-3xl font-bold leading-tight text-white md:mb-10 md:text-left md:text-4xl">
                                {title}
                            </h1>
                        )}
                        {subtitle && (
                            <p className="mt-4 text-center text-sm text-gray-400 md:text-left">
                                {subtitle}
                            </p>
                        )}
                    </div>

                    {/* Right side - form */}
                    <div className="mx-auto w-full max-w-[420px]">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthCard;