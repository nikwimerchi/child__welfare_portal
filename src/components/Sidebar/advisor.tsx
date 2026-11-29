import { NavLink } from 'react-router-dom';
import {
  BsSpeedometer2, BsHeartPulse, BsCalendarCheck, BsPersonGear, BsPeople, BsCalendar2Week
} from 'react-icons/bs';
import logo from '../../images/logo.png';

interface AdvisorSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (arg: boolean) => void;
}

const AdvisorSideBar = ({
  sidebarExpanded,
  isMobileMenuOpen,
  setIsMobileMenuOpen
}: AdvisorSideBarProps) => {
  const menuItems = [
    { label: 'Dashboard', path: '/advisor/dashboard', icon: <BsSpeedometer2 size={20} /> },
    { label: 'Parents', path: '/advisor/parents', icon: <BsPeople size={20} /> },
    { label: 'Children', path: '/advisor/children', icon: <BsHeartPulse size={20} /> },
    { label: 'Measurements', path: '/advisor/measurements', icon: <BsCalendarCheck size={20} /> },
    { label: 'Appointments', path: '/advisor/appointments', icon: <BsCalendar2Week size={20} /> },
    { label: 'Profile', path: '/advisor/profile', icon: <BsPersonGear size={20} /> },
  ];

  const handleNavClick = () => {
    if (isMobileMenuOpen) setIsMobileMenuOpen(false);
  };

  return (
    <div className="flex h-full flex-col bg-[#0B1120]">
      <div className={`flex items-center gap-3 border-b border-slate-800/60 px-6 py-4 lg:py-5 ${!sidebarExpanded && 'lg:justify-center lg:px-4'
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
            <div className="absolute inset-0 rounded-xl bg-blue-500/20 blur-md" />
          </div>
          <span className={`font-bold tracking-tight transition-all duration-200 ${sidebarExpanded ? 'text-lg' : 'text-sm'
            }`}>
            {sidebarExpanded ? (
              <>CW<span className="text-[#6366F1]">Portal</span></>
            ) : (
              <span className="text-[#6366F1]">CW</span>
            )}
          </span>
        </NavLink>
      </div>

      <nav className={`flex-1 overflow-y-auto custom-scrollbar py-4 ${sidebarExpanded ? 'px-4 lg:px-5' : 'lg:px-3'}`} aria-label="Advisor navigation">
        <ul className="flex flex-col gap-2">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-xl py-3 px-4 font-medium transition-all duration-200
                  ${isActive
                    ? 'bg-[#1E293B] text-white shadow-[0_0_20px_rgba(60,80,224,0.15)]'
                    : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-200'
                  }
                  ${!sidebarExpanded ? 'lg:justify-center lg:px-2' : ''}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-[#6366F1] shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                    )}
                    <span className={`flex-shrink-0 transition-colors duration-200 ${isActive ? 'text-[#6366F1]' : 'text-slate-400 group-hover:text-slate-200'}`}>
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
      </nav>

      {sidebarExpanded && (
        <div className="border-t border-slate-800/60 px-6 py-4">
          <p className="text-center text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">
            © {new Date().getFullYear()} CWP
          </p>
        </div>
      )}
    </div>
  );
};

export default AdvisorSideBar;