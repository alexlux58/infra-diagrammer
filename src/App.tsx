import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useReactFlow,
  ReactFlowProvider,
  Connection,
  Edge,
  Node,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useGraphStore } from '@/core/store';
import { Toolbar } from '@/components/Toolbar';
import { Sidebar } from '@/components/Sidebar';
import { CustomNode } from '@/components/nodes/CustomNode';
import { VPCNode } from '@/components/nodes/VPCNode';
import { SubnetNode } from '@/components/nodes/SubnetNode';
import { AccountNode, RegionNode, AvailabilityZoneNode } from '@/components/nodes/ContainerNodes';
import { NetworkDeviceNode } from '@/components/nodes/NetworkDeviceNode';
import { EnhancedEdge } from '@/components/edges/EnhancedEdge';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import type { NodeId, EdgeId, BaseNode, BaseEdge, ResourceType } from '@/types/graph';

// ============================================================================
// NODE TYPE MAPPING
// ============================================================================

const nodeTypes = {
  // Organization / Container types
  'aws-account': AccountNode,
  'region': RegionNode,
  'availability-zone': AvailabilityZoneNode,
  // Networking containers
  vpc: VPCNode,
  subnet: SubnetNode,
  // Generic Network Devices
  'network-switch': NetworkDeviceNode,
  'network-router': NetworkDeviceNode,
  'network-firewall': NetworkDeviceNode,
  'network-load-balancer': NetworkDeviceNode,
  // All other resource types
  ec2: CustomNode,
  rds: CustomNode,
  alb: CustomNode,
  lambda: CustomNode,
  s3: CustomNode,
  dynamodb: CustomNode,
  ecs: CustomNode,
  eks: CustomNode,
  'security-group': CustomNode,
  nat: CustomNode,
  igw: CustomNode,
  cloudfront: CustomNode,
  'api-gateway': CustomNode,
  sqs: CustomNode,
  sns: CustomNode,
  elasticache: CustomNode,
  // Add more as needed
  default: CustomNode,
};

const edgeTypes = {
  enhanced: EnhancedEdge,
  default: EnhancedEdge,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function baseNodeToReactFlowNode(node: BaseNode): Node {
  // For nodes with parentId, React Flow uses relative positioning
  // We need to convert absolute position to relative if parent exists
  let position = node.position;
  
  // If node has a parent, we need to calculate relative position
  // But for now, we'll use absolute positions and let React Flow handle it
  // React Flow will automatically convert absolute to relative when parentId is set
  
  return {
    id: node.id,
    type: node.type in nodeTypes ? node.type : 'default',
    position: position, // Use absolute position - React Flow handles relative conversion
    data: {
      label: node.label,
      resourceType: node.type,
      properties: node.properties,
      metadata: node.metadata,
      locked: node.locked,
    },
    style: {
      width: node.dimensions.width,
      height: node.dimensions.height,
    },
    parentId: node.parentId,
    draggable: !node.locked,
    selectable: true,
    resizable: !node.locked, // Enable resizing for unlocked nodes
    zIndex: node.zIndex,
  };
}

function baseEdgeToReactFlowEdge(edge: BaseEdge, sourceNode?: BaseNode, targetNode?: BaseNode): Edge {
  // Get port information from nodes if available
  const sourcePortName = edge.sourceHandle || edge.metadata?.sourcePort || '';
  const targetPortName = edge.targetHandle || edge.metadata?.targetPort || '';
  
  // Try to get IP addresses from nodes
  let sourceIp = '';
  let targetIp = '';
  
  if (sourceNode) {
    if (sourceNode.type === 'ec2' || sourceNode.type === 'network-router' || sourceNode.type === 'network-switch') {
      sourceIp = (sourceNode.properties?.privateIp as string) || 
                 (sourceNode.properties?.publicIp as string) || 
                 (sourceNode.metadata?.managementIp as string) || '';
    }
    // Get port IP if connecting via port
    if (sourcePortName && sourceNode.metadata?.ports) {
      const ports = sourceNode.metadata.ports as any[];
      const port = ports.find((p: any) => p.id === sourcePortName);
      if (port?.ipAddress) {
        sourceIp = port.ipAddress;
      }
    }
  }
  
  if (targetNode) {
    if (targetNode.type === 'ec2' || targetNode.type === 'network-router' || targetNode.type === 'network-switch') {
      targetIp = (targetNode.properties?.privateIp as string) || 
                 (targetNode.properties?.publicIp as string) || 
                 (targetNode.metadata?.managementIp as string) || '';
    }
    // Get port IP if connecting via port
    if (targetPortName && targetNode.metadata?.ports) {
      const ports = targetNode.metadata.ports as any[];
      const port = ports.find((p: any) => p.id === targetPortName);
      if (port?.ipAddress) {
        targetIp = port.ipAddress;
      }
    }
  }
  
  // Enhance metadata with IP information
  const enhancedMetadata = {
    ...edge.metadata,
    sourcePort: sourcePortName || edge.metadata?.sourcePort,
    targetPort: targetPortName || edge.metadata?.targetPort,
    description: edge.metadata?.description || 
      (sourceIp && targetIp ? `IP: ${sourceIp} → ${targetIp}` : 
       sourceIp ? `IP: ${sourceIp}` : 
       targetIp ? `IP: → ${targetIp}` : ''),
  };
  
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,
    type: 'enhanced', // Use our custom edge type
    animated: edge.animated || edge.type.includes('bgp') || edge.type === 'multicast',
    label: edge.label,
    style: {
      stroke: edge.style?.stroke || '#64748b',
      strokeWidth: edge.style?.strokeWidth || 2,
    },
    data: {
      edgeType: edge.type,
      metadata: enhancedMetadata,
    },
  };
}

// ============================================================================
// DIAGRAM CANVAS COMPONENT
// ============================================================================

function DiagramCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  
  // Enable keyboard shortcuts
  useKeyboardShortcuts();
  
  // Local state for React Flow to manage during interactions
  const [localNodes, setLocalNodes] = useState<Node[]>([]);
  const [localEdges, setLocalEdges] = useState<Edge[]>([]);
  
  // Get store state
  const nodesMap = useGraphStore((state) => state.graph.nodes);
  const edgesMap = useGraphStore((state) => state.graph.edges);
  
  // Actions
  const addNode = useGraphStore((state) => state.addNode);
  const moveNodes = useGraphStore((state) => state.moveNodes);
  const addEdgeAction = useGraphStore((state) => state.addEdge);
  const removeEdge = useGraphStore((state) => state.removeEdge);
  const selectNode = useGraphStore((state) => state.selectNode);
  const selectNodes = useGraphStore((state) => state.selectNodes);
  const clearSelection = useGraphStore((state) => state.clearSelection);
  const setInspectorNode = useGraphStore((state) => state.setInspectorNode);
  const setViewport = useGraphStore((state) => state.setViewport);
  
  // Sync store changes to local state (one-way: store -> local)
  useEffect(() => {
    const nodes = Array.from(nodesMap.values());
    const edges = Array.from(edgesMap.values());
    
    // Sort nodes by zIndex to ensure correct rendering order
    const sortedNodes = [...nodes].sort((a, b) => a.zIndex - b.zIndex);
    
    const newNodes = sortedNodes.map((node) => baseNodeToReactFlowNode(node, nodesMap));
    const newEdges = edges.map((edge) => {
      const sourceNode = nodesMap.get(edge.source);
      const targetNode = nodesMap.get(edge.target);
      return baseEdgeToReactFlowEdge(edge, sourceNode, targetNode);
    });
    
    setLocalNodes(newNodes);
    setLocalEdges(newEdges);
  }, [nodesMap, edgesMap]);
  
  // Get resize handler
  const resizeNode = useGraphStore((state) => state.resizeNode);
  
  // Handle node changes (let React Flow manage during drag)
  const onNodesChange = useCallback((changes: NodeChange[]) => {
    // Track if we're interacting
    const hasDragOrResize = changes.some(
      (c) => c.type === 'position' || c.type === 'dimensions' || c.type === 'resize'
    );
    if (hasDragOrResize) {
      isInteractingRef.current = true;
      // Reset after a delay to allow sync
      setTimeout(() => {
        isInteractingRef.current = false;
      }, 200);
    }
    
    // Apply changes to local state immediately for smooth dragging
    setLocalNodes((nds) => applyNodeChanges(changes, nds));
    
    // Handle selection changes, resize, and position updates
    changes.forEach((change) => {
      if (change.type === 'select' && change.selected) {
        selectNode(change.id as NodeId, true);
      } else if (change.type === 'resize' && change.width && change.height) {
        // Handle node resize - preserve position
        const node = nodesMap.get(change.id as NodeId);
        if (node) {
          resizeNode(change.id as NodeId, {
            width: change.width,
            height: change.height,
          });
        }
      } else if (change.type === 'position' && change.position && change.dragging) {
        // Update position during active drag
        // React Flow provides relative position if node has parentId, absolute otherwise
        const updateNode = useGraphStore.getState().updateNode;
        const node = nodesMap.get(change.id as NodeId);
        if (node) {
          // Preserve the position as-is (React Flow handles relative/absolute)
          updateNode(change.id as NodeId, { position: change.position });
        }
      }
    });
  }, [selectNode, resizeNode, nodesMap]);
  
  // Sync positions back to store only when drag ends
  const onNodeDragStop = useCallback((event: React.MouseEvent, node: Node) => {
    isInteractingRef.current = false; // Mark interaction as complete
    
    const updateNode = useGraphStore.getState().updateNode;
    const allNodes = Array.from(nodesMap.values());
    const currentNode = nodesMap.get(node.id as NodeId);
    
    if (!currentNode) return;
    
    // React Flow gives us the position - if node has parentId, it's relative, otherwise absolute
    const reactFlowPosition = node.position;
    
    // Calculate absolute position for detection
    let absolutePosition = reactFlowPosition;
    if (currentNode.parentId) {
      const parent = nodesMap.get(currentNode.parentId);
      if (parent) {
        absolutePosition = {
          x: reactFlowPosition.x + parent.position.x,
          y: reactFlowPosition.y + parent.position.y,
        };
      }
    }
    
    // Check if dragged inside a parent node
    const containerTypes: ResourceType[] = ['aws-account', 'region', 'availability-zone', 'vpc', 'subnet'];
    const validParentChild: Record<ResourceType, ResourceType[]> = {
      'aws-account': ['region', 'availability-zone', 'vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'region': ['availability-zone', 'vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'availability-zone': ['vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'vpc': ['subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group', 'igw', 'nat', 'route-table', 'vpc-endpoint'],
      'subnet': ['ec2', 'rds', 'lambda', 's3', 'security-group'],
      'ec2': [],
      'rds': [],
      'lambda': [],
      's3': [],
      'security-group': [],
      'igw': [],
      'nat': [],
      'route-table': [],
      'vpc-endpoint': [],
      'transit-gateway': [],
      'vpc-peering': [],
      'vpn': [],
      'direct-connect': [],
      'elastic-ip': [],
      'network-switch': [],
      'network-router': [],
      'network-firewall': [],
      'network-load-balancer': [],
      'custom': [],
    };
    
    // Sort by z-index to check topmost first
    const sortedNodes = [...allNodes]
      .filter((n) => n.id !== node.id && containerTypes.includes(n.type))
      .sort((a, b) => b.zIndex - a.zIndex);
    
    let parentNode: BaseNode | undefined;
    
    // Check if node center is inside a potential parent (using absolute position)
    const nodeCenterX = absolutePosition.x + currentNode.dimensions.width / 2;
    const nodeCenterY = absolutePosition.y + currentNode.dimensions.height / 2;
    
    for (const n of sortedNodes) {
      // Check if this type can be a parent for the dragged type
      const allowedChildren = validParentChild[n.type] || [];
      if (!allowedChildren.includes(currentNode.type)) continue;
      
      const nodeLeft = n.position.x;
      const nodeRight = n.position.x + n.dimensions.width;
      const nodeTop = n.position.y;
      const nodeBottom = n.position.y + n.dimensions.height;
      
      // Check if node center is inside this potential parent
      if (
        nodeCenterX >= nodeLeft &&
        nodeCenterX <= nodeRight &&
        nodeCenterY >= nodeTop &&
        nodeCenterY <= nodeBottom
      ) {
        parentNode = n;
        break;
      }
    }
    
    // Update position and parentId - updateNode will handle position conversion
    if (parentNode && currentNode.parentId !== parentNode.id) {
      // Preserve parent dimensions
      const preservedDimensions = { ...parentNode.dimensions };
      
      // Calculate relative position for the new parent
      const relativePosition = {
        x: absolutePosition.x - parentNode.position.x,
        y: absolutePosition.y - parentNode.position.y,
      };
      
      // Set parentId and position - updateNode will handle conversion
      updateNode(node.id as NodeId, { 
        parentId: parentNode.id,
        position: relativePosition, // Pass relative position
      });
      
      // Ensure parent dimensions are preserved
      setTimeout(() => {
        const currentParent = nodesMap.get(parentNode!.id);
        if (currentParent && 
            (currentParent.dimensions.width !== preservedDimensions.width ||
             currentParent.dimensions.height !== preservedDimensions.height)) {
          updateNode(parentNode!.id, { dimensions: preservedDimensions });
        }
      }, 50);
    } else if (!parentNode && currentNode.parentId) {
      // Node was dragged outside its parent - remove parentId
      const currentParent = nodesMap.get(currentNode.parentId);
      if (currentParent) {
        // Convert relative position to absolute
        const absolutePos = {
          x: reactFlowPosition.x + currentParent.position.x,
          y: reactFlowPosition.y + currentParent.position.y,
        };
        
        // Preserve parent dimensions
        const preservedDimensions = { ...currentParent.dimensions };
        
        // Remove parentId and set absolute position
        updateNode(node.id as NodeId, { 
          parentId: undefined,
          position: absolutePos, // Pass absolute position
        });
        
        // Ensure parent dimensions are preserved
        setTimeout(() => {
          const parentAfter = nodesMap.get(currentParent.id);
          if (parentAfter && 
              (parentAfter.dimensions.width !== preservedDimensions.width ||
               parentAfter.dimensions.height !== preservedDimensions.height)) {
            updateNode(currentParent.id, { dimensions: preservedDimensions });
          }
        }, 50);
      }
    } else {
      // No parent change, just update position
      // If node has parentId, position is already relative, otherwise absolute
      updateNode(node.id as NodeId, { position: reactFlowPosition });
    }
  }, [nodesMap]);
  
  // Handle edge changes
  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    setLocalEdges((eds) => applyEdgeChanges(changes, eds));
    
    const selectEdge = useGraphStore.getState().selectEdge;
    const setInspectorEdge = useGraphStore.getState().setInspectorEdge;
    
    changes.forEach((change) => {
      if (change.type === 'remove') {
        removeEdge(change.id as EdgeId);
      } else if (change.type === 'select' && change.selected) {
        selectEdge(change.id as EdgeId, false);
        setInspectorEdge(change.id as EdgeId);
      }
    });
  }, [removeEdge]);
  
  // Handle new connections
  const onConnect = useCallback((connection: Connection) => {
    if (connection.source && connection.target) {
      const edgeId = addEdgeAction(
        connection.source as NodeId,
        connection.target as NodeId,
        'connects'
      );
      
      // If connecting via port handles, update edge metadata
      if (connection.sourceHandle || connection.targetHandle) {
        const updateEdge = useGraphStore.getState().updateEdge;
        const sourceNode = nodesMap.get(connection.source as NodeId);
        const targetNode = nodesMap.get(connection.target as NodeId);
        
        // Get port names from handles
        let sourcePort = '';
        let targetPort = '';
        
        if (connection.sourceHandle && sourceNode?.metadata?.ports) {
          const ports = sourceNode.metadata.ports as any[];
          const port = ports.find((p: any) => p.id === connection.sourceHandle);
          if (port) {
            sourcePort = port.interface || port.name;
          }
        }
        
        if (connection.targetHandle && targetNode?.metadata?.ports) {
          const ports = targetNode.metadata.ports as any[];
          const port = ports.find((p: any) => p.id === connection.targetHandle);
          if (port) {
            targetPort = port.interface || port.name;
          }
        }
        
        updateEdge(edgeId, {
          sourceHandle: connection.sourceHandle,
          targetHandle: connection.targetHandle,
          metadata: {
            ...useGraphStore.getState().graph.edges.get(edgeId)?.metadata,
            sourcePort: sourcePort || connection.sourceHandle || undefined,
            targetPort: targetPort || connection.targetHandle || undefined,
          },
        });
      }
    }
  }, [addEdgeAction, nodesMap]);
  
  // Handle node click
  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    const isMultiSelect = event.shiftKey || event.ctrlKey || event.metaKey;
    selectNode(node.id as NodeId, isMultiSelect);
    setInspectorNode(node.id as NodeId);
  }, [selectNode, setInspectorNode]);
  
  // Handle edge click
  const onEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
    const selectEdge = useGraphStore.getState().selectEdge;
    const setInspectorEdge = useGraphStore.getState().setInspectorEdge;
    selectEdge(edge.id as EdgeId, false);
    setInspectorEdge(edge.id as EdgeId);
  }, []);
  
  // Handle pane click (deselect)
  const onPaneClick = useCallback(() => {
    clearSelection();
  }, [clearSelection]);
  
  // Handle drop from palette
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);
  
  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    
    const type = event.dataTransfer.getData('application/reactflow');
    if (!type) return;
    
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    
    // Check if dropped inside a parent node
    const updateNode = useGraphStore.getState().updateNode;
    const allNodes = Array.from(nodesMap.values());
    
    // Find parent node that contains the drop position
    // Sort by z-index (higher z-index nodes are on top, check those first)
    const sortedNodes = [...allNodes].sort((a, b) => b.zIndex - a.zIndex);
    
    let parentNode: BaseNode | undefined;
    const containerTypes: ResourceType[] = ['aws-account', 'region', 'availability-zone', 'vpc', 'subnet'];
    
    // Define valid parent-child relationships
    const validParentChild: Record<ResourceType, ResourceType[]> = {
      'aws-account': ['region', 'availability-zone', 'vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'region': ['availability-zone', 'vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'availability-zone': ['vpc', 'subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group'],
      'vpc': ['subnet', 'ec2', 'rds', 'lambda', 's3', 'security-group', 'igw', 'nat', 'route-table', 'vpc-endpoint'],
      'subnet': ['ec2', 'rds', 'lambda', 's3', 'security-group'],
      'ec2': [],
      'rds': [],
      'lambda': [],
      's3': [],
      'security-group': [],
      'igw': [],
      'nat': [],
      'route-table': [],
      'vpc-endpoint': [],
      'transit-gateway': [],
      'vpc-peering': [],
      'vpn': [],
      'direct-connect': [],
      'elastic-ip': [],
      'network-switch': [],
      'network-router': [],
      'network-firewall': [],
      'network-load-balancer': [],
      'custom': [],
    };
    
    for (const node of sortedNodes) {
      // Only check container types
      if (!containerTypes.includes(node.type)) continue;
      
      // Check if this type can be a parent for the dropped type
      const allowedChildren = validParentChild[node.type] || [];
      if (!allowedChildren.includes(type as ResourceType)) continue;
      
      const nodeLeft = node.position.x;
      const nodeRight = node.position.x + node.dimensions.width;
      const nodeTop = node.position.y;
      const nodeBottom = node.position.y + node.dimensions.height;
      
      // Check if drop position is inside this node's bounds
      // Use a small margin to make it easier to drop inside
      const margin = 10;
      if (
        position.x >= nodeLeft + margin &&
        position.x <= nodeRight - margin &&
        position.y >= nodeTop + margin &&
        position.y <= nodeBottom - margin
      ) {
        parentNode = node;
        break; // Use the topmost (highest z-index) parent
      }
    }
    
    // Add the node - set parentId in properties if dropped inside a parent
    const nodeProperties: Partial<BaseNode> = parentNode 
      ? { parentId: parentNode.id }
      : {};
    
    const nodeId = addNode(type as any, position, nodeProperties);
    
    // If dropped inside a parent, preserve parent dimensions and child position
    if (parentNode) {
      // Preserve parent dimensions before setting parentId
      const preservedDimensions = { ...parentNode.dimensions };
      const preservedPosition = { ...position };
      
      // Mark as interacting to prevent sync from overwriting
      isInteractingRef.current = true;
      
      // Double-check parentId is set and position is preserved
      setTimeout(() => {
        const newNode = nodesMap.get(nodeId);
        if (newNode) {
          // Ensure parentId is set
          if (!newNode.parentId) {
            updateNode(nodeId, { 
              parentId: parentNode!.id,
              position: preservedPosition, // Preserve position
            });
          } else if (
            newNode.position.x !== preservedPosition.x ||
            newNode.position.y !== preservedPosition.y
          ) {
            // Position was changed, restore it
            updateNode(nodeId, { position: preservedPosition });
          }
        }
        
        // Ensure parent dimensions are preserved
        const currentParent = nodesMap.get(parentNode!.id);
        if (currentParent && 
            (currentParent.dimensions.width !== preservedDimensions.width ||
             currentParent.dimensions.height !== preservedDimensions.height)) {
          updateNode(parentNode!.id, { dimensions: preservedDimensions });
        }
        
        // Reset interaction flag
        setTimeout(() => {
          isInteractingRef.current = false;
        }, 100);
      }, 50);
    }
  }, [screenToFlowPosition, addNode, nodesMap]);
  
  // Handle viewport changes
  const onMoveEnd = useCallback((event: any, viewport: any) => {
    setViewport(viewport);
  }, [setViewport]);
  
  // Selection box handling
  const onSelectionChange = useCallback(({ nodes: selectedNodes }: { nodes: Node[] }) => {
    if (selectedNodes.length > 0) {
      selectNodes(selectedNodes.map((n) => n.id as NodeId));
    }
  }, [selectNodes]);
  
  return (
    <div ref={reactFlowWrapper} className="h-full w-full">
      <ReactFlow
        nodes={localNodes}
        edges={localEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={onNodeDragStop}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={onPaneClick}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onMoveEnd={onMoveEnd}
        onSelectionChange={onSelectionChange}
        fitView={false}
        snapToGrid={false}
        selectNodesOnDrag={false}
        selectionOnDrag
        panOnDrag={[1, 2]} // Middle mouse + right mouse
        selectionMode="partial"
        nodesDraggable={true}
        nodesConnectable={true}
        nodesFocusable={true}
        edgesFocusable={true}
        connectionLineStyle={{ stroke: '#8B5CF6', strokeWidth: 2 }}
        defaultEdgeOptions={{
          type: 'enhanced',
          style: { stroke: '#64748b', strokeWidth: 2 },
        }}
        nodeOrigin={[0, 0]}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#334155"
        />
        <Controls
          className="bg-slate-800 border-slate-700 rounded-lg"
          showZoom
          showFitView
          showInteractive={false}
        />
        <MiniMap
          className="bg-slate-800 border-slate-700 rounded-lg"
          nodeColor={(node) => {
            switch (node.type) {
              case 'vpc':
                return '#8B5CF6';
              case 'subnet':
                return '#A78BFA';
              case 'ec2':
              case 'lambda':
              case 'ecs':
              case 'eks':
                return '#F97316';
              case 'rds':
              case 'dynamodb':
              case 'elasticache':
                return '#3B82F6';
              case 's3':
                return '#22C55E';
              case 'security-group':
                return '#EF4444';
              case 'alb':
              case 'cloudfront':
              case 'api-gateway':
                return '#EC4899';
              default:
                return '#64748b';
            }
          }}
          maskColor="rgba(0, 0, 0, 0.7)"
          pannable
          zoomable
        />
        <Panel position="top-left" className="m-0">
          <Toolbar />
        </Panel>
      </ReactFlow>
    </div>
  );
}

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================

export default function App() {
  return (
    <div className="h-screen w-screen flex bg-slate-900 text-slate-100 overflow-hidden">
      <ReactFlowProvider>
        {/* Main Canvas Area */}
        <div className="flex-1 relative">
          <DiagramCanvas />
        </div>
        
        {/* Right Sidebar */}
        <Sidebar />
      </ReactFlowProvider>
    </div>
  );
}
