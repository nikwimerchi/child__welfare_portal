import React, { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabaseClient';
import { toast } from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { BsArrowLeft, BsPencil, BsTrash, BsKey, BsEnvelope, BsXLg, BsPersonCircle } from 'react-icons/bs';
import { useAuth } from '../../src/hooks/useAuth';

const ViewParentPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [parent, setParent] = useState<any>(null);
  const [children, setChildren] = useState<any[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);

  const [showResetModal, setShowResetModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);

  const basePath = role === 'advisor' ? '/advisor/parents' : '/admin/parents';

  useEffect(() => {
    if (id) fetchParentAndChildren();
  }, [id]);

  const fetchParentAndChildren = async () => {
    try {
      setLoading(true);

      const { data: parentData, error: parentError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (parentError) throw parentError;
      setParent(parentData);

      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', id);

      if (childrenError) throw childrenError;
      setChildren(childrenData || []);

    } catch (error: any) {
      toast.error('Failed to load parent details: ' + error.message);
      navigate(basePath);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!parent) return;

    const childCount = children.length;
    const confirmMsg = childCount > 0
      ? `Parent "${parent.full_name}" has ${childCount} child record(s). Deleting will also remove all associated child records. Are you sure?`
      : `Are you sure you want to delete parent "${parent.full_name}"?`;

    if (!window.confirm(confirmMsg)) return;

    try {
      setIsDeleting(true);
      const toastId = toast.loading('Deleting parent...');

      if (childCount > 0) {
        const { error: childrenError } = await supabase
          .from('children')
          .delete()
          .eq('parent_id', parent.id);
        if (childrenError) throw childrenError;
      }

      const { error } = await supabase.from('profiles').delete().eq('id', parent.id);
      if (error) throw error;

      toast.success('Parent deleted successfully', { id: toastId });
      navigate(basePath);
    } catch (error: any) {
      toast.error('Delete failed: ' + error.message, { id: toast.loading('Deleting...') });
    } finally {
      setIsDeleting(false);
    }
  };

  const openResetModal = () => {
    setShowResetModal(true);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
  };

  const closeResetModal = () => {
    if (isResetting || isSendingLink) return;
    setShowResetModal(false);
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
  };

  const handleCopyPassword = async () => {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      toast.success('Password copied');
    } catch {
      toast.error('Could not copy password');
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parent) return;
    if (newPassword.length < 8) return toast.error('Password must be at least 8 characters.');
    if (newPassword !== confirmNewPassword) return toast.error('Passwords do not match.');

    setIsResetting(true);
    const toastId = toast.loading('Updating password...');
    try {
      const { data, error } = await supabase.functions.invoke('admin-reset-password', {
        body: { user_id: parent.id, password: newPassword },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`Password updated for ${parent.full_name}`, { id: toastId });
      closeResetModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update password.', { id: toastId });
    } finally {
      setIsResetting(false);
    }
  };

  const handleSendResetLink = async () => {
    if (!parent || !parent.email) return toast.error('This parent has no email address.');
    setIsSendingLink(true);
    const toastId = toast.loading('Sending reset link...');
    try {
      // FIXED: Cast supabase.auth to any to bypass missing type definition
      const { error } = await (supabase.auth as any).resetPasswordForEmail(parent.email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      toast.success(`Reset link sent to ${parent.email}`, { id: toastId });
      closeResetModal();
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset link.', { id: toastId });
    } finally {
      setIsSendingLink(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!parent) {
    return <div className="p-10 text-center">Parent not found.</div>;
  }

  const modalInputClass = "w-full rounded-lg border border-stroke bg-gray-50 px-4 py-2.5 text-sm outline-none focus:border-primary dark:border-strokedark dark:bg-boxdark-2 dark:text-white";

  return (
    <div className="mx-auto max-w-4xl p-4 md:p-6 2xl:p-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(basePath)}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800"
          >
            <BsArrowLeft size={20} />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-black dark:text-white">Parent Details</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">{parent.full_name}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => navigate(`${basePath}/edit/${parent.id}`)}
            className="inline-flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsPencil size={16} /> Edit
          </button>
          <button
            onClick={openResetModal}
            className="inline-flex items-center gap-2 rounded-lg border border-stroke bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-strokedark dark:bg-boxdark dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <BsKey size={16} /> Reset Password
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-800/30 dark:bg-boxdark dark:text-red-400 dark:hover:bg-red-900/20"
          >
            <BsTrash size={16} /> Delete
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Personal Information</h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Full Name</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.full_name || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Email</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.email || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">National ID</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white font-mono">{parent.national_id || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Phone</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.phone_number || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</dt>
              <dd className="mt-1">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${parent.status === 'active' ? 'bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400' :
                  parent.status === 'inactive' ? 'bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400' :
                    'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/20 dark:text-yellow-400'
                  }`}>
                  {parent.status ? parent.status.charAt(0).toUpperCase() + parent.status.slice(1) : 'N/A'}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">Location </h3>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Province</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.province || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">District</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.district || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Sector</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.sector || 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Cell</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.cell || 'N/A'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Village</dt>
              <dd className="mt-1 text-lg font-medium text-black dark:text-white">{parent.village || 'N/A'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-sm dark:border-strokedark dark:bg-boxdark">
          <h3 className="mb-4 text-lg font-semibold text-black dark:text-white">
            Children ({children.length})
          </h3>

          {children.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">No children are registered to this parent.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-strokedark">
              {children.map((child) => {
                const childName = child.full_name || child.name || (child.first_name ? `${child.first_name} ${child.last_name || ''}`.trim() : null) || 'N/A';
                const childNid = child.national_id || child.nid || child.id_number || child.reg_number || 'N/A';
                const childGender = child.gender || child.sex || 'N/A';
                const childDob = child.dob || child.date_of_birth || child.birth_date;

                return (
                  <div key={child.id} className="py-4 flex flex-col sm:flex-row gap-4 items-start first:pt-0 last:pb-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
                      <BsPersonCircle size={24} />
                    </div>

                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 w-full">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Full Name</p>
                        <p className="font-medium text-black dark:text-white">{childName}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">National ID / Reg Number</p>
                        <p className="font-medium text-black dark:text-white font-mono">{childNid}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Date of Birth</p>
                        <p className="font-medium text-black dark:text-white">{childDob ? new Date(childDob).toLocaleDateString() : 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Gender</p>
                        <p className="font-medium text-black dark:text-white capitalize">{childGender}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showResetModal && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50 p-4"
          onClick={closeResetModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stroke bg-white p-5 shadow-xl dark:border-strokedark dark:bg-boxdark sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-black dark:text-white">
                  Reset password
                </h3>
                <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                  {parent.full_name}{parent.email ? ` · ${parent.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-boxdark-2"
              >
                <BsXLg size={16} />
              </button>
            </div>

            <form onSubmit={handleSetPassword} className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">New password</label>
                </div>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    minLength={8}
                    autoComplete="new-password"
                    className={`${modalInputClass} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-primary"
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm new password</label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className={modalInputClass}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  disabled={isResetting || isSendingLink}
                  className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {isResetting ? 'Updating...' : 'Set password'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyPassword}
                  disabled={!newPassword}
                  className="rounded-lg border border-stroke px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Copy
                </button>
              </div>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
              <span className="h-px flex-1 bg-gray-200 dark:bg-strokedark" />
              or
              <span className="h-px flex-1 bg-gray-200 dark:bg-strokedark" />
            </div>

            <button
              type="button"
              onClick={handleSendResetLink}
              disabled={isSendingLink || isResetting || !parent.email}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-stroke py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-strokedark dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <BsEnvelope size={14} />
              {isSendingLink ? 'Sending...' : 'Email a reset link instead'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewParentPage;