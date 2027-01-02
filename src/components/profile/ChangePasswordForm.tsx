import { useMemo, useState } from 'react';
import {
  BsEye,
  BsEyeSlash,
  BsLock,
  BsCheckLg,
  BsXCircle,
  BsCheckCircleFill,
  BsCircle,
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../../../utils/supabaseClient';
import Loader from '../../common/Loader/Index';

/* ------------------------------ Constants ------------------------------ */

const MIN_LENGTH = 8;

interface PasswordRule {
  id: string;
  label: string;
  test: (value: string) => boolean;
}

const RULES: PasswordRule[] = [
  { id: 'length', label: `At least ${MIN_LENGTH} characters`, test: (v) => v.length >= MIN_LENGTH },
  { id: 'letter', label: 'Contains a letter', test: (v) => /[a-zA-Z]/.test(v) },
  { id: 'number', label: 'Contains a number', test: (v) => /\d/.test(v) },
];

/* --------------------------- Strength Meter --------------------------- */

const getStrength = (password: string): { score: 0 | 1 | 2 | 3 | 4; label: string; color: string } => {
  if (!password) return { score: 0, label: '', color: '' };

  let score = 0;
  if (password.length >= MIN_LENGTH) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const capped = Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;

  const meta: Record<number, { label: string; color: string }> = {
    1: { label: 'Weak', color: 'bg-danger' },
    2: { label: 'Fair', color: 'bg-warning' },
    3: { label: 'Good', color: 'bg-blue-500' },
    4: { label: 'Strong', color: 'bg-success' },
  };

  return { score: capped, ...(meta[capped] ?? { label: '', color: '' }) };
};

const StrengthMeter = ({ password }: { password: string }) => {
  const { score, label, color } = getStrength(password);

  if (!password) return null;

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              i <= score ? color : 'bg-gray-200 dark:bg-meta-4'
            }`}
          />
        ))}
      </div>
      {label && (
        <p className={`text-xs font-medium transition-colors ${
          score <= 1 ? 'text-danger' : score === 2 ? 'text-warning' : score === 3 ? 'text-blue-500' : 'text-success'
        }`}>
          Password strength: {label}
        </p>
      )}
    </div>
  );
};

/* ----------------------------- Field ----------------------------- */

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete?: string;
  placeholder?: string;
}

const PasswordField = ({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  autoComplete = 'new-password',
  placeholder,
}: FieldProps) => (
  <div>
    <label
      htmlFor={id}
      className="mb-2 block text-xs font-bold uppercase tracking-wide text-black dark:text-white"
    >
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="w-full rounded-lg border border-stroke bg-white px-4 py-2.5 pr-11 text-sm text-black outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-strokedark dark:bg-boxdark dark:text-white dark:focus:ring-primary/30"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-bodydark2 transition-colors hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        {show ? <BsEyeSlash size={16} /> : <BsEye size={16} />}
      </button>
    </div>
  </div>
);

/* --------------------------- Requirements --------------------------- */

const Requirements = ({ password }: { password: string }) => (
  <div className="mt-3 rounded-lg border border-stroke bg-gray-50 p-3 dark:border-strokedark dark:bg-meta-4/50">
    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-bodydark2">
      Password requirements
    </p>
    <ul className="space-y-1">
      {RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li
            key={rule.id}
            className={`flex items-center gap-2 text-xs transition-colors ${
              met ? 'text-success' : 'text-bodydark2'
            }`}
          >
            {met ? (
              <BsCheckCircleFill size={12} className="shrink-0" />
            ) : (
              <BsCircle size={12} className="shrink-0" />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
      {password.length > 0 && password !== '' && (
        <li
          className={`flex items-center gap-2 text-xs transition-colors ${
            !RULES.some((r) => r.id === 'length' && !r.test(password)) ? 'text-success' : 'text-bodydark2'
          }`}
        >
          {password.length > 0 && !/[^A-Za-z0-9]/.test(password) ? (
            <BsCircle size={12} className="shrink-0" />
          ) : (
            <BsCheckCircleFill size={12} className="shrink-0" />
          )}
          <span>Optional: special character (!@#$…)</span>
        </li>
      )}
    </ul>
  </div>
);

/* ----------------------------- Main Form ----------------------------- */

const ChangePasswordForm = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  /* Live validation */
  const isValid = useMemo(() => {
    if (!current) return false;
    if (next.length < MIN_LENGTH) return false;
    if (next === current) return false;
    if (next !== confirm) return false;
    return RULES.every((r) => r.test(next));
  }, [current, next, confirm]);

  const reset = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
  };

  const validate = (): string | null => {
    if (!current) return 'Please enter your current password.';
    if (next.length < MIN_LENGTH)
      return `New password must be at least ${MIN_LENGTH} characters.`;
    if (next === current) return 'New password must be different from the current one.';
    if (next !== confirm) return 'Passwords do not match.';
    const failed = RULES.find((r) => !r.test(next));
    if (failed) return `Password requirement not met: ${failed.label}.`;
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }

    try {
      setIsSaving(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error('Unable to resolve user email.');

      // Verify current password with a temp client (no SIGNED_IN on main)
      const tempClient = createClient(
        import.meta.env.VITE_SUPABASE_URL as string,
        import.meta.env.VITE_SUPABASE_ANON_KEY as string,
        {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
          },
        },
      );

      const { error: verifyError } = await tempClient.auth.signInWithPassword({
        email: user.email,
        password: current,
      });
      if (verifyError) throw new Error('Current password is incorrect.');

      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      if (updateError) throw updateError;

      try {
        await supabase.auth.signOut({ scope: 'others' });
      } catch {
        /* non-fatal */
      }

      toast.success('Password updated successfully!');
      reset();
    } catch (err) {
      console.error('Password change failed:', err);
      toast.error((err as Error).message || 'Failed to update password.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="border-t border-stroke pt-6 text-left dark:border-strokedark">
      {/* Header */}
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <BsLock size={18} />
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-wider text-black dark:text-white">
            Change Password
          </h4>
          <p className="text-xs text-bodydark2">
            Choose a strong password to keep your account secure.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Current Password */}
        <PasswordField
          id="currentPassword"
          label="Current Password"
          value={current}
          onChange={setCurrent}
          show={showCurrent}
          onToggle={() => setShowCurrent((s) => !s)}
          autoComplete="current-password"
          placeholder="Enter your current password"
        />

        {/* New + Confirm grid */}
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            id="newPassword"
            label="New Password"
            value={next}
            onChange={setNext}
            show={showNext}
            onToggle={() => setShowNext((s) => !s)}
            placeholder="At least 8 characters"
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm Password"
            value={confirm}
            onChange={setConfirm}
            show={showConfirm}
            onToggle={() => setShowConfirm((s) => !s)}
            placeholder="Repeat new password"
          />
        </div>

        {/* Match indicator for confirm */}
        {confirm.length > 0 && next.length > 0 && (
          <p
            className={`-mt-2 flex items-center gap-1.5 text-xs ${
              next === confirm ? 'text-success' : 'text-danger'
            }`}
          >
            {next === confirm ? (
              <>
                <BsCheckCircleFill size={12} /> Passwords match
              </>
            ) : (
              <>
                <BsXCircle size={12} /> Passwords do not match
              </>
            )}
          </p>
        )}

        {/* Strength meter */}
        <StrengthMeter password={next} />

        {/* Requirements checklist */}
        {next.length > 0 && <Requirements password={next} />}

        {/* Submit button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving || !isValid}
            className="group flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 hover:shadow-primary/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
          >
            {isSaving ? (
              <Loader fullScreen={false} size="sm" color="border-white" />
            ) : (
              <BsCheckLg className="transition-transform group-hover:scale-110" />
            )}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordForm;