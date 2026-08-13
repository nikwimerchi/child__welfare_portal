import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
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
import { supabase } from '../../../utils/supabaseClient';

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
  const [isMainOpen, setIsMainOpen] = useState(true);
  const [badges, setBadges] = useState({ children: 0, measurements: 0 });

  // --- Fetch dynamic badge counts ---
  useEffect(() => {
    const fetchBadges = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get Child Count
        const { count: childCount } = await supabase
          .from('children')
          .select('*', { count: 'exact', head: true })
          .eq('parent_id', user.id);

        // Get Total Measurements Count for this parent's children
        const { data: children } = await supabase
          .from('children')
          .select('id')
          .eq('parent_id', user.id);

        let measurementCount = 0;
        if (children && children.length > 0) {
          const childIds = children.map(c => c.id);
          const { count: measureCount } = await supabase
            .from('measurements')
            .select('*', { count: 'exact', head: true })
            .in('child_id', childIds);
          measurementCount = measureCount || 0;
        }

        setBadges({
          children: childCount || 0,
          measurements: measurementCount || 0
        });
      } catch (error) {
        console.error('Error fetching badges:', error);
      }
    };
    fetchBadges();
  }, []);


  const menuGroups = [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', path: 'dashboard', icon: <BsHouseHeart size={20} /> },
        { label: 'My Children', path: 'children', icon: <BsHeartPulse size={20} />, badge: badges.children },
        { label: 'Growth Progress', path: 'growth', icon: <BsGraphUpArrow size={20} /> },
        { label: 'Measurements', path: 'measurements', icon: <BsCalendarCheck size={20} />, badge: badges.measurements },
        { label: 'Health Records', path: 'records', icon: <BsClipboard2Heart size={20} /> },
        { label: 'AI Assistant', path: 'wellness-ai', icon: <BsChatLeftDots size={20} /> },
        { label: 'Help & Support', path: 'help', icon: <BsQuestionCircle size={20} /> },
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
      {/* --- Logo Area --- */}
      <div className={`flex items-center px-6 py-6 ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`}>
        <button
          onClick={() => setSidebarExpanded(!sidebarExpanded)}
          className="flex items-center gap-2 text-white font-bold text-xl transition-opacity hover:opacity-80"
        >
          <span className="text-blue-500">CW</span>
          <span className={`transition-opacity duration-300 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>Portal</span>
        </button>
      </div>

      {/* --- Navigation --- */}
      <nav className={`flex-1 overflow-y-auto pb-6 custom-scrollbar ${sidebarExpanded ? 'px-4' : 'lg:px-3'}`}>
        {menuGroups.map((group, groupIndex) => (
          <div key={group.label} className="mb-6">

            {/* Section Header */}
            <div className="mb-3 flex items-center justify-between px-2">
              <h3 className={`text-[10px] font-bold uppercase tracking-widest text-[#8A99AF] transition-all duration-300 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                {group.label}
              </h3>

              {/* Chevron toggle logic for "MAIN" group */}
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
                const isVisible = groupIndex !== 0 || isMainOpen;

                return isVisible ? (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={handleNavClick}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-4 rounded-xl py-2.5 px-4 font-medium transition-all duration-200
                        ${isActive
                          ? 'bg-[#2C3B52] text-white'
                          : 'text-[#8A99AF] hover:text-white hover:bg-[#2C3B52]/50'
                        }
                        ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {/* Active Left Accent Line */}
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

                          {/* ✅ FIX: Use (item.badge ?? 0) to handle undefined */}
                          {(item.badge ?? 0) > 0 && (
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