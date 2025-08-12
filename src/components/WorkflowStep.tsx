'use client';

import { WorkflowStep as WorkflowStepType, StepType } from '@/types/workflow';
import { useState, useEffect, useRef } from 'react';

interface WorkflowStepProps {
  step: WorkflowStepType;
  isSelected: boolean;
  viewMode: 'high-level' | 'low-level' | 'substep';
  onSelect: (step: WorkflowStepType) => void;
  onDelete: (stepId: string) => void;
  onEdit: (step: WorkflowStepType) => void;
  onPositionChange?: (stepId: string, newPosition: { x: number; y: number }) => void;
  showArrow?: boolean;
  customSize?: { width?: number; height?: number };
  onAddSubstep?: (stepId: string) => void;
  onViewSubsteps?: (stepId: string) => void;
}

const stepColors: Record<StepType, { bg: string; border: string; text: string }> = {
  commodity: { bg: 'bg-orange-500', border: 'border-orange-600', text: 'text-white' },
  process: { bg: 'bg-blue-500', border: 'border-blue-600', text: 'text-white' },
  intermediate: { bg: 'bg-green-500', border: 'border-green-600', text: 'text-white' },
  waste: { bg: 'bg-green-600', border: 'border-green-700', text: 'text-white' },
  final: { bg: 'bg-purple-600', border: 'border-purple-700', text: 'text-white' },
};

export default function WorkflowStep({
  step,
  isSelected,
  viewMode,
  onSelect,
  onDelete,
  onEdit,
  onPositionChange,
  showArrow = false,
  customSize,
  onAddSubstep,
  onViewSubsteps,
}: WorkflowStepProps) {
  const colors = stepColors[step.type];
  const [isDragging, setIsDragging] = useState(false);
  const [localPosition, setLocalPosition] = useState(step.position);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  // Update local position when step position changes (but not during drag)
  useEffect(() => {
    if (!isDragging) {
      setLocalPosition(prev => {
        // Only update if position actually changed
        if (prev.x !== step.position.x || prev.y !== step.position.y) {
          return step.position;
        }
        return prev;
      });
    }
  }, [step.position.x, step.position.y, isDragging]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (viewMode !== 'low-level' || e.button !== 0) return;
    
    // Prevent drag if clicking on buttons
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || target.closest('button')) return;
    
    e.stopPropagation();
    e.preventDefault();
    
    setIsDragging(true);
    setHasMoved(false);
    setDragStart({
      x: e.clientX - localPosition.x,
      y: e.clientY - localPosition.y
    });
  };

  useEffect(() => {
    if (!isDragging) return;

    const initialPosition = localPosition;
    let currentPosition = localPosition;
    let moved = false;

    const handleMouseMove = (e: MouseEvent) => {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      
      currentPosition = { x: newX, y: newY };
      
      // Check if mouse has moved more than 5 pixels to consider it a drag
      if (!moved && (Math.abs(newX - initialPosition.x) > 5 || Math.abs(newY - initialPosition.y) > 5)) {
        moved = true;
        setHasMoved(true);
      }
      
      setLocalPosition(currentPosition);
    };

    const handleMouseUp = () => {
      if (onPositionChange && moved) {
        onPositionChange(step.id, currentPosition);
      }
      
      setIsDragging(false);
      setHasMoved(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDragging, dragStart.x, dragStart.y]);

  return (
    <div
      ref={elementRef}
      className={`relative rounded-lg ${viewMode === 'low-level' ? 'p-2' : 'p-4'} ${colors.bg} ${colors.border} border-2 ${
        isSelected ? 'ring-4 ring-yellow-400' : ''
      } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'} transition-shadow hover:shadow-lg`}
      style={{
        position: viewMode === 'low-level' ? 'absolute' : 'relative',
        left: viewMode === 'low-level' ? `${localPosition.x}px` : 'auto',
        top: viewMode === 'low-level' ? `${localPosition.y}px` : 'auto',
        width: viewMode === 'low-level' && customSize?.width ? 
               `${customSize.width}px` : 
               viewMode === 'low-level' ? 
               (step.type === 'process' ? '180px' : '180px') : 
               viewMode === 'high-level' && step.type === 'process' ? '380px' : 'auto',
        height: viewMode === 'low-level' && customSize?.height ? 
                `${customSize.height}px` : 
                viewMode === 'high-level' && step.type === 'process' ? '120px' : 
                viewMode === 'low-level' && step.type === 'process' ? '140px' : 
                viewMode === 'low-level' ? '80px' : 'auto',
        userSelect: isDragging ? 'none' : 'auto',
      }}
      onMouseDown={handleMouseDown}
      onClick={() => {
        if (!hasMoved && !isDragging) {
          onSelect(step);
        }
      }}
    >
      {showArrow && (
        <div className="absolute -right-8 top-1/2 transform -translate-y-1/2">
          <svg width="30" height="20">
            <line x1="0" y1="10" x2="25" y2="10" stroke="#374151" strokeWidth="2" />
            <polygon points="25,10 20,5 20,15" fill="#374151" />
          </svg>
        </div>
      )}
      <div className="flex justify-between items-start mb-1">
        <div className="flex-1">
          <h3 className={`${viewMode === 'low-level' ? 'text-xs' : 'text-base'} font-semibold ${colors.text}`}>
            {step.name}
          </h3>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(step.id);
          }}
          className={`${colors.text} hover:opacity-70 transition-opacity`}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      {step.description && (
        <div className={`${viewMode === 'low-level' ? 'text-xs' : 'text-sm'} ${colors.text} opacity-90 mb-1`}>
          {step.description.split('\\n').map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
      
      <div className="flex gap-1">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(step);
          }}
          className={`${viewMode === 'low-level' ? 'text-xs px-1 py-0.5' : 'text-xs px-2 py-1'} ${colors.text} bg-white bg-opacity-20 rounded hover:bg-opacity-30 transition-colors`}
        >
          Modify
        </button>
        
        {viewMode === 'high-level' && step.type === 'process' && onAddSubstep && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAddSubstep(step.id);
            }}
            className={`text-xs px-2 py-1 ${colors.text} bg-white bg-opacity-20 rounded hover:bg-opacity-30 transition-colors`}
          >
            + Substep
          </button>
        )}
        
        {viewMode === 'low-level' && step.type === 'process' && onViewSubsteps && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewSubsteps(step.id);
            }}
            className={`${viewMode === 'low-level' ? 'text-xs px-1 py-0.5' : 'text-xs px-2 py-1'} ${colors.text} bg-white bg-opacity-20 rounded hover:bg-opacity-30 transition-colors`}
            title={`View ${step.subSteps?.length || 0} substep(s)`}
          >
            <svg className="h-3 w-3 inline-block" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>

    </div>
  );
}