import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import {
  BsHouseHeart,
  BsHeartPulse,
  BsGraphUpArrow,
  BsCalendarCheck,
  BsChatLeftDots,
  BsClipboard2Heart,
  BsPersonGear,
  BsChevronDown,
  BsBell,
  BsQuestionCircle
} from 'react-icons/bs';

interface ParentSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const ParentSideBar = ({
  sidebarExpanded,
  setSidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: ParentSideBarProps) => {
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Main', 'Health']);

  const menuGroups = [
    {
      label: 'Main',
      items: [
        { label: 'Dashboard', path: '/parent/dashboard', icon: <BsHouseHeart size={20} /> },
        { label: 'My Children', path: '/parent/children', icon: <BsHeartPulse size={20} />, badge: 3 },
        { label: 'Growth Progress', path: '/parent/growth', icon: <BsGraphUpArrow size={20} /> },
      ]
    },
    {
      label: 'Health',
      items: [
        { label: 'Measurements', path: '/parent/measurements', icon: <BsCalendarCheck size={20} />, badge: 2 },
        { label: 'Health Records', path: '/parent/records', icon: <BsClipboard2Heart size={20} /> },
        { label: 'AI Assistant', path: '/parent/wellness-ai', icon: <BsChatLeftDots size={20} /> },
      ]
    },
    {
      label: 'Settings',
      items: [
        { label: 'Profile Settings', path: '/parent/settings', icon: <BsPersonGear size={20} /> },
        { label: 'Notifications', path: '/parent/notifications', icon: <BsBell size={20} /> },
        { label: 'Help & Support', path: '/parent/help', icon: <BsQuestionCircle size={20} /> },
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
                          {item.badge && (
                            <span className={`ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-white ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                              {item.badge}
                            </span>
                          )}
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

export default ParentSideBar;