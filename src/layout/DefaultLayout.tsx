import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../components/Header/index';
import Sidebar from '../components/Sidebar/index';

const DefaultLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    // 'dark:bg-boxdark-2' provides the slightly lighter background for the overall app container
    <div className="dark:bg-boxdark-2 dark:text-bodydark min-h-screen">
      <div className="flex h-screen overflow-hidden">
        {/* Sidebar: Controls the navigation links for Admin/Advisor */}
        <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        {/* Content Area */}
        <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
          {/* Header: This is where you should place your DarkModeSwitcher */}
          <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

          {/* Main Content */}
          <main>
            <div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">
              {/* This renders the child route components defined in App.tsx */}
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default DefaultLayout;