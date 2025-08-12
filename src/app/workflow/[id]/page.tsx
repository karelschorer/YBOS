'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { SKU } from '@/types/workflow';
import WorkflowDesigner from '@/components/WorkflowDesigner';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function WorkflowPage() {
  const params = useParams();
  const router = useRouter();
  const [sku, setSKU] = useState<SKU | null>(null);

  useEffect(() => {
    const storedSKUs = localStorage.getItem('skus');
    if (storedSKUs) {
      const skus: SKU[] = JSON.parse(storedSKUs);
      const foundSKU = skus.find(s => s.id === params.id);
      if (foundSKU) {
        setSKU(foundSKU);
      } else {
        router.push('/skus');
      }
    }
  }, [params.id, router]);

  if (!sku) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <nav className="bg-white shadow-sm border-b border-gray-200">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <h1 className="text-xl font-semibold text-gray-900">
                  Workflow: {sku.name}
                </h1>
              </div>
            </div>
          </div>
        </nav>
        
        <WorkflowDesigner skuId={sku.id} skuName={sku.name} />
      </div>
    </ProtectedRoute>
  );
}