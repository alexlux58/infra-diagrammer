import ELK, { ElkNode, ElkExtendedEdge, LayoutOptions } from 'elkjs/lib/elk.bundled.js';
import type { BaseNode, BaseEdge, NodeGroup, NodeId, Position, LayoutConfig } from '@/types/graph';

// ============================================================================
// TYPES
// ============================================================================

export interface LayoutResult {
  nodePositions: Map<NodeId, Position>;
  edgePaths: Map<string, { points: Position[] }>;
}

export interface LayoutInput {
  nodes: BaseNode[];
  edges: BaseEdge[];
  groups: NodeGroup[];
  config: LayoutConfig;
}

// ============================================================================
// ELK LAYOUT ENGINE
// ============================================================================

const elk = new ELK();

// Direction mapping for ELK
const directionMap: Record<LayoutConfig['direction'], string> = {
  TB: 'DOWN',
  BT: 'UP',
  LR: 'RIGHT',
  RL: 'LEFT',
};

// Algorithm mapping
const algorithmMap: Record<LayoutConfig['algorithm'], string> = {
  'elk-layered': 'layered',
  'elk-force': 'force',
  'elk-box': 'box',
  'dagre': 'layered', // Fall back to layered for dagre
  'manual': 'fixed',
};

/**
 * Convert our graph format to ELK format
 */
function toElkGraph(input: LayoutInput): ElkNode {
  const { nodes, edges, groups, config } = input;
  
  // Build a map of parent relationships
  const nodeParentMap = new Map<NodeId, string>();
  const groupChildMap = new Map<string, NodeId[]>();
  
  groups.forEach((group) => {
    const childNodeIds: NodeId[] = [];
    group.childIds.forEach((childId) => {
      if (!childId.startsWith('group-')) {
        nodeParentMap.set(childId as NodeId, group.id);
        childNodeIds.push(childId as NodeId);
      }
    });
    groupChildMap.set(group.id, childNodeIds);
  });
  
  // Create ELK nodes for groups (compound nodes)
  const elkGroups: ElkNode[] = groups.map((group) => ({
    id: group.id,
    width: group.dimensions.width,
    height: group.dimensions.height,
    labels: [{ text: group.label }],
    layoutOptions: {
      'elk.padding': '[top=40,left=20,bottom=20,right=20]',
    },
    children: (groupChildMap.get(group.id) || []).map((nodeId) => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return null;
      return {
        id: node.id,
        width: node.dimensions.width,
        height: node.dimensions.height,
        labels: [{ text: node.label }],
      };
    }).filter(Boolean) as ElkNode[],
  }));
  
  // Create ELK nodes for standalone nodes (not in groups)
  const standaloneNodes: ElkNode[] = nodes
    .filter((node) => !nodeParentMap.has(node.id) && !node.locked)
    .map((node) => ({
      id: node.id,
      width: node.dimensions.width,
      height: node.dimensions.height,
      labels: [{ text: node.label }],
    }));
  
  // Handle locked nodes - they keep their positions
  const lockedNodes: ElkNode[] = nodes
    .filter((node) => node.locked)
    .map((node) => ({
      id: node.id,
      x: node.position.x,
      y: node.position.y,
      width: node.dimensions.width,
      height: node.dimensions.height,
      labels: [{ text: node.label }],
      layoutOptions: {
        'elk.position': `(${node.position.x},${node.position.y})`,
      },
    }));
  
  // Create ELK edges
  const elkEdges: ElkExtendedEdge[] = edges.map((edge) => ({
    id: edge.id,
    sources: [edge.source],
    targets: [edge.target],
  }));
  
  // Build layout options
  const layoutOptions: LayoutOptions = {
    'elk.algorithm': algorithmMap[config.algorithm],
    'elk.direction': directionMap[config.direction],
    'elk.spacing.nodeNode': String(config.spacing.horizontal),
    'elk.layered.spacing.nodeNodeBetweenLayers': String(config.spacing.layer),
    'elk.spacing.edgeNode': '30',
    'elk.spacing.edgeEdge': '20',
    'elk.layered.mergeEdges': 'true',
    'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
    'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
    'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  };
  
  // Root graph
  return {
    id: 'root',
    layoutOptions,
    children: [...elkGroups, ...standaloneNodes, ...lockedNodes],
    edges: elkEdges,
  };
}

/**
 * Extract positions from ELK result
 */
function extractPositions(elkResult: ElkNode): LayoutResult {
  const nodePositions = new Map<NodeId, Position>();
  const edgePaths = new Map<string, { points: Position[] }>();
  
  function processNode(node: ElkNode, offsetX = 0, offsetY = 0) {
    if (node.x !== undefined && node.y !== undefined) {
      const id = node.id as NodeId;
      if (!node.id.startsWith('group-') && id !== 'root') {
        nodePositions.set(id, {
          x: node.x + offsetX,
          y: node.y + offsetY,
        });
      }
    }
    
    // Process children recursively
    if (node.children) {
      const childOffsetX = (node.x || 0) + offsetX;
      const childOffsetY = (node.y || 0) + offsetY;
      
      node.children.forEach((child) => {
        processNode(child, childOffsetX, childOffsetY);
      });
    }
  }
  
  processNode(elkResult);
  
  // Extract edge paths
  if (elkResult.edges) {
    elkResult.edges.forEach((edge) => {
      if (edge.sections && edge.sections.length > 0) {
        const section = edge.sections[0];
        const points: Position[] = [];
        
        if (section.startPoint) {
          points.push({ x: section.startPoint.x, y: section.startPoint.y });
        }
        
        if (section.bendPoints) {
          section.bendPoints.forEach((bp) => {
            points.push({ x: bp.x, y: bp.y });
          });
        }
        
        if (section.endPoint) {
          points.push({ x: section.endPoint.x, y: section.endPoint.y });
        }
        
        edgePaths.set(edge.id, { points });
      }
    });
  }
  
  return { nodePositions, edgePaths };
}

/**
 * Calculate layout for the graph
 */
export async function calculateLayout(input: LayoutInput): Promise<LayoutResult> {
  const elkGraph = toElkGraph(input);
  
  try {
    const result = await elk.layout(elkGraph);
    return extractPositions(result);
  } catch (error) {
    console.error('ELK layout error:', error);
    // Return empty result on error
    return {
      nodePositions: new Map(),
      edgePaths: new Map(),
    };
  }
}

/**
 * Apply layout to nodes (convenience function)
 */
export async function applyLayout(
  nodes: BaseNode[],
  edges: BaseEdge[],
  groups: NodeGroup[],
  config: LayoutConfig,
  onUpdate: (positions: Map<NodeId, Position>) => void
): Promise<void> {
  const result = await calculateLayout({ nodes, edges, groups, config });
  
  if (result.nodePositions.size > 0) {
    onUpdate(result.nodePositions);
  }
}

// ============================================================================
// PRESET LAYOUTS
// ============================================================================

export const LAYOUT_PRESETS: Record<string, Partial<LayoutConfig>> = {
  'hierarchical-vertical': {
    algorithm: 'elk-layered',
    direction: 'TB',
    spacing: { horizontal: 60, vertical: 60, layer: 100 },
  },
  'hierarchical-horizontal': {
    algorithm: 'elk-layered',
    direction: 'LR',
    spacing: { horizontal: 60, vertical: 60, layer: 100 },
  },
  'force-directed': {
    algorithm: 'elk-force',
    direction: 'TB',
    spacing: { horizontal: 80, vertical: 80, layer: 120 },
  },
  'compact': {
    algorithm: 'elk-box',
    direction: 'TB',
    spacing: { horizontal: 40, vertical: 40, layer: 60 },
  },
};

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Auto-arrange nodes in a grid pattern (simple fallback)
 */
export function gridLayout(nodes: BaseNode[], columns = 4): Map<NodeId, Position> {
  const positions = new Map<NodeId, Position>();
  const spacing = { x: 150, y: 150 };
  const startOffset = { x: 100, y: 100 };
  
  nodes.forEach((node, index) => {
    if (node.locked) {
      positions.set(node.id, node.position);
    } else {
      const col = index % columns;
      const row = Math.floor(index / columns);
      positions.set(node.id, {
        x: startOffset.x + col * spacing.x,
        y: startOffset.y + row * spacing.y,
      });
    }
  });
  
  return positions;
}

/**
 * Align selected nodes
 */
export function alignNodes(
  nodes: BaseNode[],
  alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
): Map<NodeId, Position> {
  const positions = new Map<NodeId, Position>();
  
  if (nodes.length < 2) {
    nodes.forEach((node) => positions.set(node.id, node.position));
    return positions;
  }
  
  // Calculate reference point
  let refX = 0;
  let refY = 0;
  
  switch (alignment) {
    case 'left':
      refX = Math.min(...nodes.map((n) => n.position.x));
      nodes.forEach((node) => {
        positions.set(node.id, { x: refX, y: node.position.y });
      });
      break;
      
    case 'center':
      refX = nodes.reduce((sum, n) => sum + n.position.x + n.dimensions.width / 2, 0) / nodes.length;
      nodes.forEach((node) => {
        positions.set(node.id, { x: refX - node.dimensions.width / 2, y: node.position.y });
      });
      break;
      
    case 'right':
      refX = Math.max(...nodes.map((n) => n.position.x + n.dimensions.width));
      nodes.forEach((node) => {
        positions.set(node.id, { x: refX - node.dimensions.width, y: node.position.y });
      });
      break;
      
    case 'top':
      refY = Math.min(...nodes.map((n) => n.position.y));
      nodes.forEach((node) => {
        positions.set(node.id, { x: node.position.x, y: refY });
      });
      break;
      
    case 'middle':
      refY = nodes.reduce((sum, n) => sum + n.position.y + n.dimensions.height / 2, 0) / nodes.length;
      nodes.forEach((node) => {
        positions.set(node.id, { x: node.position.x, y: refY - node.dimensions.height / 2 });
      });
      break;
      
    case 'bottom':
      refY = Math.max(...nodes.map((n) => n.position.y + n.dimensions.height));
      nodes.forEach((node) => {
        positions.set(node.id, { x: node.position.x, y: refY - node.dimensions.height });
      });
      break;
  }
  
  return positions;
}

/**
 * Distribute nodes evenly
 */
export function distributeNodes(
  nodes: BaseNode[],
  direction: 'horizontal' | 'vertical'
): Map<NodeId, Position> {
  const positions = new Map<NodeId, Position>();
  
  if (nodes.length < 3) {
    nodes.forEach((node) => positions.set(node.id, node.position));
    return positions;
  }
  
  // Sort nodes by position
  const sorted = [...nodes].sort((a, b) => {
    if (direction === 'horizontal') {
      return a.position.x - b.position.x;
    }
    return a.position.y - b.position.y;
  });
  
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  
  if (direction === 'horizontal') {
    const totalWidth = last.position.x + last.dimensions.width - first.position.x;
    const contentWidth = sorted.reduce((sum, n) => sum + n.dimensions.width, 0);
    const spacing = (totalWidth - contentWidth) / (sorted.length - 1);
    
    let currentX = first.position.x;
    sorted.forEach((node) => {
      positions.set(node.id, { x: currentX, y: node.position.y });
      currentX += node.dimensions.width + spacing;
    });
  } else {
    const totalHeight = last.position.y + last.dimensions.height - first.position.y;
    const contentHeight = sorted.reduce((sum, n) => sum + n.dimensions.height, 0);
    const spacing = (totalHeight - contentHeight) / (sorted.length - 1);
    
    let currentY = first.position.y;
    sorted.forEach((node) => {
      positions.set(node.id, { x: node.position.x, y: currentY });
      currentY += node.dimensions.height + spacing;
    });
  }
  
  return positions;
}
