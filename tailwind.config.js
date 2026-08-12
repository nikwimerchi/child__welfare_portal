import defaultTheme from 'tailwindcss/defaultTheme'

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}", "./pages/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                satoshi: ['Satoshi', 'sans-serif'],
                ...defaultTheme.fontFamily,
            },
            colors: {
                primary: {
                    DEFAULT: '#3C50E0',
                    50: '#EBEEFB',
                    100: '#D6DCF7',
                    200: '#ADB9EF',
                    300: '#8496E7',
                    400: '#5B73DF',
                    500: '#3C50E0',
                    600: '#2539B8',
                    700: '#1B2986',
                    800: '#111A54',
                    900: '#080C2A',
                    950: '#040614',
                },
                'whiter': '#FFFFFF',
                'body-bg': '#F1F5F9',
                'stroke': '#E2E8F0',
                'waterloo': '#64748B',
                'boxdark': '#1A222C',
                'boxdark-2': '#24303F',
                'body': '#64748B',
                'bodydark': '#AEB7C0',
                'bodydark2': '#8A99AF',
                'strokedark': '#2E3A47',
                'gray-2': '#F7F9FC',
                'meta-2': '#EFF2F7',
                'meta-4': '#313D4A',
                'form-input': '#1d2a39',
                success: '#10B981',
                warning: '#F59E0B',
                error: '#EF4444',
                info: '#6366F1',
            },
            spacing: {
                '7.5': '1.875rem',
            },
            boxShadow: {
                default: '0px 8px 13px -3px rgba(0, 0, 0, 0.07)',
                card: '0px 1px 3px rgba(0, 0, 0, 0.12), 0px 1px 2px rgba(0, 0, 0, 0.24)',
                'card-hover': '0px 10px 40px rgba(0, 0, 0, 0.08)',
                'dropdown': '0px 10px 40px rgba(0, 0, 0, 0.12)',
                'modal': '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
                'glow': '0px 0px 30px rgba(60, 80, 224, 0.15)',
            },
            animation: {
                'fade-in': 'fadeIn 0.3s ease-in-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'slide-down': 'slideDown 0.3s ease-out',
                'scale-in': 'scaleIn 0.2s ease-out',
                'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
                'bounce-slow': 'bounce 2s infinite',
                'spin-slow': 'spin 3s linear infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(10px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
                slideDown: {
                    '0%': { transform: 'translateY(-10px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
                scaleIn: {
                    '0%': { transform: 'scale(0.95)', opacity: '0' },
                    '100%': { transform: 'scale(1)', opacity: '1' },
                },
                pulseSoft: {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.7' },
                },
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },
            backdropBlur: {
                xs: '2px',
            },
        },
    },
    plugins: [],
}