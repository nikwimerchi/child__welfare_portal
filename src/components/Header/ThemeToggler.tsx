import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeTogglerProps {
  showLabel?: boolean;
  className?: string;
}

const ThemeToggler: React.FC<ThemeTogglerProps> = ({
  showLabel = false,
  className = ''
}) => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;

    root.classList.add('theme-transition');

    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    localStorage.setItem('theme', theme);

    setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 300);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const isDark = theme === 'dark';

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <span className="text-sm font-medium text-waterloo dark:text-bodydark2">
        {isDark ? 'Dark' : 'Light'}
      </span>

      <button
        onClick={toggleTheme}
        className={`
          relative flex h-8 w-14 cursor-pointer items-center rounded-full 
          transition-all duration-300 ease-in-out 
          focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 
          dark:focus:ring-offset-boxdark
          ${isDark ? 'bg-primary' : 'bg-stroke'}
        `}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
        role="switch"
        aria-checked={isDark}
      >
        <span
          className={`
            flex h-6 w-6 items-center justify-center rounded-full 
            bg-white shadow-sm transition-all duration-300 ease-in-out 
            ${isDark ? 'translate-x-6' : 'translate-x-0'}
          `}
        >
          {isDark ? (
            <Moon size={14} className="text-primary" />
          ) : (
            <Sun size={14} className="text-warning" />
          )}
        </span>
      </button>
    </div>
  );
};

export default ThemeToggler;