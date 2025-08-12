
'use client';

import "./globals.css";
import { AuthProvider } from '@/contexts/AuthContext';
import AppLayout from '@/components/AppLayout';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={"bg-gray-50 text-gray-900 min-h-screen"}>
        <AuthProvider>
          <AppLayout>
            {children}
          </AppLayout>
        </AuthProvider>
      </body>
    </html>
  );
}
