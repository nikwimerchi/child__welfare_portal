/* src/components/Sidebar/parent.tsx */
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BsHeartPulse,
  BsGraphUpArrow,
  BsChatLeftDots,
  BsPersonGear,
  BsArrowLeft,
  BsBoxArrowRight
} from 'react-icons/bs';

interface ParentSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const ParentSideBar = ({
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: ParentSideBarProps) => {
  const location = useLocation();

  const navLinkStyle = `group relative flex items-center gap-2.5 rounded-sm py-2 px-4 
    font-bold text-white/90 duration-300 ease-in-out hover:bg-white/10 hover:text-white`;

  const parentItems = [
    { label: 'Health Summary', path: '/parent/dashboard', icon: <BsHeartPulse size={18} /> },
    { label: 'Growth Progress', path: '/parent/growth', icon: <BsGraphUpArrow size={18} /> },
    { label: 'AI Assistant', path: '/parent/wellness-ai', icon: <BsChatLeftDots size={18} /> },
    { label: 'My Profile', path: '/parent/settings', icon: <BsPersonGear size={18} /> },
  ];

  return (
    <aside
      className={`absolute left-0 top-0 z-9999 flex h-screen w-72.5 flex-col overflow-y-hidden bg-black duration-300 ease-linear dark:bg-boxdark lg:static lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
    >
      {/* SIDEBAR HEADER */}
      <div className="flex items-center justify-between gap-2 px-6 py-5.5 lg:py-6.5">
        <NavLink to="/parent/dashboard">
          <h1 className="text-2xl font-bold text-white">
            CFW<span className="text-primary">Portal</span>
          </h1>
          <p className="text-xs text-bodydark2">Parent Interface</p>
        </NavLink>

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="block lg:hidden text-white hover:text-primary transition-colors"
        >
          <BsArrowLeft size={24} />
        </button>
      </div>

      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        <nav className="mt-5 py-4 px-4 lg:mt-9 lg:px-6">
          <div>
            <h3 className="mb-4 ml-4 text-sm font-semibold text-bodydark2 uppercase tracking-widest">
              Parent Menu
            </h3>

            <ul className="mb-6 flex flex-col gap-1.5">
              {parentItems.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `${navLinkStyle} ${isActive ? 'bg-white/10 text-white' : ''}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* 1. Active Selection Bar */}
                        {isActive && (
                          <span className="absolute left-0 top-0 h-full w-1 bg-primary rounded-r-sm"></span>
                        )}

                        {/* 2. Icon (Primary blue when active, white/70 when inactive) */}
                        <span className={`transition-colors duration-200 ${isActive ? 'text-primary' : 'text-white/70 group-hover:text-white'
                          }`}>
                          {item.icon}
                        </span>

                        {item.label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {/* LOGOUT SECTION */}
        <div className="mt-auto px-6 py-10">
          <button className="flex items-center gap-2.5 font-medium text-bodydark1 duration-300 ease-in-out hover:text-white">
            <BsBoxArrowRight size={20} />
            Log Out
          </button>
        </div>
      </div>
    </aside>
  );
};

export default ParentSideBar;