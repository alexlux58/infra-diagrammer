import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { persist } from 'zustand/middleware';
import { enableMapSet } from 'immer';
import { v4 as uuidv4 } from 'uuid';

// Enable Immer's MapSet plugin for Map and Set support
enableMapSet();
import type {
  InfraGraph,
  BaseNode,
  BaseEdge,
  NodeGroup,
  NodeId,
  EdgeId,
  GroupId,
  ResourceType,
  Position,
  Viewport,
  SelectionState,
  HistoryState,
  GraphSnapshot,
  ValidationState,
} from '@/types/graph';
import { validateGraph } from '@/core/validation';

// ============================================================================
// STORE STATE INTERFACE
// ============================================================================

// ============================================================================
// CLIPBOARD TYPES
// ============================================================================

interface ClipboardData {
  nodes: BaseNode[];
  edges: BaseEdge[];
  timestamp: string;
}

// ============================================================================
// COMMENT TYPES
// ============================================================================

export interface Comment {
  id: string;
  nodeId?: NodeId;
  edgeId?: EdgeId;
  position?: Position;
  text: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  resolved: boolean;
  replies: CommentReply[];
}

export interface CommentReply {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

// ============================================================================
// VERSION HISTORY TYPES
// ============================================================================

export interface Version {
  id: string;
  name: string;
  description: string;
  timestamp: string;
  author: string;
  snapshot: {
    nodes: [NodeId, BaseNode][];
    edges: [EdgeId, BaseEdge][];
    groups: [GroupId, NodeGroup][];
  };
}

// ============================================================================
// STORE STATE INTERFACE
// ============================================================================

interface GraphState {
  // Core graph data
  graph: InfraGraph;
  
  // UI state
  selection: SelectionState;
  viewport: Viewport;
  isPanning: boolean;
  isConnecting: boolean;
  connectingFromNode: NodeId | null;
  
  // History for undo/redo
  history: HistoryState;
  
  // Clipboard
  clipboard: ClipboardData | null;
  
  // Comments
  comments: Map<string, Comment>;
  
  // Version history
  versions: Version[];
  currentVersionId: string | null;
  
  // Sidebar state
  activeSidebarTab: 'palette' | 'inspector' | 'validation' | 'wizard' | 'comments' | 'history' | 'collaboration';
  inspectorNodeId: NodeId | null;
  inspectorEdgeId: EdgeId | null;
  
  // Actions - Nodes
  addNode: (type: ResourceType, position: Position, properties?: Partial<BaseNode>) => NodeId;
  updateNode: (id: NodeId, updates: Partial<BaseNode>) => void;
  removeNode: (id: NodeId) => void;
  moveNode: (id: NodeId, position: Position) => void;
  moveNodes: (updates: { id: NodeId; position: Position }[]) => void;
  lockNode: (id: NodeId, locked: boolean) => void;
  
  // Actions - Edges
  addEdge: (source: NodeId, target: NodeId, type?: BaseEdge['type']) => EdgeId;
  updateEdge: (id: EdgeId, updates: Partial<BaseEdge>) => void;
  removeEdge: (id: EdgeId) => void;
  
  // Actions - Groups
  createGroup: (nodeIds: NodeId[], label?: string) => GroupId;
  dissolveGroup: (groupId: GroupId) => void;
  addToGroup: (groupId: GroupId, nodeIds: NodeId[]) => void;
  removeFromGroup: (groupId: GroupId, nodeIds: NodeId[]) => void;
  toggleGroupCollapse: (groupId: GroupId) => void;
  
  // Actions - Selection
  selectNode: (id: NodeId, additive?: boolean) => void;
  selectEdge: (id: EdgeId, additive?: boolean) => void;
  selectNodes: (ids: NodeId[]) => void;
  selectAll: () => void;
  clearSelection: () => void;
  deleteSelected: () => void;
  
  // Actions - Clipboard
  copySelected: () => void;
  pasteClipboard: (offset?: Position) => void;
  cutSelected: () => void;
  duplicateSelected: () => void;
  
  // Actions - Alignment
  alignSelectedNodes: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  distributeSelectedNodes: (direction: 'horizontal' | 'vertical') => void;
  
  // Actions - Viewport
  setViewport: (viewport: Viewport) => void;
  fitView: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  
  // Actions - History
  undo: () => void;
  redo: () => void;
  pushHistory: (action: string) => void;
  
  // Actions - Comments
  addComment: (comment: Omit<Comment, 'id' | 'createdAt' | 'updatedAt' | 'replies'>) => string;
  updateComment: (id: string, text: string) => void;
  deleteComment: (id: string) => void;
  resolveComment: (id: string, resolved: boolean) => void;
  addReply: (commentId: string, text: string, author: string) => void;
  
  // Actions - Versions
  saveVersion: (name: string, description?: string) => string;
  loadVersion: (versionId: string) => void;
  deleteVersion: (versionId: string) => void;
  
  // Actions - Graph
  setGraphName: (name: string) => void;
  setGraphDescription: (description: string) => void;
  clearGraph: () => void;
  loadGraph: (graph: InfraGraph) => void;
  exportGraph: () => InfraGraph;
  
  // Actions - Validation
  validate: () => void;
  clearValidation: () => void;
  
  // Actions - UI
  setActiveSidebarTab: (tab: GraphState['activeSidebarTab']) => void;
  setInspectorNode: (id: NodeId | null) => void;
}

// ============================================================================
// DEFAULT VALUES
// ============================================================================

const createDefaultGraph = (): InfraGraph => ({
  id: uuidv4(),
  name: 'Untitled Infrastructure',
  description: '',
  version: '1.0.0',
  cloudProvider: 'aws',
  region: 'us-east-1',
  nodes: new Map(),
  edges: new Map(),
  groups: new Map(),
  viewport: { x: 0, y: 0, zoom: 1 },
  layoutConfig: {
    algorithm: 'elk-layered',
    direction: 'TB',
    spacing: { horizontal: 50, vertical: 50, layer: 100 },
    respectLocks: true,
    animate: true,
    animationDuration: 300,
  },
  validationState: {
    isValid: true,
    isValidating: false,
    errors: [],
    warnings: [],
    info: [],
    lastValidated: null,
  },
  metadata: {
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: 'user',
    lastModifiedBy: 'user',
    tags: [],
  },
});

const createDefaultSelection = (): SelectionState => ({
  selectedNodeIds: new Set(),
  selectedEdgeIds: new Set(),
  selectedGroupIds: new Set(),
});

const createDefaultHistory = (): HistoryState => ({
  past: [],
  future: [],
  maxSize: 50,
});

// ============================================================================
// ZUSTAND STORE
// ============================================================================

export const useGraphStore = create<GraphState>()(
  persist(
    immer((set, get) => ({
      // Initial state
      graph: createDefaultGraph(),
      selection: createDefaultSelection(),
      viewport: { x: 0, y: 0, zoom: 1 },
      isPanning: false,
      isConnecting: false,
      connectingFromNode: null,
      history: createDefaultHistory(),
      clipboard: null,
      comments: new Map(),
      versions: [],
      currentVersionId: null,
      activeSidebarTab: 'palette',
      inspectorNodeId: null,
      inspectorEdgeId: null,

      // ────────────────────────────────────────────────────────────────────
      // NODE ACTIONS
      // ────────────────────────────────────────────────────────────────────
      
      addNode: (type, position, properties = {}) => {
        const id = `${type}-${uuidv4().slice(0, 8)}` as NodeId;
        const now = new Date().toISOString();
        
        // Get default dimensions and properties based on type
        const getDefaults = (t: ResourceType): { dimensions: { width: number; height: number }; label: string; props: Record<string, unknown> } => {
          switch (t) {
            case 'aws-account':
              return {
                dimensions: { width: 400, height: 300 },
                label: 'AWS Account',
                props: { accountId: '123456789012', environment: 'development' },
              };
            case 'region':
              return {
                dimensions: { width: 350, height: 250 },
                label: 'Region',
                props: { regionCode: 'us-east-1', regionName: 'N. Virginia' },
              };
            case 'availability-zone':
              return {
                dimensions: { width: 300, height: 200 },
                label: 'Availability Zone',
                props: { zoneName: 'us-east-1a', state: 'available' },
              };
            case 'vpc':
              return {
                dimensions: { width: 280, height: 200 },
                label: 'VPC',
                props: { cidrBlock: '10.0.0.0/16', enableDnsHostnames: true, enableDnsSupport: true },
              };
            case 'subnet':
              return {
                dimensions: { width: 200, height: 150 },
                label: 'Subnet',
                props: { cidrBlock: '10.0.1.0/24', availabilityZone: 'us-east-1a', subnetType: 'private' },
              };
            case 'ec2':
              return {
                dimensions: { width: 100, height: 110 },
                label: 'EC2 Instance',
                props: { instanceType: 't3.micro', privateIp: '', publicIp: '' },
              };
            case 'rds':
              return {
                dimensions: { width: 100, height: 100 },
                label: 'RDS',
                props: { engine: 'mysql', instanceClass: 'db.t3.micro' },
              };
            case 'lambda':
              return {
                dimensions: { width: 100, height: 100 },
                label: 'Lambda',
                props: { runtime: 'nodejs18.x', memorySize: 128 },
              };
            case 's3':
              return {
                dimensions: { width: 100, height: 100 },
                label: 'S3 Bucket',
                props: { bucketName: '', versioning: false },
              };
            case 'security-group':
              return {
                dimensions: { width: 100, height: 100 },
                label: 'Security Group',
                props: { vpcId: '', ingressRules: [], egressRules: [] },
              };
            case 'network-switch':
              return {
                dimensions: { width: 140, height: 120 },
                label: 'Network Switch',
                props: { 
                  hostname: 'switch-01',
                  brand: 'Generic',
                  model: '',
                  managementIp: '',
                  ports: [],
                },
              };
            case 'network-router':
              return {
                dimensions: { width: 140, height: 120 },
                label: 'Network Router',
                props: { 
                  hostname: 'router-01',
                  brand: 'Generic',
                  model: '',
                  managementIp: '',
                  ports: [],
                },
              };
            case 'network-firewall':
              return {
                dimensions: { width: 140, height: 120 },
                label: 'Network Firewall',
                props: { 
                  hostname: 'firewall-01',
                  brand: 'Generic',
                  model: '',
                  managementIp: '',
                  ports: [],
                },
              };
            case 'network-load-balancer':
              return {
                dimensions: { width: 140, height: 120 },
                label: 'Network Load Balancer',
                props: { 
                  hostname: 'lb-01',
                  brand: 'Generic',
                  model: '',
                  managementIp: '',
                  ports: [],
                },
              };
            default:
              return {
                dimensions: { width: 100, height: 100 },
                label: type.replace(/-/g, ' ').toUpperCase(),
                props: {},
              };
          }
        };
        
        const defaults = getDefaults(type);
        
        const node: BaseNode = {
          id,
          type,
          position,
          dimensions: defaults.dimensions,
          label: defaults.label,
          locked: false,
          hidden: false,
          zIndex: get().graph.nodes.size,
          handles: [
            { id: 'top', type: 'target', position: 'top' },
            { id: 'bottom', type: 'source', position: 'bottom' },
          ],
          metadata: {
            createdAt: now,
            updatedAt: now,
            createdBy: 'user',
            notes: '',
            tags: [],
          },
          properties: { ...defaults.props },
          // Extract parentId from properties if provided
          parentId: properties.parentId,
          // Spread other properties (but parentId is already set above, so it won't be overwritten)
          ...Object.fromEntries(
            Object.entries(properties).filter(([key]) => key !== 'parentId')
          ),
        };

        set((state) => {
          state.graph.nodes.set(id, node);
          state.graph.metadata.updatedAt = now;
        });
        
        get().pushHistory(`Add ${type}`);
        return id;
      },

      updateNode: (id, updates) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            // If updating parentId, handle position conversion and preserve parent dimensions
            if (updates.parentId !== undefined && updates.parentId !== node.parentId) {
              const oldParentId = node.parentId;
              const newParentId = updates.parentId as NodeId | GroupId | undefined;
              const parent = newParentId 
                ? (state.graph.nodes.get(newParentId as NodeId) || state.graph.groups.get(newParentId as GroupId))
                : null;
              const oldParent = oldParentId
                ? (state.graph.nodes.get(oldParentId as NodeId) || state.graph.groups.get(oldParentId as GroupId))
                : null;
              
              // Convert position: relative to absolute or absolute to relative
              let finalPosition = updates.position || node.position;
              
              if (oldParent && !newParentId) {
                // Removing from parent: convert relative to absolute
                finalPosition = {
                  x: node.position.x + oldParent.position.x,
                  y: node.position.y + oldParent.position.y,
                };
              } else if (!oldParentId && newParentId && parent) {
                // Adding to parent: convert absolute to relative
                finalPosition = {
                  x: node.position.x - parent.position.x,
                  y: node.position.y - parent.position.y,
                };
              } else if (oldParentId && newParentId && oldParent && parent) {
                // Changing parent: convert through absolute
                const absolutePos = {
                  x: node.position.x + oldParent.position.x,
                  y: node.position.y + oldParent.position.y,
                };
                finalPosition = {
                  x: absolutePos.x - parent.position.x,
                  y: absolutePos.y - parent.position.y,
                };
              }
              
              if (parent) {
                // Store parent dimensions before update
                const preservedDimensions = { ...parent.dimensions };
                
                // Apply updates with converted position
                Object.assign(node, updates);
                node.position = finalPosition;
                node.metadata.updatedAt = new Date().toISOString();
                
                // Restore parent dimensions if they were changed
                if (parent.dimensions.width !== preservedDimensions.width ||
                    parent.dimensions.height !== preservedDimensions.height) {
                  parent.dimensions = preservedDimensions;
                }
              } else {
                // No parent (removing from parent), use absolute position
                Object.assign(node, updates);
                node.position = finalPosition;
                node.metadata.updatedAt = new Date().toISOString();
              }
            } else {
              // Normal update - preserve position if not explicitly updated
              Object.assign(node, updates);
              if (!updates.position) {
                // Keep existing position
              }
              node.metadata.updatedAt = new Date().toISOString();
            }
            state.graph.metadata.updatedAt = new Date().toISOString();
          }
        });
      },

      removeNode: (id) => {
        set((state) => {
          // Remove connected edges
          state.graph.edges.forEach((edge, edgeId) => {
            if (edge.source === id || edge.target === id) {
              state.graph.edges.delete(edgeId);
            }
          });
          
          // Remove from groups
          state.graph.groups.forEach((group) => {
            const index = group.childIds.indexOf(id);
            if (index > -1) {
              group.childIds.splice(index, 1);
            }
          });
          
          // Remove node
          state.graph.nodes.delete(id);
          state.selection.selectedNodeIds.delete(id);
          state.graph.metadata.updatedAt = new Date().toISOString();
        });
        
        get().pushHistory('Remove node');
      },

      moveNode: (id, position) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node && !node.locked) {
            // Preserve position exactly as provided
            node.position = { x: position.x, y: position.y };
            node.metadata.updatedAt = new Date().toISOString();
          }
        });
      },

      moveNodes: (updates) => {
        set((state) => {
          updates.forEach(({ id, position }) => {
            const node = state.graph.nodes.get(id);
            if (node && !node.locked) {
              node.position = position;
            }
          });
        });
      },

      lockNode: (id, locked) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            node.locked = locked;
          }
        });
      },

      resizeNode: (id, dimensions) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node && !node.locked) {
            // Preserve dimensions exactly as provided, and preserve position
            const preservedPosition = { ...node.position };
            node.dimensions = { width: dimensions.width, height: dimensions.height };
            node.position = preservedPosition; // Ensure position doesn't change during resize
            node.metadata.updatedAt = new Date().toISOString();
            state.graph.metadata.updatedAt = new Date().toISOString();
          }
        });
      },

      bringToFront: (id) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            // Find the maximum zIndex
            const maxZIndex = Math.max(
              ...Array.from(state.graph.nodes.values()).map((n) => n.zIndex),
              0
            );
            node.zIndex = maxZIndex + 1;
            node.metadata.updatedAt = new Date().toISOString();
          }
        });
        get().pushHistory('Bring to front');
      },

      sendToBack: (id) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            // Find the minimum zIndex
            const minZIndex = Math.min(
              ...Array.from(state.graph.nodes.values()).map((n) => n.zIndex),
              0
            );
            node.zIndex = minZIndex - 1;
            node.metadata.updatedAt = new Date().toISOString();
          }
        });
        get().pushHistory('Send to back');
      },

      bringForward: (id) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            // Find nodes with higher zIndex
            const higherNodes = Array.from(state.graph.nodes.values())
              .filter((n) => n.id !== id && n.zIndex > node.zIndex)
              .sort((a, b) => a.zIndex - b.zIndex);
            
            if (higherNodes.length > 0) {
              // Swap zIndex with the next node forward
              const nextNode = higherNodes[0];
              const temp = node.zIndex;
              node.zIndex = nextNode.zIndex;
              nextNode.zIndex = temp;
            } else {
              // Already at front, just increment
              node.zIndex += 1;
            }
            node.metadata.updatedAt = new Date().toISOString();
          }
        });
        get().pushHistory('Bring forward');
      },

      sendBackward: (id) => {
        set((state) => {
          const node = state.graph.nodes.get(id);
          if (node) {
            // Find nodes with lower zIndex
            const lowerNodes = Array.from(state.graph.nodes.values())
              .filter((n) => n.id !== id && n.zIndex < node.zIndex)
              .sort((a, b) => b.zIndex - a.zIndex);
            
            if (lowerNodes.length > 0) {
              // Swap zIndex with the next node backward
              const prevNode = lowerNodes[0];
              const temp = node.zIndex;
              node.zIndex = prevNode.zIndex;
              prevNode.zIndex = temp;
            } else {
              // Already at back, just decrement
              node.zIndex -= 1;
            }
            node.metadata.updatedAt = new Date().toISOString();
          }
        });
        get().pushHistory('Send backward');
      },

      // ────────────────────────────────────────────────────────────────────
      // EDGE ACTIONS
      // ────────────────────────────────────────────────────────────────────

      addEdge: (source, target, type = 'connects') => {
        const id = `edge-${uuidv4().slice(0, 8)}` as EdgeId;
        const now = new Date().toISOString();
        
        const edge: BaseEdge = {
          id,
          source,
          target,
          type,
          animated: false,
          metadata: {
            createdAt: now,
            updatedAt: now,
            bidirectional: false,
          },
        };

        set((state) => {
          state.graph.edges.set(id, edge);
          state.graph.metadata.updatedAt = now;
        });
        
        get().pushHistory('Add connection');
        return id;
      },

      updateEdge: (id, updates) => {
        set((state) => {
          const edge = state.graph.edges.get(id);
          if (edge) {
            Object.assign(edge, updates);
            edge.metadata.updatedAt = new Date().toISOString();
          }
        });
      },

      removeEdge: (id) => {
        set((state) => {
          state.graph.edges.delete(id);
          state.selection.selectedEdgeIds.delete(id);
          state.graph.metadata.updatedAt = new Date().toISOString();
        });
        
        get().pushHistory('Remove connection');
      },

      // ────────────────────────────────────────────────────────────────────
      // GROUP ACTIONS
      // ────────────────────────────────────────────────────────────────────

      createGroup: (nodeIds, label = 'Group') => {
        const id = `group-${uuidv4().slice(0, 8)}` as GroupId;
        const now = new Date().toISOString();
        
        // Calculate group bounds from nodes
        const nodes = nodeIds
          .map((nid) => get().graph.nodes.get(nid))
          .filter(Boolean) as BaseNode[];
        
        if (nodes.length === 0) return id;
        
        const minX = Math.min(...nodes.map((n) => n.position.x));
        const minY = Math.min(...nodes.map((n) => n.position.y));
        const maxX = Math.max(...nodes.map((n) => n.position.x + n.dimensions.width));
        const maxY = Math.max(...nodes.map((n) => n.position.y + n.dimensions.height));
        
        const padding = 40;
        
        const group: NodeGroup = {
          id,
          label,
          type: 'custom',
          style: {
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            borderColor: '#8B5CF6',
            borderWidth: 2,
            borderStyle: 'dashed',
            borderRadius: 8,
            padding: 20,
          },
          collapsed: false,
          locked: false,
          position: { x: minX - padding, y: minY - padding },
          dimensions: {
            width: maxX - minX + padding * 2,
            height: maxY - minY + padding * 2,
          },
          childIds: [...nodeIds],
          metadata: {
            createdAt: now,
            updatedAt: now,
            tags: [],
          },
        };

        set((state) => {
          state.graph.groups.set(id, group);
          
          // Update node parent references
          nodeIds.forEach((nodeId) => {
            const node = state.graph.nodes.get(nodeId);
            if (node) {
              node.parentId = id;
            }
          });
        });
        
        get().pushHistory('Create group');
        return id;
      },

      dissolveGroup: (groupId) => {
        set((state) => {
          const group = state.graph.groups.get(groupId);
          if (group) {
            // Remove parent references
            group.childIds.forEach((childId) => {
              if (childId.startsWith('group-')) return;
              const node = state.graph.nodes.get(childId as NodeId);
              if (node) {
                node.parentId = undefined;
              }
            });
            
            state.graph.groups.delete(groupId);
          }
        });
        
        get().pushHistory('Dissolve group');
      },

      addToGroup: (groupId, nodeIds) => {
        set((state) => {
          const group = state.graph.groups.get(groupId);
          if (group) {
            nodeIds.forEach((nodeId) => {
              if (!group.childIds.includes(nodeId)) {
                group.childIds.push(nodeId);
                const node = state.graph.nodes.get(nodeId);
                if (node) {
                  node.parentId = groupId;
                }
              }
            });
          }
        });
      },

      removeFromGroup: (groupId, nodeIds) => {
        set((state) => {
          const group = state.graph.groups.get(groupId);
          if (group) {
            group.childIds = group.childIds.filter(
              (id) => !nodeIds.includes(id as NodeId)
            );
            nodeIds.forEach((nodeId) => {
              const node = state.graph.nodes.get(nodeId);
              if (node && node.parentId === groupId) {
                node.parentId = undefined;
              }
            });
          }
        });
      },

      toggleGroupCollapse: (groupId) => {
        set((state) => {
          const group = state.graph.groups.get(groupId);
          if (group) {
            group.collapsed = !group.collapsed;
          }
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // SELECTION ACTIONS
      // ────────────────────────────────────────────────────────────────────

      selectNode: (id, additive = false) => {
        set((state) => {
          if (!additive) {
            state.selection.selectedNodeIds.clear();
            state.selection.selectedEdgeIds.clear();
          }
          state.selection.selectedNodeIds.add(id);
          state.inspectorNodeId = id;
        });
      },

      selectEdge: (id, additive = false) => {
        set((state) => {
          if (!additive) {
            state.selection.selectedNodeIds.clear();
            state.selection.selectedEdgeIds.clear();
          }
          state.selection.selectedEdgeIds.add(id);
        });
      },

      selectNodes: (ids) => {
        set((state) => {
          state.selection.selectedNodeIds = new Set(ids);
          state.selection.selectedEdgeIds.clear();
          state.inspectorNodeId = ids[0] ?? null;
        });
      },

      selectAll: () => {
        set((state) => {
          state.selection.selectedNodeIds = new Set(state.graph.nodes.keys());
          state.selection.selectedEdgeIds = new Set(state.graph.edges.keys());
        });
      },

      clearSelection: () => {
        set((state) => {
          state.selection.selectedNodeIds.clear();
          state.selection.selectedEdgeIds.clear();
          state.selection.selectedGroupIds.clear();
          state.inspectorNodeId = null;
        });
      },

      deleteSelected: () => {
        const { selectedNodeIds, selectedEdgeIds } = get().selection;
        
        // Check if there's anything to delete
        if (selectedNodeIds.size === 0 && selectedEdgeIds.size === 0) {
          console.warn('Nothing selected to delete');
          return;
        }
        
        set((state) => {
          // Remove selected edges first
          selectedEdgeIds.forEach((id) => {
            state.graph.edges.delete(id);
            state.selection.selectedEdgeIds.delete(id);
          });
          
          // Remove selected nodes and their edges
          selectedNodeIds.forEach((id) => {
            // Remove connected edges
            const edgesToRemove: EdgeId[] = [];
            state.graph.edges.forEach((edge, edgeId) => {
              if (edge.source === id || edge.target === id) {
                edgesToRemove.push(edgeId);
              }
            });
            edgesToRemove.forEach((edgeId) => {
              state.graph.edges.delete(edgeId);
              state.selection.selectedEdgeIds.delete(edgeId);
            });
            
            // Remove from groups
            state.graph.groups.forEach((group) => {
              const index = group.childIds.indexOf(id);
              if (index > -1) {
                group.childIds.splice(index, 1);
              }
            });
            
            // Remove node
            state.graph.nodes.delete(id);
            state.selection.selectedNodeIds.delete(id);
          });
          
          // Clear inspector if deleted node/edge was being inspected
          if (state.inspectorNodeId && selectedNodeIds.has(state.inspectorNodeId)) {
            state.inspectorNodeId = null;
          }
          if (state.inspectorEdgeId && selectedEdgeIds.has(state.inspectorEdgeId)) {
            state.inspectorEdgeId = null;
          }
          
          state.graph.metadata.updatedAt = new Date().toISOString();
        });
        
        get().pushHistory('Delete selected');
      },

      // ────────────────────────────────────────────────────────────────────
      // CLIPBOARD ACTIONS
      // ────────────────────────────────────────────────────────────────────

      copySelected: () => {
        const { selectedNodeIds, selectedEdgeIds } = get().selection;
        const graph = get().graph;
        
        // Get selected nodes
        const nodes: BaseNode[] = [];
        selectedNodeIds.forEach((id) => {
          const node = graph.nodes.get(id);
          if (node) {
            nodes.push({ ...node });
          }
        });
        
        // Get edges between selected nodes
        const edges: BaseEdge[] = [];
        graph.edges.forEach((edge) => {
          if (selectedNodeIds.has(edge.source) && selectedNodeIds.has(edge.target)) {
            edges.push({ ...edge });
          }
        });
        
        set((state) => {
          state.clipboard = {
            nodes,
            edges,
            timestamp: new Date().toISOString(),
          };
        });
      },

      pasteClipboard: (offset = { x: 50, y: 50 }) => {
        const clipboard = get().clipboard;
        if (!clipboard || clipboard.nodes.length === 0) return;
        
        const idMap = new Map<NodeId, NodeId>();
        const newNodeIds: NodeId[] = [];
        
        set((state) => {
          // Create new nodes with new IDs
          clipboard.nodes.forEach((node) => {
            const newId = `${node.type}-${uuidv4().slice(0, 8)}` as NodeId;
            idMap.set(node.id, newId);
            newNodeIds.push(newId);
            
            const newNode: BaseNode = {
              ...node,
              id: newId,
              position: {
                x: node.position.x + offset.x,
                y: node.position.y + offset.y,
              },
              metadata: {
                ...node.metadata,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            };
            
            state.graph.nodes.set(newId, newNode);
          });
          
          // Create new edges with updated node references
          clipboard.edges.forEach((edge) => {
            const newSource = idMap.get(edge.source);
            const newTarget = idMap.get(edge.target);
            
            if (newSource && newTarget) {
              const newEdgeId = `edge-${uuidv4().slice(0, 8)}` as EdgeId;
              const newEdge: BaseEdge = {
                ...edge,
                id: newEdgeId,
                source: newSource,
                target: newTarget,
                metadata: {
                  ...edge.metadata,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              };
              
              state.graph.edges.set(newEdgeId, newEdge);
            }
          });
          
          // Select the new nodes
          state.selection.selectedNodeIds = new Set(newNodeIds);
          state.selection.selectedEdgeIds.clear();
        });
        
        get().pushHistory('Paste');
      },

      cutSelected: () => {
        get().copySelected();
        get().deleteSelected();
      },

      duplicateSelected: () => {
        get().copySelected();
        get().pasteClipboard({ x: 30, y: 30 });
      },

      // ────────────────────────────────────────────────────────────────────
      // ALIGNMENT ACTIONS
      // ────────────────────────────────────────────────────────────────────

      alignSelectedNodes: (alignment) => {
        const { selectedNodeIds } = get().selection;
        if (selectedNodeIds.size < 2) return;
        
        const nodes = Array.from(selectedNodeIds)
          .map((id) => get().graph.nodes.get(id))
          .filter(Boolean) as BaseNode[];
        
        if (nodes.length < 2) return;
        
        set((state) => {
          let refValue = 0;
          
          switch (alignment) {
            case 'left':
              refValue = Math.min(...nodes.map((n) => n.position.x));
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.x = refValue;
              });
              break;
              
            case 'center':
              refValue = nodes.reduce((sum, n) => sum + n.position.x + n.dimensions.width / 2, 0) / nodes.length;
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.x = refValue - n.dimensions.width / 2;
              });
              break;
              
            case 'right':
              refValue = Math.max(...nodes.map((n) => n.position.x + n.dimensions.width));
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.x = refValue - n.dimensions.width;
              });
              break;
              
            case 'top':
              refValue = Math.min(...nodes.map((n) => n.position.y));
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.y = refValue;
              });
              break;
              
            case 'middle':
              refValue = nodes.reduce((sum, n) => sum + n.position.y + n.dimensions.height / 2, 0) / nodes.length;
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.y = refValue - n.dimensions.height / 2;
              });
              break;
              
            case 'bottom':
              refValue = Math.max(...nodes.map((n) => n.position.y + n.dimensions.height));
              nodes.forEach((node) => {
                const n = state.graph.nodes.get(node.id);
                if (n) n.position.y = refValue - n.dimensions.height;
              });
              break;
          }
        });
        
        get().pushHistory(`Align ${alignment}`);
      },

      distributeSelectedNodes: (direction) => {
        const { selectedNodeIds } = get().selection;
        if (selectedNodeIds.size < 3) return;
        
        const nodes = Array.from(selectedNodeIds)
          .map((id) => get().graph.nodes.get(id))
          .filter(Boolean) as BaseNode[];
        
        if (nodes.length < 3) return;
        
        set((state) => {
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
              const n = state.graph.nodes.get(node.id);
              if (n) {
                n.position.x = currentX;
                currentX += n.dimensions.width + spacing;
              }
            });
          } else {
            const totalHeight = last.position.y + last.dimensions.height - first.position.y;
            const contentHeight = sorted.reduce((sum, n) => sum + n.dimensions.height, 0);
            const spacing = (totalHeight - contentHeight) / (sorted.length - 1);
            
            let currentY = first.position.y;
            sorted.forEach((node) => {
              const n = state.graph.nodes.get(node.id);
              if (n) {
                n.position.y = currentY;
                currentY += n.dimensions.height + spacing;
              }
            });
          }
        });
        
        get().pushHistory(`Distribute ${direction}`);
      },

      // ────────────────────────────────────────────────────────────────────
      // VIEWPORT ACTIONS
      // ────────────────────────────────────────────────────────────────────

      setViewport: (viewport) => {
        set((state) => {
          state.viewport = viewport;
          state.graph.viewport = viewport;
        });
      },

      fitView: () => {
        // Calculate bounds of all nodes and fit viewport
        const nodes = Array.from(get().graph.nodes.values());
        if (nodes.length === 0) return;
        
        const minX = Math.min(...nodes.map((n) => n.position.x));
        const minY = Math.min(...nodes.map((n) => n.position.y));
        const maxX = Math.max(...nodes.map((n) => n.position.x + n.dimensions.width));
        const maxY = Math.max(...nodes.map((n) => n.position.y + n.dimensions.height));
        
        const padding = 50;
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        
        set((state) => {
          state.viewport = {
            x: -centerX + padding,
            y: -centerY + padding,
            zoom: 1,
          };
        });
      },

      zoomIn: () => {
        set((state) => {
          state.viewport.zoom = Math.min(state.viewport.zoom * 1.2, 4);
        });
      },

      zoomOut: () => {
        set((state) => {
          state.viewport.zoom = Math.max(state.viewport.zoom / 1.2, 0.1);
        });
      },

      resetZoom: () => {
        set((state) => {
          state.viewport.zoom = 1;
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // HISTORY ACTIONS
      // ────────────────────────────────────────────────────────────────────

      pushHistory: (action) => {
        set((state) => {
          const snapshot: GraphSnapshot = {
            timestamp: new Date().toISOString(),
            action,
            nodes: new Map(state.graph.nodes),
            edges: new Map(state.graph.edges),
            groups: new Map(state.graph.groups),
          };
          
          state.history.past.push(snapshot);
          state.history.future = [];
          
          // Limit history size
          if (state.history.past.length > state.history.maxSize) {
            state.history.past.shift();
          }
        });
      },

      undo: () => {
        const { past } = get().history;
        if (past.length === 0) return;
        
        set((state) => {
          const current: GraphSnapshot = {
            timestamp: new Date().toISOString(),
            action: 'Current',
            nodes: new Map(state.graph.nodes),
            edges: new Map(state.graph.edges),
            groups: new Map(state.graph.groups),
          };
          
          const previous = state.history.past.pop()!;
          state.history.future.push(current);
          
          state.graph.nodes = previous.nodes;
          state.graph.edges = previous.edges;
          state.graph.groups = previous.groups;
        });
      },

      redo: () => {
        const { future } = get().history;
        if (future.length === 0) return;
        
        set((state) => {
          const current: GraphSnapshot = {
            timestamp: new Date().toISOString(),
            action: 'Current',
            nodes: new Map(state.graph.nodes),
            edges: new Map(state.graph.edges),
            groups: new Map(state.graph.groups),
          };
          
          const next = state.history.future.pop()!;
          state.history.past.push(current);
          
          state.graph.nodes = next.nodes;
          state.graph.edges = next.edges;
          state.graph.groups = next.groups;
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // GRAPH ACTIONS
      // ────────────────────────────────────────────────────────────────────

      setGraphName: (name) => {
        set((state) => {
          state.graph.name = name;
          state.graph.metadata.updatedAt = new Date().toISOString();
        });
      },

      setGraphDescription: (description) => {
        set((state) => {
          state.graph.description = description;
        });
      },

      clearGraph: () => {
        set((state) => {
          state.graph = createDefaultGraph();
          state.selection = createDefaultSelection();
          state.history = createDefaultHistory();
          state.inspectorNodeId = null;
        });
      },

      loadGraph: (graph) => {
        set((state) => {
          state.graph = graph;
          state.selection = createDefaultSelection();
          state.history = createDefaultHistory();
          state.inspectorNodeId = null;
        });
      },

      exportGraph: () => {
        return get().graph;
      },

      // ────────────────────────────────────────────────────────────────────
      // VALIDATION ACTIONS
      // ────────────────────────────────────────────────────────────────────

      validate: () => {
        set((state) => {
          state.graph.validationState.isValidating = true;
        });
        
        // Run comprehensive validation rules
        const graph = get().graph;
        const validationState = validateGraph(graph);
        
        set((state) => {
          state.graph.validationState = validationState;
        });
      },

      clearValidation: () => {
        set((state) => {
          state.graph.validationState = {
            isValid: true,
            isValidating: false,
            errors: [],
            warnings: [],
            info: [],
            lastValidated: null,
          };
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // UI ACTIONS
      // ────────────────────────────────────────────────────────────────────

      setActiveSidebarTab: (tab) => {
        set((state) => {
          state.activeSidebarTab = tab;
        });
      },

      setInspectorNode: (id) => {
        set((state) => {
          state.inspectorNodeId = id;
          state.inspectorEdgeId = null; // Clear edge selection when selecting node
          if (id) {
            state.activeSidebarTab = 'inspector';
          }
        });
      },

      setInspectorEdge: (id) => {
        set((state) => {
          state.inspectorEdgeId = id;
          state.inspectorNodeId = null; // Clear node selection when selecting edge
          if (id) {
            state.activeSidebarTab = 'inspector';
          }
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // COMMENT ACTIONS
      // ────────────────────────────────────────────────────────────────────

      addComment: (commentData) => {
        const id = `comment-${uuidv4().slice(0, 8)}`;
        const now = new Date().toISOString();
        
        const comment: Comment = {
          ...commentData,
          id,
          createdAt: now,
          updatedAt: now,
          replies: [],
        };
        
        set((state) => {
          state.comments.set(id, comment);
        });
        
        return id;
      },

      updateComment: (id, text) => {
        set((state) => {
          const comment = state.comments.get(id);
          if (comment) {
            comment.text = text;
            comment.updatedAt = new Date().toISOString();
          }
        });
      },

      deleteComment: (id) => {
        set((state) => {
          state.comments.delete(id);
        });
      },

      resolveComment: (id, resolved) => {
        set((state) => {
          const comment = state.comments.get(id);
          if (comment) {
            comment.resolved = resolved;
            comment.updatedAt = new Date().toISOString();
          }
        });
      },

      addReply: (commentId, text, author) => {
        const replyId = `reply-${uuidv4().slice(0, 8)}`;
        
        set((state) => {
          const comment = state.comments.get(commentId);
          if (comment) {
            comment.replies.push({
              id: replyId,
              text,
              author,
              createdAt: new Date().toISOString(),
            });
            comment.updatedAt = new Date().toISOString();
          }
        });
      },

      // ────────────────────────────────────────────────────────────────────
      // VERSION HISTORY ACTIONS
      // ────────────────────────────────────────────────────────────────────

      saveVersion: (name, description = '') => {
        const id = `version-${uuidv4().slice(0, 8)}`;
        const graph = get().graph;
        
        const version: Version = {
          id,
          name,
          description,
          timestamp: new Date().toISOString(),
          author: 'user',
          snapshot: {
            nodes: Array.from(graph.nodes.entries()),
            edges: Array.from(graph.edges.entries()),
            groups: Array.from(graph.groups.entries()),
          },
        };
        
        set((state) => {
          state.versions.push(version);
          state.currentVersionId = id;
        });
        
        return id;
      },

      loadVersion: (versionId) => {
        const version = get().versions.find((v) => v.id === versionId);
        if (!version) return;
        
        set((state) => {
          state.graph.nodes = new Map(version.snapshot.nodes);
          state.graph.edges = new Map(version.snapshot.edges);
          state.graph.groups = new Map(version.snapshot.groups);
          state.currentVersionId = versionId;
          state.selection = createDefaultSelection();
          state.inspectorNodeId = null;
        });
      },

      deleteVersion: (versionId) => {
        set((state) => {
          state.versions = state.versions.filter((v) => v.id !== versionId);
          if (state.currentVersionId === versionId) {
            state.currentVersionId = null;
          }
        });
      },
    })),
    {
      name: 'infra-diagrammer-storage',
      partialize: (state) => ({
        graph: {
          ...state.graph,
          nodes: Array.from(state.graph.nodes.entries()),
          edges: Array.from(state.graph.edges.entries()),
          groups: Array.from(state.graph.groups.entries()),
        },
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.graph) {
          // Convert arrays back to Maps
          const graph = state.graph as unknown as {
            nodes: [NodeId, BaseNode][];
            edges: [EdgeId, BaseEdge][];
            groups: [GroupId, NodeGroup][];
          };
          
          state.graph.nodes = new Map(graph.nodes);
          state.graph.edges = new Map(graph.edges);
          state.graph.groups = new Map(graph.groups);
        }
      },
    }
  )
);

// ============================================================================
// SELECTORS
// ============================================================================

// These selectors return primitive values or stable references
// For arrays, use the Maps and convert with useMemo in components

export const useSelectedNodeIds = () => {
  return useGraphStore((state) => state.selection.selectedNodeIds);
};

export const useSelectedEdgeIds = () => {
  return useGraphStore((state) => state.selection.selectedEdgeIds);
};

// Deprecated: These create new arrays and cause infinite loops
// Use useSelectedNodeIds/useSelectedEdgeIds with useMemo instead
export const useSelectedNodes = () => {
  console.warn('useSelectedNodes is deprecated - use useSelectedNodeIds with useMemo');
  return useGraphStore((state) => state.selection.selectedNodeIds);
};

export const useSelectedEdges = () => {
  console.warn('useSelectedEdges is deprecated - use useSelectedEdgeIds with useMemo');
  return useGraphStore((state) => state.selection.selectedEdgeIds);
};

export const useNode = (id: NodeId) => {
  return useGraphStore((state) => state.graph.nodes.get(id));
};

export const useEdge = (id: EdgeId) => {
  return useGraphStore((state) => state.graph.edges.get(id));
};

// Return the Map directly - consumers should memoize the conversion
export const useNodesMap = () => {
  return useGraphStore((state) => state.graph.nodes);
};

export const useEdgesMap = () => {
  return useGraphStore((state) => state.graph.edges);
};

// Deprecated: These return Maps, not arrays. Use useNodesMap/useEdgesMap instead.
export const useNodesArray = useNodesMap;
export const useEdgesArray = useEdgesMap;

// Return the groups Map directly - consumers should use useMemo to convert
export const useGroupsMap = () => {
  return useGraphStore((state) => state.graph.groups);
};

// Deprecated: Use useGroupsMap and convert with useMemo in component
export const useGroupsArray = useGroupsMap;

export const useCanUndo = () => {
  return useGraphStore((state) => state.history.past.length > 0);
};

export const useCanRedo = () => {
  return useGraphStore((state) => state.history.future.length > 0);
};

export const useValidationState = () => {
  return useGraphStore((state) => state.graph.validationState);
};
