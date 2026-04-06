import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header/index';
import { useAuth } from '../hooks/useAuth';
import AdminSidebar from '../components/Sidebar/index';
import AdvisorSidebar from '../components/Sidebar/advisor';
import ParentSidebar from '../components/Sidebar/parent';

const DefaultLayout = () => {
  const { role, loading } = useAuth();

  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    const stored = localStorage.getItem('sidebar-expanded');
    return stored === null ? true : stored === 'true';
  });

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());
    const body = document.body.classList;
    sidebarExpanded ? body.add('sidebar-expanded') : body.remove('sidebar-expanded');
  }, [sidebarExpanded]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
  }, [isMobileMenuOpen]);

  if (loading) return null;

  const renderSidebar = () => {
    const sharedProps = {
      sidebarExpanded,
      setSidebarExpanded,
      isMobileMenuOpen,
      setIsMobileMenuOpen
    };

    switch (role) {
      case 'admin':
        return <AdminSidebar {...sharedProps} />;
      case 'advisor':
        return <AdvisorSidebar {...sharedProps} />
      case 'parent':
        return <ParentSidebar {...sharedProps} />;
      default:
        return null;
    }
  };

  return (
    <div className="dark:bg-boxdark-2 dark:text-bodydark min-h-screen transition-colors duration-300">
      <div className="flex h-screen overflow-hidden">

        {renderSidebar()}

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-[998] bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden w-full bg-gray-50 dark:bg-meta-4/10">
          <Header
            sidebarExpanded={sidebarExpanded}
            setSidebarExpanded={setSidebarExpanded}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />

          <main className="flex-1 transition-all duration-300 ease-in-out">
            <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DefaultLayout;