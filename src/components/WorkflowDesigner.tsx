'use client';

import { useState, useEffect, useMemo } from 'react';
import { Workflow, WorkflowStep as WorkflowStepType, StepType, ViewMode, SubStep } from '@/types/workflow';
import WorkflowStep from './WorkflowStep';
import SubstepView from './SubstepView';
import { 
  getCoordinatesForStepGroup, 
  getComponentType, 
  loadCustomCoordinates, 
  saveCustomCoordinates,
  STEP_GROUP_SPACING,
  StepGroupCoordinates
} from '@/config/workflowCoordinates';

interface WorkflowDesignerProps {
  skuId: string;
  skuName: string;
}

export default function WorkflowDesigner({ skuId, skuName }: WorkflowDesignerProps) {
  const [workflow, setWorkflow] = useState<Workflow>({
    id: Date.now().toString(),
    skuId,
    steps: [],
    connections: [],
  });
  const [viewMode, setViewMode] = useState<ViewMode>('high-level');
  const [currentParentStep, setCurrentParentStep] = useState<WorkflowStepType | null>(null);
  const [selectedStep, setSelectedStep] = useState<WorkflowStepType | null>(null);
  const [showAddStepModal, setShowAddStepModal] = useState(false);
  const [currentStepGroup, setCurrentStepGroup] = useState(1);
  const [showEditModal, setShowEditModal] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [newStep, setNewStep] = useState({
    name: '',
    type: 'process' as StepType,
    description: '',
  });
  const [customCoordinates, setCustomCoordinates] = useState<Partial<StepGroupCoordinates> | null>(null);
  const [showCoordinateEditor, setShowCoordinateEditor] = useState(false);

  // ----- helpers -----
  const calculateStepPosition = (type: string, name: string, stepGroup: number) => {
    const coords = getCoordinatesForStepGroup(stepGroup, customCoordinates || undefined);
    const componentType = getComponentType(name, type);
    
    if (name.includes('Intermed.Input')) {
      // Intermediate input is positioned between previous step's output and current step's process
      // It should be at the intermedInput coordinates for the current step
      const intermedInputX = coords.intermedInput?.x || (coords.process.x - 200);
      const intermedInputY = coords.intermedInput?.y || coords.process.y + 30;
      return { x: intermedInputX, y: intermedInputY };
    }
    
    if (componentType && coords[componentType]) {
      return { x: coords[componentType].x, y: coords[componentType].y };
    }
    
    // Fallback to process position
    return { x: coords.process.x, y: coords.process.y };
  };

  useEffect(() => {
    // Load custom coordinates if available
    const coords = loadCustomCoordinates();
    if (coords) {
      setCustomCoordinates(coords);
    }
  }, []);

  useEffect(() => {
    // Reset state when SKU changes
    setWorkflow({ id: skuId, skuId: skuId, steps: [], connections: [] });
    setSelectedStep(null);
    setCurrentStepGroup(1);
    
    const savedWorkflow = localStorage.getItem(`workflow-${skuId}`);
    if (!savedWorkflow) return;

    const parsed = JSON.parse(savedWorkflow);

    // Recalculate positions based on current layout and custom coordinates
    const recalculatedSteps = parsed.steps.map((step: WorkflowStepType) => {
      if (!step.stepNumber) return step;
      
      const newPosition = calculateStepPosition(step.type, step.name, step.stepNumber);
      return { ...step, position: newPosition };
    });

    setWorkflow({ ...parsed, steps: recalculatedSteps });

    // Find the maximum step group that has actual process steps (not just intermediate inputs)
    const processSteps = recalculatedSteps.filter((s: WorkflowStepType) => s.type === 'process');
    const maxStepGroup = processSteps.length > 0 
      ? Math.max(...processSteps.map((s: WorkflowStepType) => s.stepNumber || 0))
      : 0;
    setCurrentStepGroup(maxStepGroup + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skuId]);

  const saveWorkflow = (updatedWorkflow: Workflow) => {
    setWorkflow(updatedWorkflow);
    localStorage.setItem(`workflow-${skuId}`, JSON.stringify(updatedWorkflow));
  };

  const addCompleteStepGroup = () => {
    // Prompt for step name and description
    const stepName = prompt(`Enter name for Step ${currentStepGroup}:`, `Step ${currentStepGroup}`);
    if (!stepName) return; // User cancelled
    
    const stepDescription = prompt('Enter description for this step (optional):', '');
    
    const stepGroup = currentStepGroup;
    const timestamp = Date.now();
    
    const newSteps: WorkflowStepType[] = [
      // Top - Commodities
      {
        id: `${timestamp}-commodity`,
        name: `Commodities - Step ${stepGroup}`,
        type: 'commodity',
        description: 'Description',
        position: calculateStepPosition('commodity', 'Commodities', stepGroup),
        stepNumber: stepGroup,
        inputs: [],
        outputs: [],
      },
      // Left - Raw Materials for Step 1, or both Intermediate Input and Raw Materials for Step 2+
      ...(stepGroup === 1 ? [{
        id: `${timestamp}-raw`,
        name: `Raw Materials - Step ${stepGroup}`,
        type: 'commodity' as StepType,
        description: 'Description',
        position: calculateStepPosition('commodity', 'Raw Materials', stepGroup),
        stepNumber: stepGroup,
        inputs: [],
        outputs: [],
      }] : [
        {
          id: `${timestamp}-intermed-input`,
          name: `Intermed.Input - Step ${stepGroup}`,
          type: 'commodity' as StepType,
          description: 'Description',
          position: calculateStepPosition('commodity', `Intermed.Input - Step ${stepGroup}`, stepGroup),
          stepNumber: stepGroup,
          inputs: [],
          outputs: [],
        },
        {
          id: `${timestamp}-raw`,
          name: `Raw Materials - Step ${stepGroup}`,
          type: 'commodity' as StepType,
          description: 'Description',
          position: {
            ...calculateStepPosition('commodity', 'Raw Materials', stepGroup),
            y: calculateStepPosition('commodity', 'Raw Materials', stepGroup).y + 100 // Position below intermediate input
          },
          stepNumber: stepGroup,
          inputs: [],
          outputs: [],
        }
      ]),
      // Center - Process
      {
        id: `${timestamp}-process`,
        name: stepName,
        type: 'process',
        description: stepDescription || `Employee X\nAsset X\nApplication X\nContract X`,
        position: calculateStepPosition('process', 'Step', stepGroup),
        stepNumber: stepGroup,
        inputs: stepGroup === 1 ? [
          { id: `${timestamp}-process-commodity`, name: 'Commodities', type: 'input' },
          { id: `${timestamp}-process-raw`, name: 'Raw Materials', type: 'input' },
        ] : [
          { id: `${timestamp}-process-commodity`, name: 'Commodities', type: 'input' },
          { id: `${timestamp}-process-raw`, name: 'Raw Materials', type: 'input' },
          { id: `${timestamp}-process-intermed`, name: 'Intermediate Input', type: 'input' },
        ],
        outputs: [
          { id: `${timestamp}-process-inter`, name: 'Intermediate', type: 'output' },
          { id: `${timestamp}-process-waste`, name: 'Waste', type: 'output' },
          { id: `${timestamp}-process-final`, name: 'Final', type: 'output' },
        ],
      },
      // Right - Intermediate output
      {
        id: `${timestamp}-intermediate`,
        name: `Intermed.output - Step ${stepGroup}`,
        type: 'intermediate',
        description: 'Description',
        position: calculateStepPosition('intermediate', 'Intermed.output', stepGroup),
        stepNumber: stepGroup,
        inputs: [],
        outputs: [],
      },
      // Bottom left - Waste
      {
        id: `${timestamp}-waste`,
        name: `Waste - Step ${stepGroup}`,
        type: 'waste',
        description: 'Description',
        position: calculateStepPosition('waste', 'Waste', stepGroup),
        stepNumber: stepGroup,
        inputs: [],
        outputs: [],
      },
      // Bottom right - Final output
      {
        id: `${timestamp}-final`,
        name: `Final output - Step ${stepGroup}`,
        type: 'final',
        description: 'Description',
        position: calculateStepPosition('final', 'Final', stepGroup),
        stepNumber: stepGroup,
        inputs: [],
        outputs: [],
      },
    ];

    const updatedWorkflow = {
      ...workflow,
      steps: [...workflow.steps, ...newSteps],
    };
    saveWorkflow(updatedWorkflow);
    setCurrentStepGroup(stepGroup + 1);
  };

  const handleAddStep = () => {
    if (!newStep.type) return;

    const existingStepsOfType = workflow.steps.filter(s => s.type === newStep.type);
    const stepGroup = existingStepsOfType.length + 1;
    const position = calculateStepPosition(newStep.type, newStep.name, stepGroup);

    const step: WorkflowStepType = {
      id: Date.now().toString(),
      name: newStep.name || `${newStep.type.charAt(0).toUpperCase() + newStep.type.slice(1)} ${stepGroup}`,
      type: newStep.type,
      description: newStep.description,
      position,
      stepNumber: stepGroup,
      inputs: [],
      outputs: [],
    };

    if (newStep.type === 'process') {
      step.name = newStep.name || `Step ${stepGroup}`;
      step.inputs = [
        { id: `${step.id}-commodity`, name: 'Commodities', type: 'input' },
        { id: `${step.id}-raw`, name: 'Raw Materials', type: 'input' },
      ];
      step.outputs = [
        { id: `${step.id}-inter`, name: 'Intermediate', type: 'output' },
        { id: `${step.id}-waste`, name: 'Waste', type: 'output' },
        { id: `${step.id}-final`, name: 'Final', type: 'output' },
      ];
    } else if (newStep.type === 'commodity') {
      if (!newStep.name) step.name = `Commodities - Step ${stepGroup}`;
    } else if (newStep.type === 'intermediate') {
      if (!newStep.name) step.name = `Intermed.output - Step ${stepGroup}`;
    } else if (newStep.type === 'waste') {
      if (!newStep.name) step.name = `Waste - Step ${stepGroup}`;
    } else if (newStep.type === 'final') {
      if (!newStep.name) step.name = `Final output - Step ${stepGroup}`;
    }

    const updatedWorkflow = {
      ...workflow,
      steps: [...workflow.steps, step],
    };
    saveWorkflow(updatedWorkflow);
    setNewStep({ name: '', type: 'process', description: '' });
    setShowAddStepModal(false);
  };

  const handleDeleteStep = (stepId: string) => {
    const updatedWorkflow = {
      ...workflow,
      steps: workflow.steps.filter(s => s.id !== stepId),
      connections: workflow.connections.filter(
        c => c.sourceStepId !== stepId && c.targetStepId !== stepId
      ),
    };
    saveWorkflow(updatedWorkflow);
  };

  const handleEditStep = (step: WorkflowStepType) => {
    setSelectedStep(step);
    setNewStep({
      name: step.name,
      type: step.type,
      description: step.description || '',
    });
    setShowEditModal(true);
  };

  const handleUpdateStep = () => {
    if (selectedStep && newStep.name.trim()) {
      const updatedSteps = workflow.steps.map(s =>
        s.id === selectedStep.id
          ? { ...s, name: newStep.name, type: newStep.type, description: newStep.description }
          : s
      );
      const updatedWorkflow = { ...workflow, steps: updatedSteps };
      saveWorkflow(updatedWorkflow);
      setShowEditModal(false);
      setSelectedStep(null);
    }
  };

  const handlePositionChange = (stepId: string, newPosition: { x: number; y: number }) => {
    const updatedSteps = workflow.steps.map(s =>
      s.id === stepId ? { ...s, position: newPosition } : s
    );
    const updatedWorkflow = { ...workflow, steps: updatedSteps };
    saveWorkflow(updatedWorkflow);
  };

  const handleAddSubstep = (parentStepId: string) => {
    const parentStep = workflow.steps.find(s => s.id === parentStepId);
    if (!parentStep) return;
    
    const substepName = prompt(`Enter name for substep:`, `Substep ${(parentStep.subSteps?.length || 0) + 1}`);
    if (!substepName) return;
    
    const substepDescription = prompt('Enter description for this substep (optional):', '');
    
    const newSubstep: SubStep = {
      id: `${Date.now()}-substep`,
      name: substepName,
      type: 'process',
      description: substepDescription || '',
      position: { 
        x: 100 + ((parentStep.subSteps?.length || 0) * 200), 
        y: 200 
      },
      parentStepId,
      subStepNumber: (parentStep.subSteps?.length || 0) + 1,
      inputs: [],
      outputs: [],
    };
    
    const updatedSteps = workflow.steps.map(s =>
      s.id === parentStepId
        ? { ...s, subSteps: [...(s.subSteps || []), newSubstep] }
        : s
    );
    const updatedWorkflow = { ...workflow, steps: updatedSteps };
    saveWorkflow(updatedWorkflow);
  };

  const handleViewSubsteps = (parentStepId: string) => {
    const parentStep = workflow.steps.find(s => s.id === parentStepId);
    if (parentStep) {
      setCurrentParentStep(parentStep);
      setViewMode('substep');
    }
  };

  const handleDeleteSubstep = (substepId: string) => {
    if (!currentParentStep) return;
    
    const updatedSteps = workflow.steps.map(s =>
      s.id === currentParentStep.id
        ? { ...s, subSteps: s.subSteps?.filter(sub => sub.id !== substepId) }
        : s
    );
    const updatedWorkflow = { ...workflow, steps: updatedSteps };
    saveWorkflow(updatedWorkflow);
    
    // Update current parent step
    const updatedParent = updatedSteps.find(s => s.id === currentParentStep.id);
    if (updatedParent) {
      setCurrentParentStep(updatedParent);
    }
  };

  const handleEditSubstep = (substep: SubStep) => {
    const newName = prompt('Edit substep name:', substep.name);
    if (!newName || !currentParentStep) return;
    
    const newDescription = prompt('Edit substep description:', substep.description || '');
    
    const updatedSteps = workflow.steps.map(s =>
      s.id === currentParentStep.id
        ? {
            ...s,
            subSteps: s.subSteps?.map(sub =>
              sub.id === substep.id
                ? { ...sub, name: newName, description: newDescription || '' }
                : sub
            ),
          }
        : s
    );
    const updatedWorkflow = { ...workflow, steps: updatedSteps };
    saveWorkflow(updatedWorkflow);
    
    // Update current parent step
    const updatedParent = updatedSteps.find(s => s.id === currentParentStep.id);
    if (updatedParent) {
      setCurrentParentStep(updatedParent);
    }
  };

  const handleSubstepPositionChange = (substepId: string, newPosition: { x: number; y: number }) => {
    if (!currentParentStep) return;
    
    const updatedSteps = workflow.steps.map(s =>
      s.id === currentParentStep.id
        ? {
            ...s,
            subSteps: s.subSteps?.map(sub =>
              sub.id === substepId ? { ...sub, position: newPosition } : sub
            ),
          }
        : s
    );
    const updatedWorkflow = { ...workflow, steps: updatedSteps };
    saveWorkflow(updatedWorkflow);
    
    // Update current parent step
    const updatedParent = updatedSteps.find(s => s.id === currentParentStep.id);
    if (updatedParent) {
      setCurrentParentStep(updatedParent);
    }
  };

  const exportWorkflow = () => {
    const dataStr = JSON.stringify(workflow, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = `workflow-${skuName}-${Date.now()}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const importWorkflow = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        const updatedWorkflow = {
          ...imported,
          id: workflow.id,
          skuId: workflow.skuId,
        };
        saveWorkflow(updatedWorkflow);
      } catch (error) {
        alert('Invalid workflow file');
      }
    };
    reader.readAsText(file);
  };

  // dynamic inner-canvas width so nothing gets cut off
  const groupsCount = useMemo(() => {
    // Count unique step numbers from process steps only
    const processSteps = workflow.steps.filter(s => s.type === 'process');
    const uniqueStepNumbers = new Set(processSteps.map(s => s.stepNumber).filter(Boolean));
    return Math.max(uniqueStepNumbers.size, 1);
  }, [workflow.steps]);

  const canvasWidth = 250 + (groupsCount - 1) * STEP_GROUP_SPACING + 600;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-30">
        <div className="flex justify-between items-center min-h-[64px]">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{skuName} - Workflow Designer</h1>
            <p className="text-sm text-gray-600 mt-1">Design and manage your workflow steps</p>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('high-level')}
                className={`px-3 py-1 rounded ${viewMode === 'high-level' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'} transition-all`}
              >
                High-Level
              </button>
              <button
                onClick={() => setViewMode('low-level')}
                className={`px-3 py-1 rounded ${viewMode === 'low-level' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'} transition-all`}
              >
                Low-Level
              </button>
              {currentParentStep && (
                <button
                  onClick={() => setViewMode('substep')}
                  className={`px-3 py-1 rounded ${viewMode === 'substep' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'} transition-all`}
                >
                  Substeps
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2 bg-gray-100 rounded-lg px-2 py-1">
              <button onClick={() => setZoomLevel(Math.max(0.5, zoomLevel - 0.1))} className="text-gray-600 hover:text-gray-900">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>
              <span className="text-sm text-gray-700 min-w-[50px] text-center">{Math.round(zoomLevel * 100)}%</span>
              <button onClick={() => setZoomLevel(Math.min(2, zoomLevel + 0.1))} className="text-gray-600 hover:text-gray-900">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
              <button onClick={() => setZoomLevel(1)} className="text-gray-600 hover:text-gray-900 text-sm px-2">Reset</button>
            </div>

            <button
              onClick={viewMode === 'high-level' ? addCompleteStepGroup : undefined}
              className={`${viewMode === 'high-level' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'} text-white px-4 py-2 rounded-lg transition duration-200`}
              disabled={viewMode === 'low-level'}
            >
              + Add Step
            </button>

            <button onClick={exportWorkflow} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition duration-200">
              Export
            </button>

            <label className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition duration-200 cursor-pointer">
              Import
              <input type="file" accept=".json" onChange={importWorkflow} className="hidden" />
            </label>
            
            <button
              onClick={() => setShowCoordinateEditor(true)}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition duration-200"
              title="Edit component coordinates"
            >
              ⚙️ Coordinates
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto" style={{ minHeight: '700px', height: '700px' }}>
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'top left',
              width: '100%',
              minHeight: '600px',
              position: 'relative',
            }}
          >
            {viewMode === 'substep' && currentParentStep ? (
              <SubstepView
                parentStep={currentParentStep}
                substeps={currentParentStep.subSteps || []}
                onAddSubstep={() => handleAddSubstep(currentParentStep.id)}
                onDeleteSubstep={handleDeleteSubstep}
                onEditSubstep={handleEditSubstep}
                onPositionChange={handleSubstepPositionChange}
                onBack={() => {
                  setViewMode('high-level');
                  setCurrentParentStep(null);
                }}
              />
            ) : workflow.steps.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
                <svg className="h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No workflow steps yet</h3>
                <p className="text-gray-600 mb-4">Start by adding your first workflow step</p>
                <button
                  onClick={viewMode === 'high-level' ? addCompleteStepGroup : undefined}
                  className={`${viewMode === 'high-level' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'} text-white px-4 py-2 rounded-lg transition duration-200`}
                  disabled={viewMode === 'low-level'}
                >
                  Add Your First Step
                </button>
              </div>
            ) : (
              <div className={viewMode === 'high-level' ? 'flex items-center justify-center min-h-[600px] gap-8 p-6' : 'relative min-h-[600px]'}>
                {viewMode === 'low-level' && (
                  <>
                    {Array.from(new Set(workflow.steps.map(s => s.stepNumber))).filter(Boolean).map(stepNum => {
                      const coords = getCoordinatesForStepGroup(stepNum as number, customCoordinates || undefined);
                      return (
                        <div
                          key={`label-${stepNum}`}
                          className="absolute font-bold text-base text-gray-900"
                          style={{ left: `${coords.process.x + 50}px`, top: '20px' }}
                        >
                          STEP {stepNum}
                        </div>
                      );
                    })}
                  </>
                )}

                {workflow.steps
                  .filter(step => viewMode === 'low-level' || step.type === 'process')
                  .sort((a, b) => (a.stepNumber || 0) - (b.stepNumber || 0))
                  .map((step, index, filteredSteps) => {
                    // Get custom size for this component type
                    let customSize = undefined;
                    if (viewMode === 'low-level' && customCoordinates) {
                      const componentType = getComponentType(step.name, step.type);
                      if (componentType && customCoordinates[componentType]) {
                        customSize = {
                          width: customCoordinates[componentType].width,
                          height: customCoordinates[componentType].height
                        };
                      }
                    }
                    
                    return (
                      <WorkflowStep
                        key={step.id}
                        step={step}
                        isSelected={selectedStep?.id === step.id}
                        viewMode={viewMode}
                        onSelect={setSelectedStep}
                        onDelete={handleDeleteStep}
                        onEdit={handleEditStep}
                        onPositionChange={handlePositionChange}
                        showArrow={viewMode === 'high-level' && index < filteredSteps.length - 1}
                        customSize={customSize}
                        onAddSubstep={handleAddSubstep}
                        onViewSubsteps={handleViewSubsteps}
                      />
                    );
                  })}

                {viewMode === 'low-level' && (
                  <svg className="absolute pointer-events-none" style={{ left: 0, top: 0, width: `${canvasWidth}px`, height: '600px' }}>
                    <defs>
                      <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                        <polygon points="0 0, 10 3, 0 6" fill="#374151" />
                      </marker>
                    </defs>

                    {workflow.steps.map((step) => {
                      const arrows: React.ReactElement[] = [];

                      // Commodities -> Process (down)
                      if (step.name.includes('Commodities - Step')) {
                        const processStep = workflow.steps.find(s => s.type === 'process' && s.stepNumber === step.stepNumber);
                        if (processStep) {
                          const commodityWidth = customCoordinates?.commodity?.width || 180;
                          const commodityHeight = customCoordinates?.commodity?.height || 80;
                          const processWidth = customCoordinates?.process?.width || 180;
                          arrows.push(
                            <line
                              key={`arrow-commodity-${step.id}`}
                              x1={step.position.x + commodityWidth/2}
                              y1={step.position.y + commodityHeight}
                              x2={processStep.position.x + processWidth/2}
                              y2={processStep.position.y}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }
                      }

                      // Raw Materials -> Process (straight horizontal line)
                      if (step.name.includes('Raw Materials')) {
                        const processStep = workflow.steps.find(s => s.type === 'process' && s.stepNumber === step.stepNumber);
                        if (processStep) {
                          const rawWidth = customCoordinates?.rawMaterials?.width || 180;
                          const rawHeight = customCoordinates?.rawMaterials?.height || 80;
                          const processHeight = customCoordinates?.process?.height || 140;
                          
                          arrows.push(
                            <line
                              key={`arrow-raw-${step.id}`}
                              x1={step.position.x + rawWidth}
                              y1={step.position.y + rawHeight/2}
                              x2={processStep.position.x}
                              y2={step.position.y + rawHeight/2}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }
                      }
                      
                      // Intermediate Input -> Process (straight horizontal line)
                      if (step.name.includes('Intermed.Input')) {
                        const processStep = workflow.steps.find(s => s.type === 'process' && s.stepNumber === step.stepNumber);
                        if (processStep) {
                          const interWidth = customCoordinates?.intermedInput?.width || 180;
                          const interHeight = customCoordinates?.intermedInput?.height || 80;
                          arrows.push(
                            <line
                              key={`arrow-intermed-input-${step.id}`}
                              x1={step.position.x + interWidth}
                              y1={step.position.y + interHeight/2}
                              x2={processStep.position.x}
                              y2={step.position.y + interHeight/2}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }
                      }

                      // Process -> Intermediate / Waste / Final
                      if (step.type === 'process') {
                        const processWidth = customCoordinates?.process?.width || 180;
                        const processHeight = customCoordinates?.process?.height || 140;
                        
                        // to Intermediate (straight horizontal line)
                        const interStep = workflow.steps.find(s => s.name.includes('Intermed.output') && s.stepNumber === step.stepNumber);
                        if (interStep) {
                          arrows.push(
                            <line
                              key={`arrow-inter-${step.id}`}
                              x1={step.position.x + processWidth}
                              y1={step.position.y + processHeight/2}
                              x2={interStep.position.x}
                              y2={step.position.y + processHeight/2}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }

                        // to Waste (down-left)
                        const wasteStep = workflow.steps.find(s => s.type === 'waste' && s.stepNumber === step.stepNumber);
                        if (wasteStep) {
                          const wasteWidth = customCoordinates?.waste?.width || 150;
                          arrows.push(
                            <line
                              key={`arrow-waste-${step.id}`}
                              x1={step.position.x + processWidth/3}
                              y1={step.position.y + processHeight}
                              x2={wasteStep.position.x + wasteWidth/2}
                              y2={wasteStep.position.y}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }

                        // to Final (down-right)
                        const finalStep = workflow.steps.find(s => s.type === 'final' && s.stepNumber === step.stepNumber);
                        if (finalStep) {
                          const finalWidth = customCoordinates?.final?.width || 180;
                          arrows.push(
                            <line
                              key={`arrow-final-${step.id}`}
                              x1={step.position.x + (processWidth * 2/3)}
                              y1={step.position.y + processHeight}
                              x2={finalStep.position.x + finalWidth/2}
                              y2={finalStep.position.y}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }
                      }

                      // Intermed.output -> Intermed.Input (straight horizontal line)
                      if (step.name.includes('Intermed.output')) {
                        const nextInput = workflow.steps.find(
                          s => s.name.includes('Intermed.Input') && s.stepNumber === (step.stepNumber || 0) + 1
                        );
                        if (nextInput) {
                          const interWidth = customCoordinates?.intermediate?.width || 180;
                          const interHeight = customCoordinates?.intermediate?.height || 80;
                          arrows.push(
                            <line
                              key={`arrow-next-${step.id}`}
                              x1={step.position.x + interWidth}
                              y1={step.position.y + interHeight/2}
                              x2={nextInput.position.x}
                              y2={step.position.y + interHeight/2}
                              stroke="#374151"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          );
                        }
                      }

                      return arrows;
                    })}
                  </svg>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showCoordinateEditor && (
        <div className="fixed inset-0 bg-white bg-opacity-95 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg border-2 border-gray-300 shadow-xl p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Edit Component Coordinates
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Adjust the X and Y coordinates for each component type. Changes apply to all step groups.
            </p>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Commodities</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.commodity?.x || 300}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.commodity?.y || 50;
                            const width = customCoordinates?.commodity?.width || 180;
                            const height = customCoordinates?.commodity?.height || 80;
                            const newCoords = { ...customCoordinates, commodity: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.commodity?.y || 50}
                          onChange={(e) => {
                            const x = customCoordinates?.commodity?.x || 300;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.commodity?.width || 180;
                            const height = customCoordinates?.commodity?.height || 80;
                            const newCoords = { ...customCoordinates, commodity: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.commodity?.width || 180}
                          onChange={(e) => {
                            const x = customCoordinates?.commodity?.x || 300;
                            const y = customCoordinates?.commodity?.y || 50;
                            const width = parseInt(e.target.value) || 180;
                            const height = customCoordinates?.commodity?.height || 80;
                            const newCoords = { ...customCoordinates, commodity: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.commodity?.height || 80}
                          onChange={(e) => {
                            const x = customCoordinates?.commodity?.x || 300;
                            const y = customCoordinates?.commodity?.y || 50;
                            const width = customCoordinates?.commodity?.width || 180;
                            const height = parseInt(e.target.value) || 80;
                            const newCoords = { ...customCoordinates, commodity: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Raw Materials</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.rawMaterials?.x || 80}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.rawMaterials?.y || 230;
                            const width = customCoordinates?.rawMaterials?.width || 180;
                            const height = customCoordinates?.rawMaterials?.height || 80;
                            const newCoords = { ...customCoordinates, rawMaterials: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.rawMaterials?.y || 230}
                          onChange={(e) => {
                            const x = customCoordinates?.rawMaterials?.x || 80;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.rawMaterials?.width || 180;
                            const height = customCoordinates?.rawMaterials?.height || 80;
                            const newCoords = { ...customCoordinates, rawMaterials: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.rawMaterials?.width || 180}
                          onChange={(e) => {
                            const x = customCoordinates?.rawMaterials?.x || 80;
                            const y = customCoordinates?.rawMaterials?.y || 230;
                            const width = parseInt(e.target.value) || 180;
                            const height = customCoordinates?.rawMaterials?.height || 80;
                            const newCoords = { ...customCoordinates, rawMaterials: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.rawMaterials?.height || 80}
                          onChange={(e) => {
                            const x = customCoordinates?.rawMaterials?.x || 80;
                            const y = customCoordinates?.rawMaterials?.y || 230;
                            const width = customCoordinates?.rawMaterials?.width || 180;
                            const height = parseInt(e.target.value) || 80;
                            const newCoords = { ...customCoordinates, rawMaterials: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Process</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.process?.x || 300}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.process?.y || 200;
                            const width = customCoordinates?.process?.width || 180;
                            const height = customCoordinates?.process?.height || 140;
                            const newCoords = { ...customCoordinates, process: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.process?.y || 200}
                          onChange={(e) => {
                            const x = customCoordinates?.process?.x || 300;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.process?.width || 180;
                            const height = customCoordinates?.process?.height || 140;
                            const newCoords = { ...customCoordinates, process: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.process?.width || 180}
                          onChange={(e) => {
                            const x = customCoordinates?.process?.x || 300;
                            const y = customCoordinates?.process?.y || 200;
                            const width = parseInt(e.target.value) || 180;
                            const height = customCoordinates?.process?.height || 140;
                            const newCoords = { ...customCoordinates, process: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.process?.height || 140}
                          onChange={(e) => {
                            const x = customCoordinates?.process?.x || 300;
                            const y = customCoordinates?.process?.y || 200;
                            const width = customCoordinates?.process?.width || 180;
                            const height = parseInt(e.target.value) || 140;
                            const newCoords = { ...customCoordinates, process: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Intermediate</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.intermediate?.x || 520}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.intermediate?.y || 230;
                            const width = customCoordinates?.intermediate?.width || 180;
                            const height = customCoordinates?.intermediate?.height || 80;
                            const newCoords = { ...customCoordinates, intermediate: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.intermediate?.y || 230}
                          onChange={(e) => {
                            const x = customCoordinates?.intermediate?.x || 520;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.intermediate?.width || 180;
                            const height = customCoordinates?.intermediate?.height || 80;
                            const newCoords = { ...customCoordinates, intermediate: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.intermediate?.width || 180}
                          onChange={(e) => {
                            const x = customCoordinates?.intermediate?.x || 520;
                            const y = customCoordinates?.intermediate?.y || 230;
                            const width = parseInt(e.target.value) || 180;
                            const height = customCoordinates?.intermediate?.height || 80;
                            const newCoords = { ...customCoordinates, intermediate: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.intermediate?.height || 80}
                          onChange={(e) => {
                            const x = customCoordinates?.intermediate?.x || 520;
                            const y = customCoordinates?.intermediate?.y || 230;
                            const width = customCoordinates?.intermediate?.width || 180;
                            const height = parseInt(e.target.value) || 80;
                            const newCoords = { ...customCoordinates, intermediate: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Waste</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.waste?.x || 150}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.waste?.y || 400;
                            const width = customCoordinates?.waste?.width || 150;
                            const height = customCoordinates?.waste?.height || 80;
                            const newCoords = { ...customCoordinates, waste: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.waste?.y || 400}
                          onChange={(e) => {
                            const x = customCoordinates?.waste?.x || 150;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.waste?.width || 150;
                            const height = customCoordinates?.waste?.height || 80;
                            const newCoords = { ...customCoordinates, waste: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.waste?.width || 150}
                          onChange={(e) => {
                            const x = customCoordinates?.waste?.x || 150;
                            const y = customCoordinates?.waste?.y || 400;
                            const width = parseInt(e.target.value) || 150;
                            const height = customCoordinates?.waste?.height || 80;
                            const newCoords = { ...customCoordinates, waste: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.waste?.height || 80}
                          onChange={(e) => {
                            const x = customCoordinates?.waste?.x || 150;
                            const y = customCoordinates?.waste?.y || 400;
                            const width = customCoordinates?.waste?.width || 150;
                            const height = parseInt(e.target.value) || 80;
                            const newCoords = { ...customCoordinates, waste: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="border p-3 rounded">
                  <h4 className="font-medium text-gray-700 mb-2">Final Output</h4>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Position</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="X"
                          defaultValue={customCoordinates?.final?.x || 480}
                          onChange={(e) => {
                            const x = parseInt(e.target.value) || 0;
                            const y = customCoordinates?.final?.y || 400;
                            const width = customCoordinates?.final?.width || 180;
                            const height = customCoordinates?.final?.height || 80;
                            const newCoords = { ...customCoordinates, final: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          defaultValue={customCoordinates?.final?.y || 400}
                          onChange={(e) => {
                            const x = customCoordinates?.final?.x || 480;
                            const y = parseInt(e.target.value) || 0;
                            const width = customCoordinates?.final?.width || 180;
                            const height = customCoordinates?.final?.height || 80;
                            const newCoords = { ...customCoordinates, final: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Size</label>
                      <div className="flex space-x-1">
                        <input
                          type="number"
                          placeholder="W"
                          defaultValue={customCoordinates?.final?.width || 180}
                          onChange={(e) => {
                            const x = customCoordinates?.final?.x || 480;
                            const y = customCoordinates?.final?.y || 400;
                            const width = parseInt(e.target.value) || 180;
                            const height = customCoordinates?.final?.height || 80;
                            const newCoords = { ...customCoordinates, final: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="H"
                          defaultValue={customCoordinates?.final?.height || 80}
                          onChange={(e) => {
                            const x = customCoordinates?.final?.x || 480;
                            const y = customCoordinates?.final?.y || 400;
                            const width = customCoordinates?.final?.width || 180;
                            const height = parseInt(e.target.value) || 80;
                            const newCoords = { ...customCoordinates, final: { x, y, width, height } };
                            setCustomCoordinates(newCoords);
                            saveCustomCoordinates(newCoords);
                          }}
                          className="w-16 px-1 py-1 border rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-medium text-gray-700 mb-2">Step Group Spacing</h4>
                <p className="text-sm text-gray-600 mb-2">Distance between each step group (default: 750px)</p>
                <input
                  type="number"
                  placeholder="Spacing"
                  defaultValue={STEP_GROUP_SPACING}
                  className="w-32 px-2 py-1 border rounded"
                  disabled
                  title="Spacing adjustment coming soon"
                />
              </div>
            </div>
            
            <div className="flex justify-between mt-6">
              <button
                onClick={() => {
                  if (confirm('Reset to default coordinates?')) {
                    setCustomCoordinates(null);
                    localStorage.removeItem('workflowCoordinates');
                    window.location.reload();
                  }
                }}
                className="px-4 py-2 text-red-600 hover:text-red-800 transition"
              >
                Reset to Defaults
              </button>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition duration-200"
                >
                  Apply & Refresh
                </button>
                <button
                  onClick={() => setShowCoordinateEditor(false)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition duration-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {(showAddStepModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {showEditModal ? 'Edit Step' : 'Add New Step'}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Step Name</label>
                <input
                  type="text"
                  value={newStep.name}
                  onChange={(e) => setNewStep({ ...newStep, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-900 bg-white"
                  placeholder="Enter step name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Step Type</label>
                <select
                  value={newStep.type}
                  onChange={(e) => setNewStep({ ...newStep, type: e.target.value as StepType })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="commodity">Commodity (Orange)</option>
                  <option value="process">Process (Blue)</option>
                  <option value="intermediate">Intermediate (Green)</option>
                  <option value="waste">Waste (Dark Green)</option>
                  <option value="final">Final Output (Purple)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
                <textarea
                  value={newStep.description}
                  onChange={(e) => setNewStep({ ...newStep, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-gray-900 bg-white"
                  rows={3}
                  placeholder="Enter description"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAddStepModal(false);
                  setShowEditModal(false);
                  setNewStep({ name: '', type: 'process', description: '' });
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition"
              >
                Cancel
              </button>
              <button
                onClick={showEditModal ? handleUpdateStep : handleAddStep}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
              >
                {showEditModal ? 'Update' : 'Add'} Step
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
