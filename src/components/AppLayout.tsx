'use client';

import { usePathname } from 'next/navigation';
import SKUSidebar from './SKUSidebar';

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  
  // Don't show sidebar on login page
  const showSidebar = pathname !== '/login';
  
  return (
    <div className="flex min-h-screen bg-gray-50">
      {showSidebar && <SKUSidebar />}
      <div className={`flex-1 ${showSidebar ? 'ml-64' : ''} transition-all duration-300`}>
        {children}
      </div>
    </div>
  );
}