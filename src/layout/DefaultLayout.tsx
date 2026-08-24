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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobileMenuOpen]);

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-white dark:bg-boxdark">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
    </div>
  );

  const renderSidebar = () => {
    // Include all required props for all sidebar types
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
        return <AdvisorSidebar {...sharedProps} />;
      case 'parent':
        return <ParentSidebar {...sharedProps} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-body-bg text-black transition-colors duration-300 dark:bg-boxdark-2 dark:text-bodydark">
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar - Fixed position for mobile, relative for desktop */}
        <div className={`fixed inset-y-0 left-0 z-[999] transition-transform duration-300 lg:relative lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}>
          {renderSidebar()}
        </div>

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-[998] bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden bg-gray-50 dark:bg-meta-4/10">
          {/* Header */}
          <div className="sticky top-0 z-50">
            <Header
              sidebarExpanded={sidebarExpanded}
              setSidebarExpanded={setSidebarExpanded}
              setIsMobileMenuOpen={setIsMobileMenuOpen}
            />
          </div>

          <main className="flex-1 transition-all duration-300 ease-in-out">
            <div className="mx-auto w-full max-w-screen-2xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DefaultLayout;