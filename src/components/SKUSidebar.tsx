'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { SKU } from '@/types/workflow';
import { useAuth } from '@/contexts/AuthContext';

export default function SKUSidebar() {
  const [skus, setSKUs] = useState<SKU[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSKU, setNewSKU] = useState({ name: '', description: '' });
  const [isCollapsed, setIsCollapsed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();
  
  // Extract current SKU ID from pathname
  const currentSKUId = pathname.includes('/workflow/') 
    ? pathname.split('/workflow/')[1] 
    : null;

  useEffect(() => {
    const storedSKUs = localStorage.getItem('skus');
    if (storedSKUs) {
      setSKUs(JSON.parse(storedSKUs));
    }
  }, []);

  const handleAddSKU = () => {
    if (newSKU.name.trim()) {
      const sku: SKU = {
        id: Date.now().toString(),
        name: newSKU.name,
        description: newSKU.description,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedSKUs = [...skus, sku];
      setSKUs(updatedSKUs);
      localStorage.setItem('skus', JSON.stringify(updatedSKUs));
      setNewSKU({ name: '', description: '' });
      setShowAddModal(false);
      // Navigate to the new SKU
      router.push(`/workflow/${sku.id}`);
    }
  };

  const handleDeleteSKU = (id: string) => {
    if (confirm('Are you sure you want to delete this SKU?')) {
      const updatedSKUs = skus.filter(sku => sku.id !== id);
      setSKUs(updatedSKUs);
      localStorage.setItem('skus', JSON.stringify(updatedSKUs));
      
      // If deleting current SKU, navigate to first available SKU or home
      if (currentSKUId === id) {
        if (updatedSKUs.length > 0) {
          router.push(`/workflow/${updatedSKUs[0].id}`);
        } else {
          router.push('/');
        }
      }
    }
  };

  return (
    <>
      <div className={`fixed left-0 top-0 h-full bg-white shadow-lg transition-all duration-300 z-40 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            {!isCollapsed && (
              <h2 className="text-lg font-semibold text-gray-900">SKUs</h2>
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isCollapsed ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                )}
              </svg>
            </button>
          </div>

          {/* Add SKU Button */}
          <div className="p-3 border-b border-gray-200">
            <button
              onClick={() => setShowAddModal(true)}
              className={`w-full bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 ${
                isCollapsed ? 'p-2' : 'px-4 py-2'
              }`}
              title="Add new SKU"
            >
              {isCollapsed ? (
                <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              ) : (
                '+ Add New SKU'
              )}
            </button>
          </div>

          {/* SKU List */}
          <div className="flex-1 overflow-y-auto p-3">
            {skus.length === 0 ? (
              !isCollapsed && (
                <div className="text-center text-gray-500 text-sm mt-4">
                  No SKUs yet
                </div>
              )
            ) : (
              <div className="space-y-2">
                {skus.map((sku) => (
                  <div
                    key={sku.id}
                    className={`group relative rounded-lg transition-all cursor-pointer ${
                      currentSKUId === sku.id
                        ? 'bg-blue-50 border-blue-300 border'
                        : 'hover:bg-gray-50 border border-transparent'
                    }`}
                    onClick={() => router.push(`/workflow/${sku.id}`)}
                  >
                    <div className={`${isCollapsed ? 'p-2' : 'p-3'}`}>
                      {isCollapsed ? (
                        <div className="text-center" title={sku.name}>
                          <div className="font-semibold text-sm">
                            {sku.name.substring(0, 2).toUpperCase()}
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className={`font-medium text-sm truncate ${
                                currentSKUId === sku.id ? 'text-blue-900' : 'text-gray-900'
                              }`}>
                                {sku.name}
                              </h3>
                              {sku.description && (
                                <p className="text-xs text-gray-500 truncate mt-1">
                                  {sku.description}
                                </p>
                              )}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSKU(sku.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-gray-400 hover:text-red-600"
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="border-t border-gray-200 p-3">
            {!isCollapsed && (
              <div className="text-xs text-gray-600 mb-2">
                {user?.name}
              </div>
            )}
            <button
              onClick={logout}
              className={`w-full text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded transition ${
                isCollapsed ? 'p-2' : 'px-3 py-2 text-sm text-left'
              }`}
              title="Logout"
            >
              {isCollapsed ? (
                <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              ) : (
                'Logout'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Add SKU Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New SKU</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  SKU Name
                </label>
                <input
                  type="text"
                  value={newSKU.name}
                  onChange={(e) => setNewSKU({ ...newSKU, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-900 bg-white"
                  placeholder="Enter SKU name"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={newSKU.description}
                  onChange={(e) => setNewSKU({ ...newSKU, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-900 bg-white"
                  rows={3}
                  placeholder="Enter description"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setNewSKU({ name: '', description: '' });
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSKU}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
              >
                Add SKU
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}