import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  BsHouseHeart,
  BsHeartPulse,
  BsGraphUpArrow,
  BsCalendarCheck,
  BsChatLeftDots,
} from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import logo from '../../images/logo.png';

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
  const [badges, setBadges] = useState({ children: 0, measurements: 0 });

  useEffect(() => {
    const fetchBadges = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { count: childCount } = await supabase
          .from('children')
          .select('*', { count: 'exact', head: true })
          .eq('parent_id', user.id);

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

        setBadges({ children: childCount || 0, measurements: measurementCount || 0 });
      } catch (error) {
        console.error('Error fetching badges:', error);
      }
    };
    fetchBadges();

    const channel = supabase
      .channel('parent_sidebar_badges')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'children' }, fetchBadges)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, fetchBadges)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const menuItems = [
    { label: 'Dashboard', path: 'dashboard', icon: <BsHouseHeart size={20} /> },
    { label: 'My Children', path: 'children', icon: <BsHeartPulse size={20} />, badge: badges.children },
    { label: 'Growth Progress', path: 'growth', icon: <BsGraphUpArrow size={20} /> },
    { label: 'Measurements', path: 'measurements', icon: <BsCalendarCheck size={20} />, badge: badges.measurements },
    { label: 'AI Assistant', path: 'wellness-ai', icon: <BsChatLeftDots size={20} /> },
  ];

  const handleNavClick = () => {
    if (isMobileMenuOpen) setIsMobileMenuOpen(false);
  };

  return (
    <div className="flex h-full flex-col">
      {/* ===== HEADER – Logo and Name ===== */}
      <div className={`flex items-center gap-3 border-b border-white/5 px-6 py-4 lg:py-5 ${
        !sidebarExpanded && 'lg:justify-center lg:px-4'
      }`}>
        <NavLink
          to="/"
          className="flex items-center gap-3 text-white transition-all duration-200 hover:opacity-80"
          title="Child Welfare Portal"
        >
          <div className="relative flex-shrink-0">
            <img
              src={logo}
              alt="CWP Logo"
              className="h-10 w-10 rounded-xl object-cover shadow-lg shadow-blue-500/20 ring-1 ring-white/10"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            <div className="absolute inset-0 rounded-xl bg-blue-500/10 blur-sm" />
          </div>
          <span className={`font-bold tracking-tight transition-all duration-200 ${
            sidebarExpanded ? 'text-lg' : 'text-sm'
          }`}>
            {sidebarExpanded ? (
              <>CW<span className="text-[#3C50E0]">Portal</span></>
            ) : (
              <span className="text-[#3C50E0]">CW</span>
            )}
          </span>
        </NavLink>
      </div>

      {/* ===== NAVIGATION ===== */}
      <nav className={`flex-1 overflow-y-auto custom-scrollbar py-2 ${sidebarExpanded ? 'px-4 lg:px-6' : 'lg:px-2'}`} aria-label="Parent navigation">
        <ul className="flex flex-col gap-1.5">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl border border-transparent py-3 px-4 font-medium transition-all duration-200
                  ${isActive
                    ? 'border-primary/30 bg-primary/20 text-white shadow-[0_0_20px_rgba(60,80,224,0.15)]'
                    : 'text-bodydark2 hover:border-white/10 hover:bg-white/5 hover:text-white'
                  }
                  ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-primary shadow-lg shadow-primary/50" />
                    )}
                    <span className={`flex-shrink-0 transition-colors duration-200 ${isActive ? 'text-primary' : 'text-bodydark2 group-hover:text-white'}`}>
                      {item.icon}
                    </span>
                    <span className={`whitespace-nowrap text-sm transition-all duration-200 ${!sidebarExpanded && 'lg:opacity-0 lg:w-0 lg:overflow-hidden'}`}>
                      {item.label}
                    </span>
                    {(item.badge ?? 0) > 0 && (
                      <span className={`ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary/20 text-[10px] font-bold text-primary/80 px-1.5 ${!sidebarExpanded ? 'lg:hidden' : ''}`}>
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* ===== FOOTER ===== */}
      {sidebarExpanded && (
        <div className="border-t border-white/5 px-6 py-4">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.15em] text-white/20">
            © {new Date().getFullYear()} CWP
          </p>
        </div>
      )}
    </div>
  );
};

export default ParentSideBar;