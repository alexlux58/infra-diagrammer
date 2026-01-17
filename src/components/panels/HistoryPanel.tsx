// ============================================================================
// VERSION HISTORY PANEL
// ============================================================================

import React, { useState } from 'react';
import {
  History,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  GitBranch,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { useGraphStore, type Version } from '@/core/store';
import { cn } from '@/lib/utils';

// ============================================================================
// VERSION ITEM COMPONENT
// ============================================================================

interface VersionItemProps {
  version: Version;
  isCurrent: boolean;
}

function VersionItem({ version, isCurrent }: VersionItemProps) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isConfirmingLoad, setIsConfirmingLoad] = useState(false);
  
  const loadVersion = useGraphStore((state) => state.loadVersion);
  const deleteVersion = useGraphStore((state) => state.deleteVersion);
  
  const nodeCount = version.snapshot.nodes.length;
  const edgeCount = version.snapshot.edges.length;
  
  const handleLoad = () => {
    if (isConfirmingLoad) {
      loadVersion(version.id);
      setIsConfirmingLoad(false);
    } else {
      setIsConfirmingLoad(true);
      setTimeout(() => setIsConfirmingLoad(false), 3000);
    }
  };
  
  const handleDelete = () => {
    if (isConfirmingDelete) {
      deleteVersion(version.id);
      setIsConfirmingDelete(false);
    } else {
      setIsConfirmingDelete(true);
      setTimeout(() => setIsConfirmingDelete(false), 3000);
    }
  };
  
  return (
    <div className={cn(
      'p-3 rounded-lg border transition-colors',
      isCurrent
        ? 'bg-purple-500/10 border-purple-500/50'
        : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <GitBranch className={cn(
            'w-4 h-4',
            isCurrent ? 'text-purple-400' : 'text-slate-500'
          )} />
          <span className={cn(
            'text-sm font-medium',
            isCurrent ? 'text-purple-200' : 'text-slate-300'
          )}>
            {version.name}
          </span>
          {isCurrent && (
            <span className="px-1.5 py-0.5 text-xs bg-purple-500/30 text-purple-300 rounded">
              Current
            </span>
          )}
        </div>
      </div>
      
      {/* Description */}
      {version.description && (
        <p className="text-xs text-slate-400 mb-2">{version.description}</p>
      )}
      
      {/* Metadata */}
      <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(version.timestamp).toLocaleString()}
        </div>
        <div>{nodeCount} nodes</div>
        <div>{edgeCount} edges</div>
      </div>
      
      {/* Actions */}
      <div className="flex items-center gap-2">
        {!isCurrent && (
          <button
            onClick={handleLoad}
            className={cn(
              'flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs rounded transition-colors',
              isConfirmingLoad
                ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/50'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            )}
          >
            {isConfirmingLoad ? (
              <>
                <AlertTriangle className="w-3 h-3" />
                Click to confirm
              </>
            ) : (
              <>
                <RotateCcw className="w-3 h-3" />
                Restore
              </>
            )}
          </button>
        )}
        <button
          onClick={handleDelete}
          className={cn(
            'px-2 py-1.5 text-xs rounded transition-colors',
            isConfirmingDelete
              ? 'bg-red-500/20 text-red-300 border border-red-500/50'
              : 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
          )}
        >
          {isConfirmingDelete ? (
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Confirm
            </span>
          ) : (
            <Trash2 className="w-3 h-3" />
          )}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN HISTORY PANEL
// ============================================================================

export function HistoryPanel() {
  const [newVersionName, setNewVersionName] = useState('');
  const [newVersionDesc, setNewVersionDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  const versions = useGraphStore((state) => state.versions);
  const currentVersionId = useGraphStore((state) => state.currentVersionId);
  const saveVersion = useGraphStore((state) => state.saveVersion);
  
  const handleSaveVersion = () => {
    if (newVersionName.trim()) {
      saveVersion(newVersionName.trim(), newVersionDesc.trim());
      setNewVersionName('');
      setNewVersionDesc('');
      setIsCreating(false);
    }
  };
  
  // Generate auto name
  const generateAutoName = () => {
    const now = new Date();
    return `Version ${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm font-semibold text-slate-200">Version History</h3>
            <span className="px-1.5 py-0.5 text-xs bg-slate-700 text-slate-400 rounded">
              {versions.length}
            </span>
          </div>
        </div>
        
        {/* Save Version */}
        {isCreating ? (
          <div className="space-y-2">
            <input
              type="text"
              value={newVersionName}
              onChange={(e) => setNewVersionName(e.target.value)}
              placeholder="Version name..."
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              autoFocus
            />
            <textarea
              value={newVersionDesc}
              onChange={(e) => setNewVersionDesc(e.target.value)}
              placeholder="Description (optional)..."
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
              rows={2}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveVersion}
                disabled={!newVersionName.trim()}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                Save
              </button>
              <button
                onClick={() => {
                  setIsCreating(false);
                  setNewVersionName('');
                  setNewVersionDesc('');
                }}
                className="px-3 py-2 text-slate-400 hover:text-slate-200 text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => {
              setNewVersionName(generateAutoName());
              setIsCreating(true);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Save Current Version
          </button>
        )}
      </div>
      
      {/* Versions List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {versions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-slate-500">
            <History className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No versions saved</p>
            <p className="text-xs text-slate-600 mt-1">
              Save a version to create a restore point
            </p>
          </div>
        ) : (
          versions
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .map((version) => (
              <VersionItem
                key={version.id}
                version={version}
                isCurrent={version.id === currentVersionId}
              />
            ))
        )}
      </div>
    </div>
  );
}
