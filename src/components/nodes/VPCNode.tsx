import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { Globe, Lock, Network } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// VPC NODE COMPONENT (Container Node)
// ============================================================================

interface VPCNodeData {
  label: string;
  resourceType: 'vpc';
  properties: {
    cidrBlock?: string;
    secondaryCidrs?: string[];
    enableDnsHostnames?: boolean;
    enableDnsSupport?: boolean;
    instanceTenancy?: 'default' | 'dedicated';
    tags?: Record<string, string>;
  };
  metadata: Record<string, unknown>;
  locked: boolean;
}

export const VPCNode = memo(({ data, selected }: NodeProps<VPCNodeData>) => {
  const cidr = data.properties?.cidrBlock || '10.0.0.0/16';
  const secondaryCidrs = data.properties?.secondaryCidrs || [];
  
  return (
    <>
      {selected && !data.locked && (
        <NodeResizer 
          minWidth={220} 
          minHeight={160} 
          isVisible={selected}
          lineClassName="!border-purple-400"
          handleClassName="!w-4 !h-4 !bg-purple-400 !border-2 !border-purple-600 hover:!scale-125 !transition-transform"
        />
      )}
      
      <div
        className={cn(
          'relative w-full h-full',
          'rounded-xl border-2 transition-all duration-200',
          'bg-purple-500/5 border-purple-500/50',
          selected && 'ring-2 ring-white/50 ring-offset-2 ring-offset-slate-900',
          data.locked && 'opacity-70'
        )}
      >
        {/* Header */}
        <div className={cn(
          'absolute -top-px left-0 right-0 px-3 py-2 rounded-t-xl',
          'flex items-center gap-2',
          'border-b border-purple-500/30',
          'bg-gradient-to-r from-purple-900/80 to-purple-800/60 backdrop-blur-sm'
        )}>
          <div className="p-1 rounded-md bg-purple-500">
            <Network className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">VPC</span>
            <span className="text-sm font-semibold text-slate-100 truncate">
              {data.label}
            </span>
          </div>
          {data.locked && <Lock className="w-3.5 h-3.5 text-slate-500" />}
        </div>
        
        {/* CIDR Badge */}
        <div className="absolute top-12 left-3 right-3">
          <div className="flex flex-wrap gap-1">
            <span className="text-[11px] text-purple-300 font-mono bg-purple-500/20 px-2 py-0.5 rounded-full border border-purple-500/30">
              {cidr}
            </span>
            {secondaryCidrs.map((sc, i) => (
              <span key={i} className="text-[11px] text-purple-400 font-mono bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                {sc}
              </span>
            ))}
          </div>
        </div>
        
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Top}
          className="!w-4 !h-4 !bg-purple-400 !border-2 !border-purple-600 !-top-2"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-4 !h-4 !bg-purple-400 !border-2 !border-purple-600 !-bottom-2"
        />
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className="!w-4 !h-4 !bg-purple-400 !border-2 !border-purple-600"
        />
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className="!w-4 !h-4 !bg-purple-400 !border-2 !border-purple-600"
        />
      </div>
    </>
  );
});

VPCNode.displayName = 'VPCNode';
