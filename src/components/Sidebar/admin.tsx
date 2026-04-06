import { NavLink, useNavigate } from 'react-router-dom';
import {
  BsSpeedometer2,
  BsPeople,
  BsPersonBadge,
  BsJournalCheck,
  BsShieldLock,
  BsActivity,
  BsBoxArrowRight 
} from 'react-icons/bs';
import { supabase } from '../../../utils/supabaseClient';
import { toast } from 'react-hot-toast';

interface AdminSideBarProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (arg: boolean) => void;
}

const AdminSideBar = ({ sidebarExpanded }: AdminSideBarProps) => {
  const navigate = useNavigate();
  const activeColor = '#3C50E0';

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Error logging out");
    } else {
      toast.success("Logged out successfully");
      navigate('/auth/signin');
    }
  };

  const menuItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: <BsSpeedometer2 size={20} /> },
    { label: 'Advisors', path: '/admin/advisors/list', icon: <BsPersonBadge size={20} /> },
    { label: 'Parents', path: '/admin/parents/list', icon: <BsPeople size={20} /> },
    { label: 'Children', path: '/admin/children/records', icon: <BsJournalCheck size={20} /> },
    { label: 'Measurements', path: '/admin/measurements', icon: <BsActivity size={20} /> },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: <BsShieldLock size={20} /> },
  ];

  return (
    <div className="flex h-full flex-col justify-between">
      <nav className={`flex-1 ${sidebarExpanded ? 'px-4 lg:px-6' : 'lg:px-2'}`}>
        <h3 className={`mb-4 ml-4 text-[10px] font-bold uppercase tracking-widest text-white/40 transition-opacity duration-200 ${
          !sidebarExpanded && 'lg:hidden'
        }`}>
          Menu
        </h3>

        <ul className="flex flex-col gap-1.5">
          {menuItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-lg py-3 px-4 font-semibold duration-200 ease-in-out hover:bg-white/5 ${
                    isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:text-white'
                  } ${!sidebarExpanded && 'lg:justify-center lg:px-3'}`
                }
              >
                {({ isActive }) => (
                  <>
  
                    {isActive && (
                      <span 
                        className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full" 
                        style={{ backgroundColor: activeColor }}
                      ></span>
                    )}

                    <span className={`flex-shrink-0 transition-colors duration-200 ${
                      isActive ? 'text-[#3C50E0]' : 'group-hover:text-white'
                    }`}>
                      {item.icon}
                    </span>
                  
                    <span className={`whitespace-nowrap text-sm transition-all duration-200 ${
                      !sidebarExpanded && 'lg:opacity-0 lg:hidden'
                    }`}>
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className={`mt-auto border-t border-white/10 p-4 lg:p-6 ${!sidebarExpanded && 'lg:px-2'}`}>
        <button
          onClick={handleLogout}
          className={`group flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-red-400 transition-all duration-200 hover:bg-red-500/10 hover:text-red-500 ${
            !sidebarExpanded && 'lg:justify-center lg:px-3'
          }`}
        >
          <BsBoxArrowRight size={20} className="flex-shrink-0 transition-transform group-hover:scale-110" />
          <span className={`${!sidebarExpanded && 'lg:hidden'} whitespace-nowrap`}>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default AdminSideBar;