export interface SKU {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  workflow?: Workflow;
}

export interface Workflow {
  id: string;
  skuId: string;
  steps: WorkflowStep[];
  connections: Connection[];
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: StepType;
  description?: string;
  position: { x: number; y: number };
  inputs?: IOPort[];
  outputs?: IOPort[];
  subSKUId?: string;
  stepNumber?: number;
  subSteps?: SubStep[];
}

export interface SubStep {
  id: string;
  name: string;
  type: StepType;
  description?: string;
  position: { x: number; y: number };
  inputs?: IOPort[];
  outputs?: IOPort[];
  parentStepId: string;
  subStepNumber?: number;
}

export type StepType = 'commodity' | 'process' | 'intermediate' | 'waste' | 'final';

export interface IOPort {
  id: string;
  name: string;
  type: 'input' | 'output';
}

export interface Connection {
  id: string;
  sourceStepId: string;
  sourcePortId: string;
  targetStepId: string;
  targetPortId: string;
}

export type ViewMode = 'high-level' | 'low-level' | 'substep';