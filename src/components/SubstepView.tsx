'use client';

import { SubStep, WorkflowStep as WorkflowStepType } from '@/types/workflow';
import { useState } from 'react';

interface SubstepViewProps {
  parentStep: WorkflowStepType;
  substeps: SubStep[];
  onAddSubstep: () => void;
  onDeleteSubstep: (substepId: string) => void;
  onEditSubstep: (substep: SubStep) => void;
  onPositionChange: (substepId: string, newPosition: { x: number; y: number }) => void;
  onBack: () => void;
}

const stepColors = {
  commodity: { bg: 'bg-orange-500', border: 'border-orange-600', text: 'text-white' },
  process: { bg: 'bg-blue-500', border: 'border-blue-600', text: 'text-white' },
  intermediate: { bg: 'bg-green-500', border: 'border-green-600', text: 'text-white' },
  waste: { bg: 'bg-green-600', border: 'border-green-700', text: 'text-white' },
  final: { bg: 'bg-purple-600', border: 'border-purple-700', text: 'text-white' },
};

export default function SubstepView({
  parentStep,
  substeps,
  onAddSubstep,
  onDeleteSubstep,
  onEditSubstep,
  onPositionChange,
  onBack,
}: SubstepViewProps) {
  const [selectedSubstep, setSelectedSubstep] = useState<SubStep | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedSubstep, setDraggedSubstep] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent, substep: SubStep) => {
    if (e.button !== 0) return;
    
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || target.closest('button')) return;
    
    e.stopPropagation();
    e.preventDefault();
    
    setIsDragging(true);
    setDraggedSubstep(substep.id);
    setDragStart({
      x: e.clientX - substep.position.x,
      y: e.clientY - substep.position.y,
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !draggedSubstep) return;
    
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    
    onPositionChange(draggedSubstep, { x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDraggedSubstep(null);
  };

  return (
    <div className="relative min-h-[600px] bg-gray-50 rounded-lg p-4">
      <div className="absolute top-4 left-4 z-10 flex items-center gap-4">
        <button
          onClick={onBack}
          className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition duration-200 flex items-center gap-2"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Steps
        </button>
        <h2 className="text-lg font-semibold text-gray-900">
          Substeps for: {parentStep.name}
        </h2>
        <button
          onClick={onAddSubstep}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200"
        >
          + Add Substep
        </button>
      </div>

      <div 
        className="relative w-full h-full min-h-[500px] mt-16"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        {substeps.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <svg className="h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No substeps yet</h3>
            <p className="text-gray-600 mb-4">Add substeps to break down this step into smaller tasks</p>
            <button
              onClick={onAddSubstep}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition duration-200"
            >
              Add First Substep
            </button>
          </div>
        ) : (
          <>
            {substeps.map((substep, index) => {
              const colors = stepColors[substep.type];
              return (
                <div
                  key={substep.id}
                  className={`absolute rounded-lg p-3 ${colors.bg} ${colors.border} border-2 ${
                    selectedSubstep?.id === substep.id ? 'ring-4 ring-yellow-400' : ''
                  } ${draggedSubstep === substep.id ? 'cursor-grabbing' : 'cursor-grab'} transition-shadow hover:shadow-lg`}
                  style={{
                    left: `${substep.position.x}px`,
                    top: `${substep.position.y}px`,
                    width: '180px',
                    minHeight: '100px',
                    userSelect: isDragging ? 'none' : 'auto',
                  }}
                  onMouseDown={(e) => handleMouseDown(e, substep)}
                  onClick={() => !isDragging && setSelectedSubstep(substep)}
                >
                  <div className="flex justify-between items-start mb-1">
                    <h3 className={`text-sm font-semibold ${colors.text}`}>
                      {substep.name}
                    </h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSubstep(substep.id);
                      }}
                      className={`${colors.text} hover:opacity-70 transition-opacity`}
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  
                  {substep.description && (
                    <div className={`text-xs ${colors.text} opacity-90 mb-1`}>
                      {substep.description}
                    </div>
                  )}
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditSubstep(substep);
                    }}
                    className={`text-xs px-2 py-1 ${colors.text} bg-white bg-opacity-20 rounded hover:bg-opacity-30 transition-colors`}
                  >
                    Modify
                  </button>

                  {index < substeps.length - 1 && (
                    <svg
                      className="absolute pointer-events-none"
                      style={{
                        left: '180px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: '40px',
                        height: '20px',
                      }}
                    >
                      <line x1="0" y1="10" x2="35" y2="10" stroke="#374151" strokeWidth="2" />
                      <polygon points="35,10 30,5 30,15" fill="#374151" />
                    </svg>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}