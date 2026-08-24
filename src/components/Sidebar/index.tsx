import React, { useEffect, useRef, useMemo } from 'react';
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

export type SidebarRoleComponentProps = {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
};

const Sidebar = ({
  sidebarExpanded,
  setSidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: SidebarProps) => {
  const { role } = useAuth();
  const trigger = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  const roleComponents: Record<string, React.FC<SidebarRoleComponentProps>> = useMemo(() => ({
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

  useEffect(() => {
    const keyHandler = ({ keyCode }: KeyboardEvent) => {
      if (!isMobileMenuOpen || keyCode !== 27) return;
      setIsMobileMenuOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  return (
    <aside
      ref={sidebar}
      className={`fixed left-0 top-0 z-[9999] flex h-screen flex-col overflow-y-hidden bg-gradient-to-b from-[#0f1420] to-[#1a2332] shadow-2xl transition-all duration-300 ease-in-out lg:static lg:translate-x-0 ${
        sidebarExpanded ? 'w-72.5' : 'lg:w-22.5'
      } ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
    >
      {/* Mobile close button (only visible on mobile) */}
      <div className="flex items-center justify-end px-4 py-2 lg:hidden">
        <button
          ref={trigger}
          onClick={() => setIsMobileMenuOpen(false)}
          className="text-white/40 transition-all hover:text-white hover:scale-110"
          aria-label="Close Sidebar"
        >
          <BsArrowLeft size={22} />
        </button>
      </div>

      {/* Role-specific content (includes the header with logo) */}
      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
        {ActiveSidebarContent ? (
          <ActiveSidebarContent
            sidebarExpanded={sidebarExpanded}
            setSidebarExpanded={setSidebarExpanded}
            isMobileMenuOpen={isMobileMenuOpen}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />
        ) : (
          <div className="flex flex-col gap-4 px-4 py-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-8 w-8 shrink-0 animate-pulse rounded bg-white/5"></div>
                {sidebarExpanded && <div className="h-4 w-full animate-pulse rounded bg-white/5"></div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;