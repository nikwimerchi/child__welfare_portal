import defaultTheme from 'tailwindcss/defaultTheme'

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}", "./pages/**/*.{js,ts,jsx,tsx}"],
    theme: {
        extend: {
            fontFamily: {
                satoshi: ['Satoshi', 'sans-serif'],
            },
            colors: {
                primary: '#3C50E0',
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
            },
            spacing: {
                '7.5': '1.875rem',
            },
            boxShadow: {
                default: '0px 8px 13px -3px rgba(0, 0, 0, 0.07)',
                card: '0px 1px 3px rgba(0, 0, 0, 0.12), 0px 1px 2px rgba(0, 0, 0, 0.24)',
            },
        },
    },
    plugins: [],
}