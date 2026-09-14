import { useState } from 'react';
import { BsEye, BsEyeSlash, BsLock, BsCheckLg } from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { supabase } from '../../../utils/supabaseClient';
import Loader from '../../common/Loader/Index';

const MIN_LENGTH = 8;

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  onToggle: () => void;
}

const PasswordField = ({ id, label, value, onChange, show, onToggle }: FieldProps) => (
  <div>
    <label htmlFor={id} className="mb-2 block text-xs font-bold uppercase text-black dark:text-white">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password"
        className="w-full rounded border border-stroke bg-white px-4 py-2.5 pr-11 text-black outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark dark:text-white"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-bodydark2 hover:text-primary"
      >
        {show ? <BsEyeSlash /> : <BsEye />}
      </button>
    </div>
  </div>
);

const ChangePasswordForm = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const reset = () => {
    setCurrent('');
    setNext('');
    setConfirm('');
  };

  const validate = (): string | null => {
    if (!current) return 'Please enter your current password.';
    if (next.length < MIN_LENGTH) return `New password must be at least ${MIN_LENGTH} characters.`;
    if (next === current) return 'New password must be different from the current one.';
    if (next !== confirm) return 'Passwords do not match.';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) return toast.error(err);

    try {
      setIsSaving(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) throw new Error('Unable to resolve user email.');

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: current,
      });
      if (signInError) throw new Error('Current password is incorrect.');

      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      if (updateError) throw updateError;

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
      <h4 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-black dark:text-white">
        <BsLock className="text-primary" /> Change Password
      </h4>

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField
          id="currentPassword"
          label="Current Password"
          value={current}
          onChange={setCurrent}
          show={showCurrent}
          onToggle={() => setShowCurrent((s) => !s)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            id="newPassword"
            label="New Password"
            value={next}
            onChange={setNext}
            show={showNext}
            onToggle={() => setShowNext((s) => !s)}
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm Password"
            value={confirm}
            onChange={setConfirm}
            show={showConfirm}
            onToggle={() => setShowConfirm((s) => !s)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 font-semibold text-white transition-all hover:bg-opacity-90 disabled:bg-opacity-50"
          >
            {isSaving ? (
              <Loader fullScreen={false} size="sm" color="border-white" />
            ) : (
              <BsCheckLg />
            )}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordForm;