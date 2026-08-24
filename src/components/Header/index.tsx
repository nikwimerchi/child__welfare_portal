import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { BsList, BsPersonCircle, BsBoxArrowRight, BsChevronDown, BsPerson } from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import ThemeToggler from './ThemeToggler';
import NotificationDropdown from '../Header/NotificationDropdown';
import { useAuth } from '../../hooks/useAuth';

export interface HeaderProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const Header = ({
  sidebarExpanded,
  setSidebarExpanded,
  setIsMobileMenuOpen,
}: HeaderProps) => {
  const { role, profile } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  const trigger = useRef<any>(null);
  const dropdown = useRef<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const getUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setUser(user);
    };
    getUserData();
  }, []);

  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => {
      if (!dropdown.current) return;
      if (!dropdownOpen || dropdown.current.contains(target as Node) || trigger.current.contains(target as Node)) return;
      setDropdownOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  }, [dropdownOpen]);

  const handleLogout = async () => {
    try {
      setDropdownOpen(false);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setUser(null);
      navigate('/auth/signin', { replace: true });
    } catch (error: any) {
      console.error('Logout error:', error.message);
      navigate('/auth/signin');
    }
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.innerWidth < 1024) {
      setIsMobileMenuOpen(true);
    } else {
      setSidebarExpanded(!sidebarExpanded);
    }
  };

  const profilePath = role ? `/${role}/profile` : '/profile';
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  return (
    <header className="header-glass flex w-full">
      <div className="flex min-w-0 flex-grow items-center justify-between px-3 py-3 sm:px-4 sm:py-4 md:px-6 2xl:px-11">

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={handleToggleClick}
            className="z-99999 block rounded-lg border border-stroke bg-white p-2 shadow-sm transition-colors hover:border-primary hover:text-primary dark:border-strokedark dark:bg-meta-4 lg:hidden"
            aria-label="Open navigation menu"
          >
            <BsList size={24} className="text-black dark:text-white" />
          </button>

          <Link className="block min-w-0 flex-shrink-0 lg:hidden" to="/">
            <span className="text-lg font-bold tracking-tight text-black dark:text-white sm:text-xl">
              CW<span className="text-primary">Portal</span>
            </span>
          </Link>
        </div>

        <div className="hidden min-w-0 sm:block">
          <h2 className="truncate text-title-sm font-semibold uppercase tracking-wider text-black dark:text-white">
            {location.pathname.includes('admin') ? 'Admin Dashboard' : 'Dashboard'}
          </h2>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 2xsm:gap-7">
          <ul className="flex items-center gap-1 sm:gap-2 2xsm:gap-4">
            <ThemeToggler />
            <NotificationDropdown />
          </ul>

          <div className="relative">
            <button
              ref={trigger}
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5 sm:gap-3"
              aria-expanded={dropdownOpen}
              aria-label="Open account menu"
            >
              <span className="hidden text-right lg:block">
                <span className="block text-sm font-medium text-black dark:text-white">
                  {displayName}
                </span>
                <span className="block text-xs capitalize">{user?.user_metadata?.role || 'Administrator'}</span>
              </span>

              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gray-200 dark:bg-meta-4 sm:h-10 sm:w-10">
                {user?.user_metadata?.avatar_url ? (
                  <img src={user.user_metadata.avatar_url} alt="User" />
                ) : (
                  <BsPersonCircle size={26} className="text-bodydark2" />
                )}
              </div>

              <BsChevronDown className={`hidden fill-current sm:block duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <div
              ref={dropdown}
              className={`absolute right-0 mt-3 flex w-[min(16rem,calc(100vw-1.5rem))] flex-col rounded-xl border border-stroke bg-white shadow-lg dark:border-strokedark dark:bg-boxdark ${dropdownOpen ? 'block' : 'hidden'
                }`}
            >
              <ul className="flex flex-col gap-5 border-b border-stroke px-6 py-7.5 dark:border-strokedark">
                <li>
                  <Link
                    to={profilePath}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-3.5 text-sm font-medium duration-300 ease-in-out hover:text-primary lg:text-base"
                  >
                    <BsPerson size={18} />
                    My Profile
                  </Link>
                </li>
              </ul>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3.5 py-4 px-6 text-sm font-medium duration-300 ease-in-out hover:text-red-500 lg:text-base text-body"
              >
                <BsBoxArrowRight size={22} />
                Log Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;