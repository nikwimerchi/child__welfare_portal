import { NavLink } from 'react-router-dom';
import {
  BsSpeedometer2,
  BsPeople,
  BsPersonBadge,
  BsJournalCheck,
  BsShieldLock,
  BsActivity
} from 'react-icons/bs';

interface AdminSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
}

const AdminSideBar = ({ sidebarExpanded, setSidebarExpanded }: AdminSideBarProps) => {
  const navLinkStyle = `group relative flex items-center gap-2.5 rounded-sm py-2 px-4 
    font-bold text-white/90 duration-300 ease-in-out hover:bg-white/10 hover:text-white`;

  const menuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: <BsSpeedometer2 size={18} /> },
    { label: 'Advisors', path: '/admin/advisors/list', icon: <BsPersonBadge size={18} /> },
    { label: 'Parents', path: '/admin/parents/list', icon: <BsPeople size={18} /> },
    { label: 'Children', path: '/admin/children/records', icon: <BsJournalCheck size={18} /> },
    { label: 'Measurements', path: '/admin/measurements', icon: <BsActivity size={18} /> },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: <BsShieldLock size={18} /> },
  ];

  return (
    <>
      {menuItems.map((item) => (
        <li key={item.path}>
          <NavLink
            to={item.path}
            className={({ isActive }) =>
              `${navLinkStyle} ${isActive ? 'bg-white/10 text-white' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-0 h-full w-1 bg-primary rounded-r-sm"></span>
                )}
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

export default AdminSideBar;