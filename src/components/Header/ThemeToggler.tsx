import React, { useCallback, useEffect, useState } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';

/* ------------------------------ Types ------------------------------ */

type Theme = 'light' | 'dark' | 'system';
type Variant = 'switch' | 'pill' | 'icon';

interface ThemeTogglerProps {
  /** Visual style of the toggler */
  variant?: Variant;
  /** Show the current theme label next to the control (switch variant only) */
  showLabel?: boolean;
  /** Extra classes on the outer wrapper */
  className?: string;
}

const STORAGE_KEY = 'theme';

/* --------------------------- Helpers --------------------------- */

const getSystemTheme = (): 'light' | 'dark' =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';

const resolveTheme = (theme: Theme): 'light' | 'dark' =>
  theme === 'system' ? getSystemTheme() : theme;

const readStoredTheme = (): Theme => {
  if (typeof window === 'undefined') return 'system';
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  return 'system';
};

/* --------------------------- Hook --------------------------- */

/** Shared logic — apply theme to <html>, persist, sync across tabs. */
const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(readStoredTheme);

  /* Apply theme whenever it changes (and on mount) */
  useEffect(() => {
    const root = document.documentElement;

    root.classList.add('theme-transition');

    const effective = resolveTheme(theme);
    if (effective === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    localStorage.setItem(STORAGE_KEY, theme);

    const t = setTimeout(() => root.classList.remove('theme-transition'), 300);
    return () => clearTimeout(t);
  }, [theme]);

  /* React to OS-level changes when in "system" mode */
  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const root = document.documentElement;
      if (mq.matches) root.classList.add('dark');
      else root.classList.remove('dark');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  /* Sync across tabs */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        setTheme(e.newValue as Theme);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const cycle = useCallback(() => {
    setTheme((prev) => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'system';
      return 'light';
    });
  }, []);

  const set = useCallback((next: Theme) => setTheme(next), []);

  return { theme, resolved: resolveTheme(theme), set, cycle };
};

/* --------------------------- Variant: Switch --------------------------- */

const SwitchVariant = ({
  theme,
  isDark,
  onToggle,
  showLabel,
}: {
  theme: Theme;
  isDark: boolean;
  onToggle: () => void;
  showLabel: boolean;
}) => (
  <div className="inline-flex items-center gap-3">
    {showLabel && (
      <span className="text-sm font-medium text-bodydark2 capitalize">
        {theme === 'system' ? 'System' : isDark ? 'Dark' : 'Light'}
      </span>
    )}

    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className={`relative flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-boxdark ${
        isDark ? 'bg-primary' : 'bg-stroke'
      }`}
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-300 ease-out ${
          isDark ? 'translate-x-7' : 'translate-x-1'
        }`}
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

/* --------------------------- Variant: Pill --------------------------- */

const PillVariant = ({
  theme,
  onSet,
}: {
  theme: Theme;
  onSet: (t: Theme) => void;
}) => {
  const options: { value: Theme; label: string; Icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', Icon: Sun },
    { value: 'dark', label: 'Dark', Icon: Moon },
    { value: 'system', label: 'System', Icon: Monitor },
  ];

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-full border border-stroke bg-gray-2/50 p-0.5 dark:border-strokedark dark:bg-meta-4/50"
      role="radiogroup"
      aria-label="Theme selection"
    >
      {options.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSet(value)}
            title={label}
            aria-label={`Use ${label} theme`}
            className={`flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active
                ? 'bg-white text-primary shadow-sm dark:bg-boxdark dark:text-white'
                : 'text-bodydark2 hover:text-black dark:hover:text-white'
            }`}
          >
            <Icon size={13} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

/* --------------------------- Variant: Icon --------------------------- */

const IconVariant = ({
  isDark,
  onToggle,
}: {
  isDark: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
    title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
    className="group relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-bodydark2 transition-all hover:bg-black/5 hover:text-primary active:scale-95 dark:hover:bg-white/5 dark:hover:text-white"
  >
    {/* Sun icon */}
    <Sun
      size={20}
      className={`absolute transition-all duration-300 ${
        isDark
          ? 'rotate-90 scale-0 opacity-0'
          : 'rotate-0 scale-100 opacity-100'
      }`}
    />
    {/* Moon icon */}
    <Moon
      size={20}
      className={`absolute transition-all duration-300 ${
        isDark
          ? 'rotate-0 scale-100 opacity-100'
          : '-rotate-90 scale-0 opacity-0'
      }`}
    />
  </button>
);

/* --------------------------- Main Component --------------------------- */

const ThemeToggler: React.FC<ThemeTogglerProps> = ({
  variant = 'switch',
  showLabel = false,
  className = '',
}) => {
  const { theme, resolved, set, cycle } = useTheme();
  const isDark = resolved === 'dark';

  const handleToggle = () => {
    // Switch and icon variants just flip light↔dark
    if (variant === 'switch' || variant === 'icon') {
      set(isDark ? 'light' : 'dark');
    } else {
      cycle();
    }
  };

  return (
    <div className={`inline-flex items-center ${className}`}>
      {variant === 'switch' && (
        <SwitchVariant
          theme={theme}
          isDark={isDark}
          onToggle={handleToggle}
          showLabel={showLabel}
        />
      )}

      {variant === 'pill' && <PillVariant theme={theme} onSet={set} />}

      {variant === 'icon' && (
        <IconVariant isDark={isDark} onToggle={handleToggle} />
      )}
    </div>
  );
};

export default ThemeToggler;