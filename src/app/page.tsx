'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { SKU } from '@/types/workflow';

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      // Check if there are any SKUs and redirect to the first one
      const storedSKUs = localStorage.getItem('skus');
      if (storedSKUs) {
        const skus: SKU[] = JSON.parse(storedSKUs);
        if (skus.length > 0) {
          router.push(`/workflow/${skus[0].id}`);
        }
      }
    } else {
      router.push('/login');
    }
  }, [user, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-gray-900 mb-4">Welcome to Workflow Designer</h1>
        <p className="text-gray-600 mb-4">Create your first SKU to get started</p>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
      </div>
    </main>
  );
}

