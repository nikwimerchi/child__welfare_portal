import { NavLink } from 'react-router-dom';
import {
  BsSpeedometer2,
  BsPersonPlus,
  BsCalculator,
  BsLayoutTextSidebarReverse
} from 'react-icons/bs';

interface AdvisorSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
}

const AdvisorSideBar = ({ sidebarExpanded, setSidebarExpanded }: AdvisorSideBarProps) => {
  // Bold White base style with high-end hover interaction
  const navLinkStyle = `group relative flex items-center gap-2.5 rounded-sm py-2 px-4 
    font-bold text-white/90 duration-300 ease-in-out hover:bg-white/10 hover:text-white`;

  const advisorItems = [
    { label: 'Regional Overview', path: '/advisor/dashboard', icon: <BsSpeedometer2 size={18} /> },
    { label: 'Register Child', path: '/advisor/register-child', icon: <BsPersonPlus size={18} /> },
    { label: 'New Measurement', path: '/advisor/measurements', icon: <BsCalculator size={18} /> },
    { label: 'My Sector Records', path: '/advisor/records', icon: <BsLayoutTextSidebarReverse size={18} /> },
  ];

  return (
    <>
      {advisorItems.map((item) => (
        <li key={item.path}>
          <NavLink
            to={item.path}
            className={({ isActive }) =>
              `${navLinkStyle} ${isActive ? 'bg-white/10 text-white' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                {/* 1. The Active Indicator Bar */}
                {isActive && (
                  <span className="absolute left-0 top-0 h-full w-1 bg-primary rounded-r-sm"></span>
                )}

                {/* 2. The Icon (Primary blue when active, white/70 when inactive) */}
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
    </>
  );
};

export default AdvisorSideBar;