// ============================================================================
// KEYBOARD SHORTCUTS HOOK
// ============================================================================

import { useEffect, useCallback } from 'react';
import { useGraphStore } from '@/core/store';
import { calculateLayout } from '@/core/layout';

/**
 * Custom hook for handling keyboard shortcuts
 */
export function useKeyboardShortcuts() {
  const undo = useGraphStore((state) => state.undo);
  const redo = useGraphStore((state) => state.redo);
  const selectAll = useGraphStore((state) => state.selectAll);
  const deleteSelected = useGraphStore((state) => state.deleteSelected);
  const clearSelection = useGraphStore((state) => state.clearSelection);
  const validate = useGraphStore((state) => state.validate);
  const moveNodes = useGraphStore((state) => state.moveNodes);
  const copySelected = useGraphStore((state) => state.copySelected);
  const pasteClipboard = useGraphStore((state) => state.pasteClipboard);
  const cutSelected = useGraphStore((state) => state.cutSelected);
  const duplicateSelected = useGraphStore((state) => state.duplicateSelected);
  const bringToFront = useGraphStore((state) => state.bringToFront);
  const sendToBack = useGraphStore((state) => state.sendToBack);
  const bringForward = useGraphStore((state) => state.bringForward);
  const sendBackward = useGraphStore((state) => state.sendBackward);
  const graph = useGraphStore((state) => state.graph);
  const selection = useGraphStore((state) => state.selection);

  // Handle auto-layout
  const handleAutoLayout = useCallback(async () => {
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
  }, [graph, moveNodes]);

  // Handle export
  const handleExport = useCallback(() => {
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
  }, []);

  // Keyboard event handler
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Check if we're in an input field
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const cmdOrCtrl = isMac ? event.metaKey : event.ctrlKey;

      // Undo: Ctrl/Cmd + Z
      if (cmdOrCtrl && !event.shiftKey && event.key === 'z') {
        event.preventDefault();
        undo();
        return;
      }

      // Redo: Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y
      if (cmdOrCtrl && event.shiftKey && event.key === 'z') {
        event.preventDefault();
        redo();
        return;
      }
      if (cmdOrCtrl && event.key === 'y') {
        event.preventDefault();
        redo();
        return;
      }

      // Select All: Ctrl/Cmd + A
      if (cmdOrCtrl && event.key === 'a') {
        event.preventDefault();
        selectAll();
        return;
      }

      // Copy: Ctrl/Cmd + C
      if (cmdOrCtrl && event.key === 'c') {
        if (selection.selectedNodeIds.size > 0) {
          event.preventDefault();
          copySelected();
        }
        return;
      }

      // Paste: Ctrl/Cmd + V
      if (cmdOrCtrl && !event.shiftKey && event.key === 'v') {
        event.preventDefault();
        pasteClipboard();
        return;
      }

      // Cut: Ctrl/Cmd + X
      if (cmdOrCtrl && event.key === 'x') {
        if (selection.selectedNodeIds.size > 0) {
          event.preventDefault();
          cutSelected();
        }
        return;
      }

      // Duplicate: Ctrl/Cmd + D
      if (cmdOrCtrl && event.key === 'd') {
        if (selection.selectedNodeIds.size > 0) {
          event.preventDefault();
          duplicateSelected();
        }
        return;
      }

      // Delete: Delete or Backspace
      if (!cmdOrCtrl && (event.key === 'Delete' || event.key === 'Backspace')) {
        // Only delete if we have selection and not in an input
        if (selection.selectedNodeIds.size > 0 || selection.selectedEdgeIds.size > 0) {
          event.preventDefault();
          deleteSelected();
        }
        return;
      }

      // Delete with Ctrl/Cmd: Ctrl/Cmd + Delete or Ctrl/Cmd + Backspace
      if (cmdOrCtrl && (event.key === 'Delete' || event.key === 'Backspace')) {
        event.preventDefault();
        // If nothing is selected but there are items in the graph, select all first
        const hasSelection = selection.selectedNodeIds.size > 0 || selection.selectedEdgeIds.size > 0;
        const hasItems = graph.nodes.size > 0 || graph.edges.size > 0;
        
        if (!hasSelection && hasItems) {
          // Select all first, then delete
          selectAll();
          // Use a small delay to ensure state update propagates
          setTimeout(() => {
            const currentState = useGraphStore.getState();
            if (currentState.selection.selectedNodeIds.size > 0 || currentState.selection.selectedEdgeIds.size > 0) {
              currentState.deleteSelected();
            }
          }, 10);
        } else if (hasSelection) {
          // Delete selected items
          deleteSelected();
        }
        return;
      }

      // Escape: Clear selection
      if (event.key === 'Escape') {
        event.preventDefault();
        clearSelection();
        return;
      }

      // Auto Layout: Ctrl/Cmd + L
      if (cmdOrCtrl && event.key === 'l') {
        event.preventDefault();
        handleAutoLayout();
        return;
      }

      // Validate: Ctrl/Cmd + Shift + V
      if (cmdOrCtrl && event.shiftKey && event.key === 'V') {
        event.preventDefault();
        validate();
        return;
      }

      // Save/Export: Ctrl/Cmd + S
      if (cmdOrCtrl && event.key === 's') {
        event.preventDefault();
        handleExport();
        return;
      }

      // Z-Index / Layering: Ctrl/Cmd + Shift + Arrow Keys
      if (cmdOrCtrl && event.shiftKey) {
        if (selection.selectedNodeIds.size > 0) {
          if (event.key === 'ArrowUp' && !event.altKey) {
            event.preventDefault();
            selection.selectedNodeIds.forEach((id) => bringForward(id));
            return;
          }
          if (event.key === 'ArrowDown' && !event.altKey) {
            event.preventDefault();
            selection.selectedNodeIds.forEach((id) => sendBackward(id));
            return;
          }
          if (event.key === 'ArrowUp' && event.altKey) {
            event.preventDefault();
            selection.selectedNodeIds.forEach((id) => bringToFront(id));
            return;
          }
          if (event.key === 'ArrowDown' && event.altKey) {
            event.preventDefault();
            selection.selectedNodeIds.forEach((id) => sendToBack(id));
            return;
          }
        }
      }
    },
    [
      undo,
      redo,
      selectAll,
      deleteSelected,
      clearSelection,
      validate,
      handleAutoLayout,
      handleExport,
      copySelected,
      pasteClipboard,
      cutSelected,
      duplicateSelected,
      bringToFront,
      sendToBack,
      bringForward,
      sendBackward,
      selection,
      graph,
    ]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
}

/**
 * Keyboard shortcuts reference
 */
export const KEYBOARD_SHORTCUTS = [
  { key: 'Ctrl/Cmd + Z', description: 'Undo' },
  { key: 'Ctrl/Cmd + Shift + Z', description: 'Redo' },
  { key: 'Ctrl/Cmd + A', description: 'Select All' },
  { key: 'Ctrl/Cmd + C', description: 'Copy' },
  { key: 'Ctrl/Cmd + V', description: 'Paste' },
  { key: 'Ctrl/Cmd + X', description: 'Cut' },
  { key: 'Ctrl/Cmd + D', description: 'Duplicate' },
  { key: 'Delete', description: 'Delete Selected' },
  { key: 'Ctrl/Cmd + Delete', description: 'Delete Selected (or All if none selected)' },
  { key: 'Escape', description: 'Clear Selection' },
  { key: 'Ctrl/Cmd + L', description: 'Auto Layout' },
  { key: 'Ctrl/Cmd + Shift + V', description: 'Validate' },
  { key: 'Ctrl/Cmd + S', description: 'Save/Export' },
  { key: 'Ctrl/Cmd + Shift + ↑', description: 'Bring Forward' },
  { key: 'Ctrl/Cmd + Shift + ↓', description: 'Send Backward' },
  { key: 'Ctrl/Cmd + Shift + Alt + ↑', description: 'Bring to Front' },
  { key: 'Ctrl/Cmd + Shift + Alt + ↓', description: 'Send to Back' },
];
