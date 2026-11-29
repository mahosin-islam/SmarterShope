import React, { Suspense } from 'react';
import { AdminSidebar } from '@/components/layouts/admin/AdminSidebar';
import { AdminHeader } from '@/components/layouts/admin/AdminHeader';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#faf9f8] overflow-hidden font-sans">
      {/* Sidebar wrapped in Suspense so usePathname() doesn't block prerendering */}
      <Suspense fallback={<aside className="w-64 bg-white border-r border-[#e8e6e3] flex-shrink-0 animate-pulse" />}>
        <AdminSidebar />
      </Suspense>

      {/* Main content area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Suspense fallback={<div className="h-16 bg-white border-b border-[#e8e6e3] animate-pulse" />}>
          <AdminHeader />
        </Suspense>
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
