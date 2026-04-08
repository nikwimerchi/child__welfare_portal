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

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>
  );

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
        {/* 1. Sidebar remains at z-999 (standard for this template) */}
        {renderSidebar()}

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-[998] bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* 2. Main Content Wrapper: z-index adjusted to keep Header dropdowns on top */}
        <div className="relative z-1 flex flex-1 flex-col overflow-y-auto overflow-x-hidden w-full bg-gray-50 dark:bg-meta-4/10">
          
          {/* 3. Header: Pinned to z-50 to ensure dropdowns clear the <main> content */}
          <div className="sticky top-0 z-50">
            <Header
              sidebarExpanded={sidebarExpanded}
              setSidebarExpanded={setSidebarExpanded}
              setIsMobileMenuOpen={setIsMobileMenuOpen}
            />
          </div>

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