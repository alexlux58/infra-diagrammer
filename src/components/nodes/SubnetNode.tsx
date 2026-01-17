import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { Layers, Globe, Lock as LockIcon, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// SUBNET NODE COMPONENT (Container Node)
// ============================================================================

interface SubnetNodeData {
  label: string;
  resourceType: 'subnet';
  properties: {
    cidrBlock?: string;
    availabilityZone?: string;
    subnetType?: 'public' | 'private' | 'isolated';
    mapPublicIpOnLaunch?: boolean;
    availableIps?: number;
    usedIps?: string[];
    tags?: Record<string, string>;
  };
  metadata: Record<string, unknown>;
  locked: boolean;
}

export const SubnetNode = memo(({ data, selected }: NodeProps<SubnetNodeData>) => {
  const cidr = data.properties?.cidrBlock || '10.0.1.0/24';
  const az = data.properties?.availabilityZone || 'us-east-1a';
  const subnetType = data.properties?.subnetType || 'private';
  const usedIps = data.properties?.usedIps || [];
  
  const isPublic = subnetType === 'public';
  const isIsolated = subnetType === 'isolated';
  
  // Calculate available IPs from CIDR
  const cidrMatch = cidr.match(/\/(\d+)$/);
  const subnetBits = cidrMatch ? parseInt(cidrMatch[1]) : 24;
  const totalIps = Math.pow(2, 32 - subnetBits) - 5; // AWS reserves 5 IPs
  const availableIps = totalIps - usedIps.length;
  
  const getColors = () => {
    if (isPublic) return {
      bg: 'bg-green-500/5',
      border: 'border-green-500/50',
      header: 'bg-gradient-to-r from-green-900/80 to-green-800/60',
      headerBorder: 'border-green-500/30',
      text: 'text-green-300',
      badge: 'bg-green-500',
      handle: '!bg-green-400 !border-green-600',
      icon: 'text-green-400',
    };
    if (isIsolated) return {
      bg: 'bg-slate-500/5',
      border: 'border-slate-500/50',
      header: 'bg-gradient-to-r from-slate-900/80 to-slate-800/60',
      headerBorder: 'border-slate-500/30',
      text: 'text-slate-300',
      badge: 'bg-slate-500',
      handle: '!bg-slate-400 !border-slate-600',
      icon: 'text-slate-400',
    };
    return {
      bg: 'bg-indigo-500/5',
      border: 'border-indigo-500/50',
      header: 'bg-gradient-to-r from-indigo-900/80 to-indigo-800/60',
      headerBorder: 'border-indigo-500/30',
      text: 'text-indigo-300',
      badge: 'bg-indigo-500',
      handle: '!bg-indigo-400 !border-indigo-600',
      icon: 'text-indigo-400',
    };
  };
  
  const colors = getColors();
  
  return (
    <>
      {selected && !data.locked && (
        <NodeResizer 
          minWidth={180} 
          minHeight={120} 
          isVisible={selected}
          lineClassName={cn('!border-2', isPublic ? '!border-green-400' : '!border-indigo-400')}
          handleClassName={cn('!w-4 !h-4 !border-2 hover:!scale-125 !transition-transform', 
            isPublic ? '!bg-green-400 !border-green-600' : '!bg-indigo-400 !border-indigo-600')}
        />
      )}
      
      <div
        className={cn(
          'relative w-full h-full',
          'rounded-lg border-2 transition-all duration-200',
          colors.bg,
          colors.border,
          selected && 'ring-2 ring-white/50 ring-offset-2 ring-offset-slate-900',
          data.locked && 'opacity-70'
        )}
      >
        {/* Header */}
        <div className={cn(
          'absolute -top-px left-0 right-0 px-2.5 py-1.5 rounded-t-lg',
          'flex items-center gap-2 border-b',
          colors.headerBorder,
          colors.header,
          'backdrop-blur-sm'
        )}>
          <div className={cn('p-1 rounded', colors.badge)}>
            {isPublic ? (
              <Globe className="w-3 h-3 text-white" />
            ) : isIsolated ? (
              <Shield className="w-3 h-3 text-white" />
            ) : (
              <LockIcon className="w-3 h-3 text-white" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className={cn('text-[10px] font-bold uppercase tracking-wider', colors.text)}>
                SUBNET
              </span>
              <span className={cn(
                'text-[9px] uppercase px-1.5 py-0.5 rounded-full font-medium text-white',
                colors.badge
              )}>
                {subnetType}
              </span>
            </div>
          </div>
          {data.locked && <LockIcon className="w-3 h-3 text-slate-500" />}
        </div>
        
        {/* Info Section */}
        <div className="absolute top-10 left-0 right-0 px-2.5 space-y-1">
          <div className="text-xs font-medium text-slate-200 truncate">
            {data.label}
          </div>
          <div className="flex flex-wrap gap-1">
            <span className={cn(
              'text-[10px] font-mono px-1.5 py-0.5 rounded border',
              colors.bg, colors.border, colors.text
            )}>
              {cidr}
            </span>
            <span className="text-[10px] font-mono text-slate-500 px-1.5 py-0.5 bg-slate-800/50 rounded">
              {az}
            </span>
          </div>
          <div className="text-[9px] text-slate-500">
            {availableIps.toLocaleString()} IPs available
          </div>
        </div>
        
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Top}
          className={cn('!w-3 !h-3 !border-2 !-top-1.5', colors.handle)}
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className={cn('!w-3 !h-3 !border-2 !-bottom-1.5', colors.handle)}
        />
        <Handle
          type="target"
          position={Position.Left}
          id="left"
          className={cn('!w-3 !h-3 !border-2', colors.handle)}
        />
        <Handle
          type="source"
          position={Position.Right}
          id="right"
          className={cn('!w-3 !h-3 !border-2', colors.handle)}
        />
      </div>
    </>
  );
});

SubnetNode.displayName = 'SubnetNode';
