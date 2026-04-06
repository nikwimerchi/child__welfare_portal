import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header/index';
import Sidebar from '../components/Sidebar/index';

const DefaultLayout = () => {
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem('sidebar-expanded');
    setSidebarExpanded(stored === null ? true : stored === 'true');
  }, []);

  useEffect(() => {
    localStorage.setItem('sidebar-expanded', sidebarExpanded.toString());
    if (sidebarExpanded) {
      document.querySelector('body')?.classList.add('sidebar-expanded');
    } else {
      document.querySelector('body')?.classList.remove('sidebar-expanded');
    }
  }, [sidebarExpanded]);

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
          />
        )}

        <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden w-full">

          <Header 
            sidebarExpanded={sidebarExpanded} 
            setSidebarExpanded={setSidebarExpanded}
            setIsMobileMenuOpen={setIsMobileMenuOpen} 
          />

          <main className="flex-1 bg-gray-50 dark:bg-meta-4/10">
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