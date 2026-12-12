"use client";

import { usePathname } from "next/navigation";

interface ClientLayoutProps {
  children: React.ReactNode;
}

export function ClientLayout({ children }: ClientLayoutProps) {
  const pathname = usePathname();
  const isFullWidth = pathname?.startsWith('/dashboard') || pathname?.startsWith('/portal');
  
  return (
    <div className="relative flex flex-col h-screen">
      <main className={`flex-grow ${!isFullWidth ? 'container mx-auto max-w-7xl pt-16 px-6' : ''}`}>
        {children}
      </main>
    </div>
  );
}