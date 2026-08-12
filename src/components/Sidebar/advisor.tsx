import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import {
  BsSpeedometer2,
  BsPeople,
  BsCalendarCheck,
  BsChatLeftText,
  BsPersonGear,
  BsChevronDown,
  BsPlusCircle,
  BsHeartPulse,
  BsClipboard2Heart
} from 'react-icons/bs';

interface AdvisorSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const AdvisorSideBar = ({
  sidebarExpanded,
  setSidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: AdvisorSideBarProps) => {
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Main', 'Management']);

  const menuGroups = [
    {
      label: 'Main',
      items: [
        { label: 'Dashboard', path: '/advisor/dashboard', icon: <BsSpeedometer2 size={20} /> },
        { label: 'Register Child', path: '/advisor/register-child', icon: <BsPlusCircle size={20} /> },
        { label: 'My Sector Records', path: '/advisor/records', icon: <BsPeople size={20} /> },
        { label: 'Children', path: '/advisor/children', icon: <BsHeartPulse size={20} /> },
      ]
    },
    {
      label: 'Management',
      items: [
        { label: 'Measurements', path: '/advisor/measurements', icon: <BsCalendarCheck size={20} /> },
        { label: 'Health Records', path: '/advisor/health-records', icon: <BsClipboard2Heart size={20} /> },
        { label: 'Messages', path: '/advisor/messages', icon: <BsChatLeftText size={20} /> },
      ]
    },
    {
      label: 'Settings',
      items: [
        { label: 'Profile Settings', path: '/advisor/settings', icon: <BsPersonGear size={20} /> },
      ]
    }
  ];

  const toggleGroup = (label: string) => {
    setExpandedGroups(prev =>
      prev.includes(label)
        ? prev.filter(g => g !== label)
        : [...prev, label]
    );
  };

  const handleNavClick = () => {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <nav className={`flex-1 overflow-y-auto custom-scrollbar py-2 ${sidebarExpanded ? 'px-4 lg:px-6' : 'lg:px-2'}`}>
        {menuGroups.map((group) => (
          <div key={group.label} className="mb-4">
            <button
              onClick={() => toggleGroup(group.label)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-bodydark2 transition-all hover:text-white ${!sidebarExpanded ? 'lg:justify-center' : ''}`}
            >
              <span className={`transition-all duration-200 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                {group.label}
              </span>
              <BsChevronDown
                size={12}
                className={`transition-all duration-200 ${expandedGroups.includes(group.label) ? 'rotate-180' : ''} ${!sidebarExpanded ? 'lg:hidden' : ''}`}
              />
            </button>

            {expandedGroups.includes(group.label) && (
              <ul className="mt-1 flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-xl py-2.5 px-4 font-medium transition-all duration-200
                        ${isActive
                          ? 'bg-primary/20 text-white shadow-glow'
                          : 'text-bodydark2 hover:bg-white/5 hover:text-white'
                        }
                        ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-lg shadow-primary/30" />
                          )}
                          <span className={`flex-shrink-0 ${isActive ? 'text-primary' : 'text-bodydark2 group-hover:text-white'}`}>
                            {item.icon}
                          </span>
                          <span className={`whitespace-nowrap text-sm transition-all duration-200 ${!sidebarExpanded && 'lg:opacity-0 lg:w-0 lg:overflow-hidden'}`}>
                            {item.label}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </nav>
    </div>
  );
};

export default AdvisorSideBar;