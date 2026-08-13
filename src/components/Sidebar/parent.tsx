import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import {
  BsHouseHeart,
  BsHeartPulse,
  BsGraphUpArrow,
  BsCalendarCheck,
  BsChatLeftDots,
  BsClipboard2Heart,
  BsBell,
  BsQuestionCircle,
  BsChevronUp
} from 'react-icons/bs';

interface ParentSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const ParentSideBar = ({
  sidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: ParentSideBarProps) => {
  // For the collapsible "MAIN" section exactly like the Admin
  const [isMainOpen, setIsMainOpen] = useState(true);

  const menuGroups = [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', path: '/parent/dashboard', icon: <BsHouseHeart size={20} /> },
        { label: 'My Children', path: '/parent/children', icon: <BsHeartPulse size={20} />, badge: 3 },
        { label: 'Growth Progress', path: '/parent/growth', icon: <BsGraphUpArrow size={20} /> },
        { label: 'Measurements', path: '/parent/measurements', icon: <BsCalendarCheck size={20} />, badge: 2 },
        { label: 'Health Records', path: '/parent/records', icon: <BsClipboard2Heart size={20} /> },
      ]
    },
    {
      label: 'ASSISTANCE',
      items: [
        { label: 'AI Assistant', path: '/parent/wellness-ai', icon: <BsChatLeftDots size={20} /> },
        { label: 'Help & Support', path: '/parent/help', icon: <BsQuestionCircle size={20} /> },
      ]
    }
  ];

  const handleNavClick = () => {
    if (isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#1A222C]">
      {/* --- Logo Area (Matches Admin Spacing) --- */}
      <div className={`flex items-center px-6 py-6 ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`}>
        <div className="flex items-center gap-2 text-white font-bold text-xl">
          <span className="text-blue-500">CW</span>
          <span className={`transition-opacity duration-300 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>Portal</span>
        </div>
      </div>

      {/* --- Navigation --- */}
      <nav className={`flex-1 overflow-y-auto pb-6 custom-scrollbar ${sidebarExpanded ? 'px-4' : 'lg:px-3'}`}>
        {menuGroups.map((group, groupIndex) => (
          <div key={group.label} className="mb-6">
            {/* Section Header - Exactly like Admin */}
            <div className="mb-3 flex items-center justify-between px-2">
              <h3 className={`text-[10px] font-bold uppercase tracking-widest text-[#8A99AF] transition-all duration-300 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                {group.label}
              </h3>

              {/* Exact Chevron toggle logic for "MAIN" group */}
              {groupIndex === 0 && sidebarExpanded && (
                <button
                  onClick={() => setIsMainOpen(!isMainOpen)}
                  className="text-[#8A99AF] hover:text-white transition-colors"
                >
                  <BsChevronUp
                    size={14}
                    className={`transition-transform duration-300 ${isMainOpen ? 'rotate-0' : 'rotate-180'}`}
                  />
                </button>
              )}
            </div>

            {/* Menu Items */}
            <ul className="flex flex-col gap-1.5">
              {group.items.map((item) => {
                // Only hide items if this is the MAIN group and it's collapsed
                const isVisible = groupIndex !== 0 || isMainOpen;

                return isVisible ? (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-4 rounded-xl py-2.5 px-4 font-medium transition-all duration-200
                        ${isActive
                          ? 'bg-[#2C3B52] text-white' // Matches exact active dark blue bg
                          : 'text-[#8A99AF] hover:text-white hover:bg-[#2C3B52]/50' // Matches exact inactive hover states
                        }
                        ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {/* Exact Admin Active Left Accent Line */}
                          {isActive && (
                            <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-blue-600 shadow-lg shadow-blue-600/30" />
                          )}

                          {/* Icon */}
                          <span className={`flex-shrink-0 transition-colors duration-200 ${isActive ? 'text-blue-500' : 'text-[#8A99AF] group-hover:text-white'}`}>
                            {item.icon}
                          </span>

                          {/* Label */}
                          <span className={`whitespace-nowrap text-sm transition-all duration-300 ${!sidebarExpanded ? 'lg:opacity-0 lg:w-0 lg:overflow-hidden' : ''}`}>
                            {item.label}
                          </span>

                          {/* Badge (Matches exact Admin Notification style) */}
                          {item.badge && (
                            <span className={`ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#3C4F6B] text-[10px] font-bold text-white px-1.5 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
};

export default ParentSideBar;