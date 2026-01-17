import React, { useState, useRef } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  LayoutGrid,
  Save,
  Download,
  Upload,
  Trash2,
  Copy,
  Clipboard,
  Lock,
  Unlock,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Play,
  Image,
  FileCode,
  ChevronDown,
  FileJson,
  Sparkles,
  AlignHorizontalDistributeCenter,
  AlignVerticalDistributeCenter,
  Layers,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { useReactFlow } from '@xyflow/react';
import { useGraphStore, useCanUndo, useCanRedo } from '@/core/store';
import { calculateLayout } from '@/core/layout';
import { exportToPng, exportToSvg, exportToTerraformHcl, exportToTerraformJson } from '@/core/export';
import { importTerraform } from '@/core/import';
import { NaturalLanguageInput } from '@/components/ai/NaturalLanguageInput';
import { cn } from '@/lib/utils';
import type { NodeId } from '@/types/graph';

// ============================================================================
// TOOLBAR BUTTON COMPONENT
// ============================================================================

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  variant?: 'default' | 'danger';
}

function ToolbarButton({ 
  icon, 
  label, 
  onClick, 
  disabled = false,
  active = false,
  variant = 'default'
}: ToolbarButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      className={cn(
        'p-2 rounded-lg transition-colors',
        'flex items-center justify-center',
        disabled && 'opacity-40 cursor-not-allowed',
        !disabled && variant === 'default' && 'hover:bg-slate-700 text-slate-300 hover:text-white',
        !disabled && variant === 'danger' && 'hover:bg-red-500/20 text-red-400 hover:text-red-300',
        active && 'bg-purple-500/20 text-purple-400'
      )}
    >
      {icon}
    </button>
  );
}

// ============================================================================
// TOOLBAR DIVIDER
// ============================================================================

function ToolbarDivider() {
  return <div className="w-px h-6 bg-slate-700 mx-1" />;
}

// ============================================================================
// EXPORT DROPDOWN COMPONENT
// ============================================================================

function ExportDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const graph = useGraphStore((state) => state.graph);
  
  // Handle PNG export
  const handleExportPng = async () => {
    setIsOpen(false);
    const viewport = document.querySelector('.react-flow__viewport');
    if (viewport) {
      try {
        await exportToPng(
          viewport as HTMLElement,
          graph.name.toLowerCase().replace(/\s+/g, '-')
        );
      } catch (error) {
        console.error('Failed to export PNG:', error);
        alert('Failed to export PNG. Please try again.');
      }
    }
  };
  
  // Handle SVG export
  const handleExportSvg = async () => {
    setIsOpen(false);
    const viewport = document.querySelector('.react-flow__viewport');
    if (viewport) {
      try {
        await exportToSvg(
          viewport as HTMLElement,
          graph.name.toLowerCase().replace(/\s+/g, '-')
        );
      } catch (error) {
        console.error('Failed to export SVG:', error);
        alert('Failed to export SVG. Please try again.');
      }
    }
  };
  
  // Handle Terraform HCL export
  const handleExportTerraform = () => {
    setIsOpen(false);
    try {
      const hcl = exportToTerraformHcl(graph);
      const blob = new Blob([hcl], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${graph.name.toLowerCase().replace(/\s+/g, '-')}.tf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export Terraform:', error);
      alert('Failed to export Terraform. Please try again.');
    }
  };
  
  // Handle Terraform JSON export
  const handleExportTerraformJson = () => {
    setIsOpen(false);
    try {
      const json = exportToTerraformJson(graph);
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${graph.name.toLowerCase().replace(/\s+/g, '-')}.tf.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export Terraform JSON:', error);
      alert('Failed to export Terraform JSON. Please try again.');
    }
  };
  
  // Handle JSON export
  const handleExportJson = () => {
    setIsOpen(false);
    const graphData = useGraphStore.getState().exportGraph();
    
    const exportData = {
      ...graphData,
      nodes: Array.from(graphData.nodes.entries()),
      edges: Array.from(graphData.edges.entries()),
      groups: Array.from(graphData.groups.entries()),
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${graphData.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'p-2 rounded-lg transition-colors flex items-center gap-1',
          'hover:bg-slate-700 text-slate-300 hover:text-white',
          isOpen && 'bg-slate-700'
        )}
        title="Export"
      >
        <Download className="w-4 h-4" />
        <ChevronDown className="w-3 h-3" />
      </button>
      
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute top-full left-0 mt-1 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 overflow-hidden">
            <div className="p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Images</div>
              <button
                onClick={handleExportPng}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <Image className="w-4 h-4 text-green-400" />
                Export as PNG
              </button>
              <button
                onClick={handleExportSvg}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <Image className="w-4 h-4 text-blue-400" />
                Export as SVG
              </button>
            </div>
            <div className="border-t border-slate-700 p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Terraform</div>
              <button
                onClick={handleExportTerraform}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <FileCode className="w-4 h-4 text-purple-400" />
                Export as HCL (.tf)
              </button>
              <button
                onClick={handleExportTerraformJson}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <FileJson className="w-4 h-4 text-orange-400" />
                Export as JSON (.tf.json)
              </button>
            </div>
            <div className="border-t border-slate-700 p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Data</div>
              <button
                onClick={handleExportJson}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <FileJson className="w-4 h-4 text-cyan-400" />
                Export Graph JSON
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// MAIN TOOLBAR COMPONENT
// ============================================================================

export function Toolbar() {
  // Get React Flow instance for zoom/viewport controls with error handling
  let rfZoomIn: (() => void) | null = null;
  let rfZoomOut: (() => void) | null = null;
  let rfFitView: ((options?: any) => void) | null = null;
  
  try {
    const reactFlowInstance = useReactFlow();
    rfZoomIn = reactFlowInstance.zoomIn;
    rfZoomOut = reactFlowInstance.zoomOut;
    rfFitView = reactFlowInstance.fitView;
  } catch (error) {
    console.warn('React Flow context not available:', error);
  }
  
  // Use primitive selectors only (stable - won't cause infinite loops)
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const selectionCount = useGraphStore((state) => state.selection.selectedNodeIds.size);
  
  // Actions - these are stable function references
  const undo = useGraphStore((state) => state.undo);
  const redo = useGraphStore((state) => state.redo);
  const deleteSelected = useGraphStore((state) => state.deleteSelected);
  const lockNode = useGraphStore((state) => state.lockNode);
  const moveNodes = useGraphStore((state) => state.moveNodes);
  const validate = useGraphStore((state) => state.validate);
  const bringToFront = useGraphStore((state) => state.bringToFront);
  const sendToBack = useGraphStore((state) => state.sendToBack);
  const bringForward = useGraphStore((state) => state.bringForward);
  const sendBackward = useGraphStore((state) => state.sendBackward);
  
  // Wrap React Flow functions with error handling
  const zoomIn = () => {
    if (rfZoomIn) {
      try {
        rfZoomIn();
      } catch (error) {
        console.error('Zoom in failed:', error);
      }
    } else {
      // Fallback: use store's zoom
      useGraphStore.getState().zoomIn();
    }
  };
  
  const zoomOut = () => {
    if (rfZoomOut) {
      try {
        rfZoomOut();
      } catch (error) {
        console.error('Zoom out failed:', error);
      }
    } else {
      // Fallback: use store's zoom
      useGraphStore.getState().zoomOut();
    }
  };
  
  const fitView = () => {
    if (rfFitView) {
      try {
        rfFitView({ padding: 0.2, duration: 300 });
      } catch (error) {
        console.error('Fit view failed:', error);
        // Fallback: use store's fitView
        useGraphStore.getState().fitView();
      }
    } else {
      // Fallback: use store's fitView
      useGraphStore.getState().fitView();
    }
  };
  
  // Helper to get selected nodes when needed (not reactive)
  const getSelectedNodes = () => {
    const state = useGraphStore.getState();
    return Array.from(state.selection.selectedNodeIds)
      .map((id) => state.graph.nodes.get(id))
      .filter(Boolean);
  };
  
  // Helper to get graph data when needed
  const getGraph = () => useGraphStore.getState().graph;
  
  // Handle auto-layout
  const handleAutoLayout = async () => {
    const graph = getGraph();
    const nodes = Array.from(graph.nodes.values());
    const edges = Array.from(graph.edges.values());
    const groups = Array.from(graph.groups.values());
    
    const result = await calculateLayout({
      nodes,
      edges,
      groups,
      config: graph.layoutConfig,
    });
    
    const updates = Array.from(result.nodePositions.entries()).map(([id, position]) => ({
      id,
      position,
    }));
    
    if (updates.length > 0) {
      moveNodes(updates);
    }
  };
  
  // Handle lock/unlock selected
  const handleToggleLock = () => {
    const nodes = getSelectedNodes();
    const allLocked = nodes.every((n) => n?.locked);
    nodes.forEach((node) => {
      if (node) lockNode(node.id, !allLocked);
    });
  };
  
  // Handle import
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        // Convert arrays back to Maps
        const graph = {
          ...data,
          nodes: new Map(data.nodes),
          edges: new Map(data.edges),
          groups: new Map(data.groups),
        };
        
        useGraphStore.getState().loadGraph(graph);
      } catch (error) {
        console.error('Failed to import graph:', error);
        alert('Failed to import file. Please check the format.');
      }
    };
    input.click();
  };
  
  const hasSelection = selectionCount > 0;
  // Check lock state only when needed (on click), not reactively
  const allSelectedLocked = false; // Will be computed dynamically in handlers
  
  return (
    <div className="flex items-center gap-1 bg-slate-800/95 backdrop-blur-sm rounded-xl px-2 py-1.5 shadow-xl border border-slate-700">
      {/* History */}
      <ToolbarButton
        icon={<Undo2 className="w-4 h-4" />}
        label="Undo (Ctrl+Z)"
        onClick={undo}
        disabled={!canUndo}
      />
      <ToolbarButton
        icon={<Redo2 className="w-4 h-4" />}
        label="Redo (Ctrl+Shift+Z)"
        onClick={redo}
        disabled={!canRedo}
      />
      
      <ToolbarDivider />
      
      {/* Zoom */}
      <ToolbarButton
        icon={<ZoomOut className="w-4 h-4" />}
        label="Zoom Out"
        onClick={zoomOut}
      />
      <ToolbarButton
        icon={<ZoomIn className="w-4 h-4" />}
        label="Zoom In"
        onClick={zoomIn}
      />
      <ToolbarButton
        icon={<Maximize2 className="w-4 h-4" />}
        label="Fit View"
        onClick={fitView}
      />
      
      <ToolbarDivider />
      
      {/* Layout */}
      <ToolbarButton
        icon={<LayoutGrid className="w-4 h-4" />}
        label="Auto Layout"
        onClick={handleAutoLayout}
      />
      
      <ToolbarDivider />
      
      {/* Selection Actions */}
      <ToolbarButton
        icon={allSelectedLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
        label={allSelectedLocked ? 'Unlock Selected' : 'Lock Selected'}
        onClick={handleToggleLock}
        disabled={!hasSelection}
      />
      <ToolbarButton
        icon={<Trash2 className="w-4 h-4" />}
        label="Delete Selected (Del)"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (hasSelection) {
            deleteSelected();
          }
        }}
        disabled={!hasSelection}
        variant="danger"
      />
      
      <ToolbarDivider />
      
      {/* Z-Index / Layering Controls */}
      {hasSelection && (
        <>
          <ZIndexDropdown 
            bringToFront={bringToFront}
            sendToBack={sendToBack}
            bringForward={bringForward}
            sendBackward={sendBackward}
          />
          <ToolbarDivider />
        </>
      )}
      
      {/* Validation */}
      <ToolbarButton
        icon={<Play className="w-4 h-4" />}
        label="Validate"
        onClick={validate}
      />
      
      <ToolbarDivider />
      
      {/* Alignment (when multiple nodes selected) */}
      {selectionCount > 1 && (
        <>
          <AlignmentDropdown />
          <ToolbarDivider />
        </>
      )}
      
      {/* AI */}
      <AIButton />
      
      <ToolbarDivider />
      
      {/* File Operations */}
      <ExportDropdown />
      <ImportDropdown />
    </div>
  );
}

// ============================================================================
// ALIGNMENT DROPDOWN
// ============================================================================

function AlignmentDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const alignSelectedNodes = useGraphStore((state) => state.alignSelectedNodes);
  const distributeSelectedNodes = useGraphStore((state) => state.distributeSelectedNodes);
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'p-2 rounded-lg transition-colors flex items-center gap-1',
          'hover:bg-slate-700 text-slate-300 hover:text-white',
          isOpen && 'bg-slate-700'
        )}
        title="Alignment"
      >
        <AlignCenter className="w-4 h-4" />
        <ChevronDown className="w-3 h-3" />
      </button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-40 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 overflow-hidden">
            <div className="p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Align</div>
              <button
                onClick={() => { alignSelectedNodes('left'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <AlignLeft className="w-4 h-4" /> Left
              </button>
              <button
                onClick={() => { alignSelectedNodes('center'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <AlignCenter className="w-4 h-4" /> Center
              </button>
              <button
                onClick={() => { alignSelectedNodes('right'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <AlignRight className="w-4 h-4" /> Right
              </button>
            </div>
            <div className="border-t border-slate-700 p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Distribute</div>
              <button
                onClick={() => { distributeSelectedNodes('horizontal'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <AlignHorizontalDistributeCenter className="w-4 h-4" /> Horizontal
              </button>
              <button
                onClick={() => { distributeSelectedNodes('vertical'); setIsOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <AlignVerticalDistributeCenter className="w-4 h-4" /> Vertical
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// Z-INDEX DROPDOWN
// ============================================================================

function ZIndexDropdown({
  bringToFront,
  sendToBack,
  bringForward,
  sendBackward,
}: {
  bringToFront: (id: NodeId) => void;
  sendToBack: (id: NodeId) => void;
  bringForward: (id: NodeId) => void;
  sendBackward: (id: NodeId) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedNodeIds = useGraphStore((state) => state.selection.selectedNodeIds);
  
  const handleAction = (action: (id: NodeId) => void) => {
    selectedNodeIds.forEach((id) => {
      action(id);
    });
    setIsOpen(false);
  };
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'p-2 rounded-lg transition-colors flex items-center gap-1',
          'hover:bg-slate-700 text-slate-300 hover:text-white',
          isOpen && 'bg-slate-700'
        )}
        title="Layer Order"
      >
        <Layers className="w-4 h-4" />
        <ChevronDown className="w-3 h-3" />
      </button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-1 w-44 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 overflow-hidden">
            <div className="p-1">
              <div className="px-2 py-1 text-xs font-medium text-slate-500 uppercase">Layer Order</div>
              <button
                onClick={() => handleAction(bringToFront)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <ArrowUp className="w-4 h-4 text-purple-400" />
                Bring to Front
              </button>
              <button
                onClick={() => handleAction(bringForward)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <ArrowUp className="w-4 h-4 text-blue-400" />
                Bring Forward
              </button>
              <button
                onClick={() => handleAction(sendBackward)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <ArrowDown className="w-4 h-4 text-orange-400" />
                Send Backward
              </button>
              <button
                onClick={() => handleAction(sendToBack)}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
              >
                <ArrowDown className="w-4 h-4 text-red-400" />
                Send to Back
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// IMPORT DROPDOWN
// ============================================================================

function ImportDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const loadGraph = useGraphStore((state) => state.loadGraph);
  const addNode = useGraphStore((state) => state.addNode);
  const addEdge = useGraphStore((state) => state.addEdge);
  
  const handleImportJson = () => {
    setIsOpen(false);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        const graph = {
          ...data,
          nodes: new Map(data.nodes),
          edges: new Map(data.edges),
          groups: new Map(data.groups),
        };
        
        loadGraph(graph);
      } catch (error) {
        console.error('Failed to import:', error);
        alert('Failed to import file.');
      }
    };
    input.click();
  };
  
  const handleImportTerraform = () => {
    setIsOpen(false);
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        const result = importTerraform(text);
        
        if (result.errors.length > 0) {
          alert(`Import errors:\n${result.errors.join('\n')}`);
          return;
        }
        
        // Add imported nodes and edges
        result.nodes.forEach((node) => {
          addNode(node.type, node.position, {
            label: node.label,
            properties: node.properties,
            metadata: node.metadata,
          });
        });
        
        if (result.warnings.length > 0) {
          console.warn('Import warnings:', result.warnings);
        }
        
        alert(`Imported ${result.nodes.length} resources successfully!`);
      } catch (error) {
        console.error('Failed to import Terraform:', error);
        alert('Failed to import Terraform file.');
      }
    };
    input.click();
  };
  
  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'p-2 rounded-lg transition-colors flex items-center gap-1',
          'hover:bg-slate-700 text-slate-300 hover:text-white',
          isOpen && 'bg-slate-700'
        )}
        title="Import"
      >
        <Upload className="w-4 h-4" />
        <ChevronDown className="w-3 h-3" />
      </button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full right-0 mt-1 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 overflow-hidden">
            <div className="p-1">
              <button
                onClick={handleImportJson}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <FileJson className="w-4 h-4 text-cyan-400" /> Graph JSON
              </button>
              <button
                onClick={handleImportTerraform}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded"
              >
                <FileCode className="w-4 h-4 text-purple-400" /> Terraform Plan/State
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// AI BUTTON
// ============================================================================

function AIButton() {
  const [showAI, setShowAI] = useState(false);
  
  return (
    <>
      <button
        onClick={() => setShowAI(!showAI)}
        className={cn(
          'p-2 rounded-lg transition-colors flex items-center gap-1',
          'hover:bg-purple-500/20 text-purple-400 hover:text-purple-300',
          showAI && 'bg-purple-500/20'
        )}
        title="AI Generate"
      >
        <Sparkles className="w-4 h-4" />
      </button>
      
      {showAI && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50">
          <NaturalLanguageInput onClose={() => setShowAI(false)} />
        </div>
      )}
    </>
  );
}
