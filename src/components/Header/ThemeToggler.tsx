import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

const ThemeToggler: React.FC = () => {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;

    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      onClick={toggleTheme}
      className="relative flex h-8 w-14 cursor-pointer items-center rounded-full bg-stroke p-1 duration-300 ease-in-out dark:bg-primary"
      aria-label="Toggle Theme"
    >
      <div
        className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-sm transition-all duration-300 ease-in-out ${theme === 'dark' ? 'translate-x-6' : 'translate-x-0'
          }`}
      >
        {theme === 'dark' ? (
          <Moon size={14} className="text-primary" />
        ) : (
          <Sun size={14} className="text-warning" />
        )}
      </div>
    </button>
  );
};

export default ThemeToggler;