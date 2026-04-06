import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header/index';
import Sidebar from '../components/Sidebar/index';

const DefaultLayout = () => {

  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    const stored = localStorage.getItem('sidebar-expanded');
    return stored === null ? true : stored === 'true';
  });
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());

    if (sidebarExpanded) {
      document.body.classList.add('sidebar-expanded');
    } else {
      document.body.classList.remove('sidebar-expanded');
    }
  }, [sidebarExpanded]);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isMobileMenuOpen]);

  return (
    <div className="dark:bg-boxdark-2 dark:text-bodydark min-h-screen transition-colors duration-300">
      <div className="flex h-screen overflow-hidden">
        <Sidebar 
          sidebarExpanded={sidebarExpanded} 
          setSidebarExpanded={setSidebarExpanded}
          isMobileMenuOpen={isMobileMenuOpen}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
        />

        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 z-[998] bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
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