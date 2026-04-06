import React, { useEffect, useRef, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { BsArrowLeft } from 'react-icons/bs';

import AdminSideBar from './admin';
import AdvisorSideBar from './advisor';
import ParentSideBar from './parent';

interface SidebarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

type SidebarRoleComponent = React.FC<{
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
}>;

const Sidebar = ({ 
  sidebarExpanded, 
  setSidebarExpanded, 
  isMobileMenuOpen, 
  setIsMobileMenuOpen 
}: SidebarProps) => {
  const { role } = useAuth();
  const trigger = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  const roleComponents: Record<string, SidebarRoleComponent> = useMemo(() => ({
    admin: AdminSideBar,
    advisor: AdvisorSideBar,
    parent: ParentSideBar,
  }), []);

  const ActiveSidebarContent = role ? roleComponents[role.toLowerCase()] : null;

  useEffect(() => {
    const clickHandler = ({ target }: MouseEvent) => {
      if (!sidebar.current || !trigger.current) return;
      if (!isMobileMenuOpen || sidebar.current.contains(target as Node) || trigger.current.contains(target as Node)) return;
      setIsMobileMenuOpen(false);
    };
    document.addEventListener('click', clickHandler);
    return () => document.removeEventListener('click', clickHandler);
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  return (
    <aside
      ref={sidebar}
      className={`absolute left-0 top-0 z-[9999] flex h-screen flex-col overflow-y-hidden bg-[#1C2434] transition-all duration-300 ease-linear lg:static lg:translate-x-0 ${
        sidebarExpanded ? 'w-72.5' : 'lg:w-20' 
      } ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className={`flex items-center justify-between gap-2 px-6 py-5.5 lg:py-6.5 ${!sidebarExpanded && 'lg:justify-center lg:px-4'}`}>
        <NavLink to="/" className="text-xl font-bold text-white tracking-tight">
          {sidebarExpanded ? (
            <>CW<span className="text-[#3C50E0]">Portal</span></>
          ) : (
            <span className="text-[#3C50E0] lg:text-2xl">CW</span>
          )}
        </NavLink>

        <button
          ref={trigger}
          onClick={() => setIsMobileMenuOpen(false)}
          className="block lg:hidden text-white/60 hover:text-white"
        >
          <BsArrowLeft size={20} />
        </button>
      </div>

      <div className="no-scrollbar flex flex-col overflow-y-auto flex-1">
        <nav className={`mt-5 py-4 px-4 lg:mt-9 ${sidebarExpanded ? 'lg:px-6' : 'lg:px-2'}`}>
          {ActiveSidebarContent ? (
            <ActiveSidebarContent
              sidebarExpanded={sidebarExpanded}
              setSidebarExpanded={setSidebarExpanded}
            />
          ) : (
            <div className="px-4 py-2 text-sm text-white/30 italic">
              Loading menu...
            </div>
          )}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;