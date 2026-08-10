/* src/components/Modals/UpdateAdvisorModal.tsx */
import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import {
  BsX, BsPerson, BsEnvelope, BsGeoAlt,
  BsPhone, BsCheckCircle, BsExclamationCircle,
  BsSave, BsTrash, BsEye, BsEyeSlash,
  BsKey, BsShieldLock
} from 'react-icons/bs';
import { toast } from 'react-hot-toast';
import { Advisor } from '../../types';

interface UpdateAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  advisor: Advisor | null;
}

interface FormData {
  full_name: string;
  email: string;
  sector: string;
  district: string;
  village: string;
  phone: string;
  province: string;
}

interface FormErrors {
  full_name?: string;
  email?: string;
  sector?: string;
  district?: string;
  phone?: string;
}

const UpdateAdvisorModal: React.FC<UpdateAdvisorModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  advisor
}) => {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    full_name: '',
    email: '',
    sector: '',
    district: '',
    village: '',
    phone: '',
    province: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isPasswordReset, setIsPasswordReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    label: 'Weak',
    color: 'red',
    requirements: {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      special: false,
    }
  });

  // Populate form when advisor data changes
  useEffect(() => {
    if (advisor && isOpen) {
      setFormData({
        full_name: advisor.full_name || '',
        email: advisor.email || '',
        sector: advisor.sector || '',
        district: advisor.district || '',
        village: advisor.village || '',
        phone: advisor.phone || '',
        province: advisor.province || '',
      });
      setIsPasswordReset(false);
      setNewPassword('');
      setConfirmPassword('');
      setErrors({});
      setTouched({});
    }
  }, [advisor, isOpen]);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePassword = (password: string) => {
    const requirements = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[^a-zA-Z0-9]/.test(password),
    };

    const score = Object.values(requirements).filter(Boolean).length;

    const strengthMap = [
      { score: 0, label: 'Very Weak', color: 'red' },
      { score: 1, label: 'Weak', color: 'red' },
      { score: 2, label: 'Fair', color: 'orange' },
      { score: 3, label: 'Good', color: 'yellow' },
      { score: 4, label: 'Strong', color: 'green' },
      { score: 5, label: 'Very Strong', color: 'green' },
    ];

    return {
      score,
      label: strengthMap[score]?.label || 'Weak',
      color: strengthMap[score]?.color || 'red',
      requirements,
    };
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    let isValid = true;

    if (!formData.full_name.trim()) {
      newErrors.full_name = 'Full name is required';
      isValid = false;
    } else if (formData.full_name.trim().length < 2) {
      newErrors.full_name = 'Name must be at least 2 characters';
      isValid = false;
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
      isValid = false;
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!formData.sector.trim()) {
      newErrors.sector = 'Sector is required';
      isValid = false;
    }

    if (!formData.district.trim()) {
      newErrors.district = 'District is required';
      isValid = false;
    }

    // Validate password reset fields
    if (isPasswordReset) {
      if (newPassword.length < 8) {
        newErrors.phone = 'Password must be at least 8 characters';
        isValid = false;
      }
      if (newPassword !== confirmPassword) {
        newErrors.phone = 'Passwords do not match';
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleFieldChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setTouched(prev => ({ ...prev, [field]: true }));

    if (field === 'email' && touched.email) {
      setErrors(prev => ({
        ...prev,
        email: value && !validateEmail(value) ? 'Please enter a valid email address' : '',
      }));
    }
  };

  const handlePasswordChange = (value: string) => {
    setNewPassword(value);
    const strength = validatePassword(value);
    setPasswordStrength(strength);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!advisor) {
      toast.error('No advisor selected');
      return;
    }

    if (!validateForm()) {
      toast.error('Please fix all errors before submitting');
      return;
    }

    setLoading(true);
    const loadingToast = toast.loading('Updating advisor information...');

    try {
      const updateData: any = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        sector: formData.sector.trim(),
        district: formData.district.trim(),
        village: formData.village.trim() || null,
        phone: formData.phone.trim() || null,
        province: formData.province || null,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', advisor.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      if (isPasswordReset && newPassword) {
        try {
          const { error: passwordError } = await supabase.auth.admin.updateUserById(
            advisor.id,
            { password: newPassword }
          );

          if (passwordError) {
            console.error('Password update error:', passwordError);
            // ✅ Fixed: Using toast.error instead of toast.warning
            toast.error('Profile updated but password reset failed. Please try again.', {
              id: loadingToast,
              icon: '⚠️',
            });
          } else {
            toast.success('Password reset successfully!', { id: loadingToast });
          }
        } catch (error) {
          console.error('Password update error:', error);
          toast.error('Profile updated but password reset failed.', { id: loadingToast });
        }
      }

      toast.success(`Advisor "${formData.full_name}" updated successfully!`, { id: loadingToast });

      onSuccess();
      onClose();

    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.message || 'Failed to update advisor', { id: loadingToast });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!advisor) return;

    if (window.confirm(`Are you sure you want to delete advisor "${advisor.full_name}"? This action cannot be undone.`)) {
      setLoading(true);
      const loadingToast = toast.loading('Deleting advisor...');

      try {
        const { error: deleteError } = await supabase
          .from('profiles')
          .delete()
          .eq('id', advisor.id);

        if (deleteError) {
          throw new Error(deleteError.message);
        }

        try {
          const { error: authError } = await supabase.auth.admin.deleteUser(advisor.id);
          if (authError) {
            console.error('Auth delete error:', authError);
            // ✅ Fixed: Using toast.error with icon instead of toast.warning
            toast.error('Profile deleted but auth cleanup failed. Please contact support.', {
              id: loadingToast,
              icon: '⚠️',
            });
          } else {
            toast.success(`Advisor "${advisor.full_name}" deleted successfully!`, { id: loadingToast });
          }
        } catch (error) {
          console.error('Auth delete error:', error);
          toast.error('Profile deleted but auth cleanup failed.', { id: loadingToast });
        }

        onSuccess();
        onClose();

      } catch (error: any) {
        console.error('Delete error:', error);
        toast.error(error.message || 'Failed to delete advisor', { id: loadingToast });
        setLoading(false);
      }
    }
  };

  const handleClose = () => {
    if (!loading) {
      onClose();
    }
  };

  if (!isOpen || !advisor) return null;

  return (
    <div className="fixed inset-0 z-999 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-xl border border-stroke bg-white shadow-lg dark:border-strokedark dark:bg-boxdark max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stroke bg-white p-6 dark:border-strokedark dark:bg-boxdark">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <BsPerson size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-black dark:text-white">Edit Advisor</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Update advisor information
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors dark:hover:bg-gray-800"
            disabled={loading}
          >
            <BsX size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Full Name */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Full Name <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <BsPerson size={18} />
              </span>
              <input
                type="text"
                placeholder="e.g., John Doe"
                required
                className={`w-full rounded-lg border ${errors.full_name && touched.full_name ? 'border-red-500' : 'border-stroke'} 
                  bg-gray-50 py-2.5 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary 
                  dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary`}
                value={formData.full_name}
                onChange={(e) => handleFieldChange('full_name', e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, full_name: true }))}
                disabled={loading}
              />
            </div>
            {errors.full_name && touched.full_name && (
              <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                <BsExclamationCircle size={12} />
                {errors.full_name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Email Address <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <BsEnvelope size={18} />
              </span>
              <input
                type="email"
                placeholder="e.g., advisor@example.com"
                required
                className={`w-full rounded-lg border ${errors.email && touched.email ? 'border-red-500' : 'border-stroke'} 
                  bg-gray-50 py-2.5 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary 
                  dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary`}
                value={formData.email}
                onChange={(e) => handleFieldChange('email', e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
                disabled={loading}
              />
            </div>
            {errors.email && touched.email && (
              <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                <BsExclamationCircle size={12} />
                {errors.email}
              </p>
            )}
          </div>

          {/* Location */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  District <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <BsGeoAlt size={18} />
                  </span>
                  <input
                    type="text"
                    placeholder="e.g., Gasabo"
                    required
                    className={`w-full rounded-lg border ${errors.district && touched.district ? 'border-red-500' : 'border-stroke'} 
                      bg-gray-50 py-2.5 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary 
                      dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary`}
                    value={formData.district}
                    onChange={(e) => handleFieldChange('district', e.target.value)}
                    onBlur={() => setTouched(prev => ({ ...prev, district: true }))}
                    disabled={loading}
                  />
                </div>
                {errors.district && touched.district && (
                  <p className="mt-1 text-xs text-red-500">{errors.district}</p>
                )}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Sector <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g., Kimihurura"
                  required
                  className={`w-full rounded-lg border ${errors.sector && touched.sector ? 'border-red-500' : 'border-stroke'} 
                    bg-gray-50 py-2.5 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary 
                    dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary`}
                  value={formData.sector}
                  onChange={(e) => handleFieldChange('sector', e.target.value)}
                  onBlur={() => setTouched(prev => ({ ...prev, sector: true }))}
                  disabled={loading}
                />
                {errors.sector && touched.sector && (
                  <p className="mt-1 text-xs text-red-500">{errors.sector}</p>
                )}
              </div>
            </div>

            {/* Village */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Village <span className="text-gray-400 text-xs">(Optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g., Remera"
                className="w-full rounded-lg border border-stroke bg-gray-50 py-2.5 px-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                value={formData.village}
                onChange={(e) => handleFieldChange('village', e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          {/* Phone */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Phone Number <span className="text-gray-400 text-xs">(Optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <BsPhone size={18} />
              </span>
              <input
                type="tel"
                placeholder="e.g., +250 788 123 456"
                className="w-full rounded-lg border border-stroke bg-gray-50 py-2.5 pl-10 pr-4 outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                value={formData.phone}
                onChange={(e) => handleFieldChange('phone', e.target.value)}
                disabled={loading}
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-xs text-red-500 flex items-center gap-1">
                <BsExclamationCircle size={12} />
                {errors.phone}
              </p>
            )}
          </div>

          {/* Password Reset Toggle */}
          <div className="border-t border-stroke pt-4 dark:border-strokedark">
            <button
              type="button"
              onClick={() => {
                setIsPasswordReset(!isPasswordReset);
                if (!isPasswordReset) {
                  setNewPassword('');
                  setConfirmPassword('');
                }
              }}
              className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors"
            >
              <BsKey size={16} />
              {isPasswordReset ? 'Cancel Password Reset' : 'Reset Password'}
            </button>
          </div>

          {/* Password Reset Fields */}
          {isPasswordReset && (
            <div className="space-y-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                <BsShieldLock size={16} className="text-primary" />
                Set New Password
              </div>

              {/* New Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Enter new password"
                    required={isPasswordReset}
                    className="w-full rounded-lg border border-stroke bg-white py-2.5 pl-4 pr-12 outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-strokedark dark:bg-form-input dark:text-white"
                    value={newPassword}
                    onChange={(e) => handlePasswordChange(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showNewPassword ? <BsEyeSlash size={18} /> : <BsEye size={18} />}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 bg-${passwordStrength.color}-500`}
                          style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                        />
                      </div>
                      <span className={`text-xs font-medium text-${passwordStrength.color}-500`}>
                        {passwordStrength.label}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Confirm New Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    required={isPasswordReset}
                    className="w-full rounded-lg border border-stroke bg-white py-2.5 pl-4 pr-12 outline-none focus:border-primary focus:ring-1 focus:ring-primary dark:border-strokedark dark:bg-form-input dark:text-white"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showConfirmPassword ? <BsEyeSlash size={18} /> : <BsEye size={18} />}
                  </button>
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-4 border-t border-stroke dark:border-strokedark">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  Saving Changes...
                </>
              ) : (
                <>
                  <BsSave size={20} />
                  Update Advisor
                </>
              )}
            </button>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 rounded-lg border border-stroke bg-white py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-red-500 bg-red-500/10 py-2.5 text-sm font-medium text-red-600 hover:bg-red-500/20 transition-colors disabled:opacity-50"
              >
                <BsTrash size={16} />
                Delete
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateAdvisorModal;