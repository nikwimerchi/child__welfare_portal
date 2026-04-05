import { NavLink } from 'react-router-dom';
import {
  BsHeartPulse,
  BsGraphUpArrow,
  BsChatLeftDots,
  BsPersonGear
} from 'react-icons/bs';

interface ParentSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
}

const ParentSideBar = ({ sidebarExpanded, setSidebarExpanded }: ParentSideBarProps) => {
  const navLinkStyle = `group relative flex items-center gap-2.5 rounded-sm py-2 px-4 
    font-bold text-white/90 duration-300 ease-in-out hover:bg-white/10 hover:text-white`;

  const parentItems = [
    { label: 'Health Summary', path: '/parent/dashboard', icon: <BsHeartPulse size={18} /> },
    { label: 'Growth Progress', path: '/parent/growth', icon: <BsGraphUpArrow size={18} /> },
    { label: 'AI Assistant', path: '/parent/wellness-ai', icon: <BsChatLeftDots size={18} /> },
    { label: 'My Profile', path: '/parent/settings', icon: <BsPersonGear size={18} /> },
  ];

  return (
    <>
      {parentItems.map((item) => (
        <li key={item.path}>
          <NavLink
            to={item.path}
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
    </>
  );
};

export default ParentSideBar;