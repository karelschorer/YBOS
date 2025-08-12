// Workflow Component Coordinate Configuration
// This file allows precise positioning of workflow components to match design specifications

export interface ComponentCoordinates {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface ArrowOffsets {
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
}

export interface StepGroupCoordinates {
  commodity: ComponentCoordinates;
  rawMaterials: ComponentCoordinates;
  process: ComponentCoordinates;
  intermediate: ComponentCoordinates;
  intermedInput?: ComponentCoordinates; // Positioned between previous step's intermediate output and current process
  waste: ComponentCoordinates;
  final: ComponentCoordinates;
}

// Default coordinates matching the exact positions from your design
// These are the correct coordinates as provided from your workflow
export const DEFAULT_COORDINATES: StepGroupCoordinates = {
  commodity: { x: 300, y: 50, width: 180, height: 80 },
  rawMaterials: { x: 80, y: 230, width: 180, height: 80 },
  process: { x: 300, y: 200, width: 180, height: 140 },
  intermediate: { x: 518, y: 282, width: 180, height: 80 },
  intermedInput: { x: 789, y: 282, width: 180, height: 80 }, // Between previous intermediate output and next process
  waste: { x: 142, y: 498, width: 150, height: 80 },
  final: { x: 496, y: 496, width: 180, height: 80 }
};

// Spacing between step groups
export const STEP_GROUP_SPACING = 750;

// Function to get coordinates for a specific step group
export function getCoordinatesForStepGroup(
  stepGroup: number,
  customCoordinates?: Partial<StepGroupCoordinates>
): StepGroupCoordinates {
  const baseCoords = { ...DEFAULT_COORDINATES, ...customCoordinates };
  const offset = (stepGroup - 1) * STEP_GROUP_SPACING;
  
  return {
    commodity: {
      x: baseCoords.commodity.x + offset,
      y: baseCoords.commodity.y,
      width: baseCoords.commodity.width,
      height: baseCoords.commodity.height
    },
    rawMaterials: {
      x: baseCoords.rawMaterials.x + offset,
      // For Step 2 and onwards, position Raw Materials below Intermediate Input
      y: stepGroup >= 2 ? 382 : baseCoords.rawMaterials.y,
      width: baseCoords.rawMaterials.width,
      height: baseCoords.rawMaterials.height
    },
    process: {
      x: baseCoords.process.x + offset,
      y: baseCoords.process.y,
      width: baseCoords.process.width,
      height: baseCoords.process.height
    },
    intermediate: {
      x: baseCoords.intermediate.x + offset,
      y: baseCoords.intermediate.y,
      width: baseCoords.intermediate.width,
      height: baseCoords.intermediate.height
    },
    // Intermediate input is positioned between previous step's intermediate output and current step's process
    intermedInput: baseCoords.intermedInput ? {
      x: baseCoords.intermedInput.x + (offset - STEP_GROUP_SPACING), // Position it in the gap between steps
      y: baseCoords.intermedInput.y,
      width: baseCoords.intermedInput.width,
      height: baseCoords.intermedInput.height
    } : undefined,
    waste: {
      x: baseCoords.waste.x + offset,
      y: baseCoords.waste.y,
      width: baseCoords.waste.width,
      height: baseCoords.waste.height
    },
    final: {
      x: baseCoords.final.x + offset,
      y: baseCoords.final.y,
      width: baseCoords.final.width,
      height: baseCoords.final.height
    }
  };
}

// Function to parse component type from step name
export function getComponentType(stepName: string, stepType: string): keyof StepGroupCoordinates | null {
  if (stepType === 'commodity') {
    if (stepName.includes('Commodities')) return 'commodity';
    if (stepName.includes('Raw Materials')) return 'rawMaterials';
    if (stepName.includes('Intermed.Input')) return 'intermedInput';
  } else if (stepType === 'process') {
    return 'process';
  } else if (stepType === 'intermediate') {
    return 'intermediate';
  } else if (stepType === 'waste') {
    return 'waste';
  } else if (stepType === 'final') {
    return 'final';
  }
  return null;
}

// Custom coordinate overrides - you can load these from localStorage or a JSON file
export function loadCustomCoordinates(): Partial<StepGroupCoordinates> | null {
  if (typeof window === 'undefined') return null;
  
  const stored = localStorage.getItem('workflowCoordinates');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }
  return null;
}

export function saveCustomCoordinates(coordinates: Partial<StepGroupCoordinates>) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('workflowCoordinates', JSON.stringify(coordinates));
}