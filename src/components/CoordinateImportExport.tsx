'use client';

import { useState } from 'react';
import { StepGroupCoordinates } from '@/config/workflowCoordinates';

interface CoordinateImportExportProps {
  currentCoordinates: Partial<StepGroupCoordinates> | null;
  onImport: (coordinates: Partial<StepGroupCoordinates>) => void;
}

export default function CoordinateImportExport({ 
  currentCoordinates, 
  onImport 
}: CoordinateImportExportProps) {
  const [showModal, setShowModal] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState('');

  const exportCoordinates = () => {
    const coordinatesToExport = currentCoordinates || {
      commodity: { x: 280, y: 50, width: 180, height: 80 },
      rawMaterials: { x: 80, y: 250, width: 180, height: 80 },
      process: { x: 250, y: 250, width: 180, height: 140 },
      intermediate: { x: 460, y: 250, width: 180, height: 80 },
      intermedInput: { x: 830, y: 250, width: 180, height: 80 },
      waste: { x: 220, y: 500, width: 150, height: 80 },
      final: { x: 340, y: 450, width: 180, height: 80 }
    };

    const dataStr = JSON.stringify(coordinatesToExport, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `workflow-coordinates-${Date.now()}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      
      // Validate the structure
      const validKeys = ['commodity', 'rawMaterials', 'process', 'intermediate', 'intermedInput', 'waste', 'final'];
      const hasValidStructure = Object.keys(parsed).every(key => 
        validKeys.includes(key) && 
        parsed[key].x !== undefined && 
        parsed[key].y !== undefined
      );

      if (!hasValidStructure) {
        throw new Error('Invalid coordinate structure');
      }

      onImport(parsed);
      setShowModal(false);
      setJsonInput('');
      setError('');
      window.location.reload();
    } catch (err) {
      setError('Invalid JSON format or structure. Please check your input.');
    }
  };

  const sampleJson = `{
  "commodity": { "x": 280, "y": 50, "width": 180, "height": 80 },
  "rawMaterials": { "x": 80, "y": 250, "width": 180, "height": 80 },
  "process": { "x": 250, "y": 250, "width": 180, "height": 140 },
  "intermediate": { "x": 460, "y": 250, "width": 180, "height": 80 },
  "waste": { "x": 220, "y": 500, "width": 150, "height": 80 },
  "final": { "x": 340, "y": 450, "width": 180, "height": 80 }
}`;

  return (
    <>
      <div className="flex space-x-2">
        <button
          onClick={exportCoordinates}
          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
        >
          Export Coordinates
        </button>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
        >
          Import Coordinates
        </button>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Import Coordinate Configuration
            </h3>
            
            <p className="text-sm text-gray-600 mb-4">
              Paste your coordinate JSON below. This will override all current coordinate settings.
            </p>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sample Format:
              </label>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-x-auto">
                {sampleJson}
              </pre>
            </div>

            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="Paste your coordinate JSON here..."
              className="w-full h-64 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm font-mono"
            />

            {error && (
              <div className="mt-2 text-red-600 text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => {
                  setShowModal(false);
                  setJsonInput('');
                  setError('');
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Import & Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}