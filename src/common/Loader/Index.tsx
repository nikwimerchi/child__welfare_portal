import { useEffect, useState } from 'react';

/* ------------------------------ Types ------------------------------ */

type LoaderSize = 'sm' | 'md' | 'lg' | 'xl';
type LoaderVariant = 'spinner' | 'dots' | 'pulse' | 'bars';

interface LoaderProps {
  variant?: LoaderVariant;
  size?: LoaderSize;
  label?: string;
  fullScreen?: boolean;
  delay?: number;
  className?: string;
  /** Tailwind border color class for the spinner (default: border-primary) */
  color?: string;
}

/* ---------------------------- Constants ---------------------------- */

const SIZE_PX: Record<LoaderSize, number> = { sm: 20, md: 36, lg: 56, xl: 80 };
const BORDER_WIDTH: Record<LoaderSize, number> = { sm: 2, md: 3, lg: 4, xl: 6 };

/* ---------------------------- Variants ---------------------------- */

const Spinner = ({ size, color = 'border-primary' }: { size: LoaderSize; color?: string }) => {
  const px = SIZE_PX[size];
  const bw = BORDER_WIDTH[size];
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-spin rounded-full border-solid ${color} border-t-transparent`}
      style={{ width: px, height: px, borderWidth: bw }}
    />
  );
};

const Dots = ({ size }: { size: LoaderSize }) => {
  const dot = SIZE_PX[size] / 3.5;
  return (
    <div className="flex items-center gap-1.5" role="status" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="rounded-full bg-primary"
          style={{
            width: dot,
            height: dot,
            animation: 'loader-bounce 1.2s ease-in-out infinite',
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </div>
  );
};

const Pulse = ({ size }: { size: LoaderSize }) => {
  const px = SIZE_PX[size];
  return (
    <div className="relative" style={{ width: px, height: px }} role="status" aria-label="Loading">
      <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-60" />
      <span className="absolute inset-0 rounded-full bg-primary" />
    </div>
  );
};

const Bars = ({ size }: { size: LoaderSize }) => {
  const height = SIZE_PX[size];
  const barWidth = Math.max(3, height / 6);
  return (
    <div className="flex items-end gap-1" style={{ height }} role="status" aria-label="Loading">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className="rounded-t bg-primary"
          style={{
            width: barWidth,
            height: '100%',
            transformOrigin: 'bottom',
            animation: 'loader-bars 1s ease-in-out infinite',
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
};

/* ------------------------ Keyframes (once) ------------------------ */

const injectKeyframes = () => {
  if (typeof document === 'undefined') return;
  if (document.getElementById('cw-loader-keyframes')) return;
  const style = document.createElement('style');
  style.id = 'cw-loader-keyframes';
  style.textContent = `
    @keyframes loader-bounce {
      0%, 80%, 100% { transform: translateY(0); opacity: 0.6; }
      40% { transform: translateY(-60%); opacity: 1; }
    }
    @keyframes loader-bars {
      0%, 100% { transform: scaleY(0.4); opacity: 0.6; }
      50% { transform: scaleY(1); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
};

/* -------------------------- Main Component -------------------------- */

const Loader = ({
  variant = 'spinner',
  size = 'lg',
  label,
  fullScreen = true,
  delay = 0,
  className = '',
  color,
}: LoaderProps) => {
  const [visible, setVisible] = useState(delay === 0);

  useEffect(() => {
    injectKeyframes();
  }, []);

  useEffect(() => {
    if (delay === 0) return;
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  if (!visible) return null;

  const inner = (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${className}`}
      aria-live="polite"
    >
      {variant === 'spinner' && <Spinner size={size} color={color} />}
      {variant === 'dots' && <Dots size={size} />}
      {variant === 'pulse' && <Pulse size={size} />}
      {variant === 'bars' && <Bars size={size} />}

      {label && (
        <p className="animate-pulse text-sm font-medium text-bodydark2 dark:text-bodydark">
          {label}
        </p>
      )}
    </div>
  );

  if (!fullScreen) return inner;

  return (
    <div className="flex h-screen items-center justify-center bg-white dark:bg-black">
      {inner}
    </div>
  );
};

export default Loader;