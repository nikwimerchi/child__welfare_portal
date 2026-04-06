/* src/components/Sidebar/advisor.tsx */
import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BsSpeedometer2,
  BsPeople,
  BsCalendarCheck,
  BsChatLeftText,
  BsPersonGear,
  BsBoxArrowRight,
  BsArrowLeft,
  BsPlusCircle
} from 'react-icons/bs';

interface SidebarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const AdvisorSidebar = ({
  sidebarExpanded,
  setSidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: SidebarProps) => {
  const location = useLocation();

  const menuItems = [
    {
      title: 'Dashboard',
      path: '/advisor/dashboard',
      icon: <BsSpeedometer2 size={20} />,
    },
    {
      title: 'Register Child',
      path: '/advisor/register-child',
      icon: <BsPlusCircle size={20} />,
    },
    {
      title: 'My Sector Records',
      path: '/advisor/records',
      icon: <BsPeople size={20} />,
    },
    {
      title: 'Measurements',
      path: '/advisor/measurements',
      icon: <BsCalendarCheck size={20} />,
    },
    {
      title: 'Messages',
      path: '/advisor/messages',
      icon: <BsChatLeftText size={20} />,
    },
    {
      title: 'Profile Settings',
      path: '/advisor/settings',
      icon: <BsPersonGear size={20} />,
    },
  ];

  return (
    <aside
      className={`absolute left-0 top-0 z-9999 flex h-screen w-72.5 flex-col overflow-y-hidden bg-black duration-300 ease-linear dark:bg-boxdark lg:static lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
    >
      {/* SIDEBAR HEADER */}
      <div className="flex items-center justify-between gap-2 px-6 py-5.5 lg:py-6.5">
        <NavLink to="/advisor/dashboard">
          <h1 className="text-2xl font-bold text-white">
            CFW<span className="text-primary">Portal</span>
          </h1>
          <p className="text-xs text-bodydark2">Advisor Interface</p>
        </NavLink>

        {/* Close Button for Mobile */}
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="block lg:hidden text-white hover:text-primary transition-colors"
        >
          <BsArrowLeft size={24} />
        </button>
      </div>

      <div className="no-scrollbar flex flex-col overflow-y-auto duration-300 ease-linear">
        {/* SIDEBAR MENU */}
        <nav className="mt-5 py-4 px-4 lg:mt-9 lg:px-6">
          <div>
            <h3 className="mb-4 ml-4 text-sm font-semibold text-bodydark2 uppercase tracking-widest">
              Menu
            </h3>

            <ul className="mb-6 flex flex-col gap-1.5">
              {menuItems.map((item, index) => (
                <li key={index}>
                  <NavLink
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)} // Auto-close on mobile after click
                    className={`group relative flex items-center gap-2.5 rounded-sm py-2 px-4 font-medium text-bodydark1 duration-300 ease-in-out hover:bg-graydark dark:hover:bg-meta-4 ${location.pathname === item.path && 'bg-graydark dark:bg-meta-4 text-white'
                      }`}
                  >
                    {item.icon}
                    {item.title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {/* LOGOUT SECTION */}
        <div className="mt-auto px-6 py-10">
          <button
            className="flex items-center gap-2.5 font-medium text-bodydark1 duration-300 ease-in-out hover:text-white"
            onClick={() => {/* Add your supabase logout logic here */ }}
          >
            <BsBoxArrowRight size={20} />
            Log Out
          </button>
        </div>
      </div>
    </aside>
  );
};

export default AdvisorSidebar;