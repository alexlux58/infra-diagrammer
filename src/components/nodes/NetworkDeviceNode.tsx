import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { 
  Network, 
  Router, 
  Shield, 
  Loader,
  Lock,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ResourceType, NetworkPort } from '@/types/graph';

// ============================================================================
// NETWORK DEVICE NODE COMPONENT
// ============================================================================

interface NetworkDeviceNodeData {
  label: string;
  resourceType: ResourceType;
  properties: Record<string, unknown>;
  metadata: {
    hostname?: string;
    brand?: string;
    model?: string;
    ports?: NetworkPort[];
    managementIp?: string;
    [key: string]: unknown;
  };
  locked: boolean;
}

const deviceIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  'network-switch': Network,
  'network-router': Router,
  'network-firewall': Shield,
  'network-load-balancer': Loader,
};

const deviceColorMap: Record<string, { bg: string; border: string; icon: string }> = {
  'network-switch': {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500',
    icon: 'text-blue-400',
  },
  'network-router': {
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500',
    icon: 'text-cyan-400',
  },
  'network-firewall': {
    bg: 'bg-red-500/10',
    border: 'border-red-500',
    icon: 'text-red-400',
  },
  'network-load-balancer': {
    bg: 'bg-purple-500/10',
    border: 'border-purple-500',
    icon: 'text-purple-400',
  },
};

export const NetworkDeviceNode = memo(({ data, selected }: NodeProps<NetworkDeviceNodeData>) => {
  const resourceType = data.resourceType;
  const colors = deviceColorMap[resourceType] || deviceColorMap['network-switch'];
  const Icon = deviceIconMap[resourceType] || Network;
  
  const hostname = data.metadata?.hostname;
  const brand = data.metadata?.brand;
  const model = data.metadata?.model;
  const ports = data.metadata?.ports || [];
  const managementIp = data.metadata?.managementIp;
  
  // Show ports on the sides of the device
  const leftPorts = ports.filter((_, idx) => idx % 2 === 0).slice(0, 4);
  const rightPorts = ports.filter((_, idx) => idx % 2 === 1).slice(0, 4);
  
  return (
    <div
      className={cn(
        'relative flex flex-col items-center',
        'rounded-xl border-2 transition-all duration-200',
        'min-w-[140px] p-3 pb-4',
        colors.bg,
        colors.border,
        selected && 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 shadow-lg shadow-white/10',
        data.locked && 'opacity-70'
      )}
      style={{ width: '100%', height: '100%' }}
    >
      {/* Node Resizer - only show when selected and not locked */}
      {selected && !data.locked && (
        <NodeResizer
          color={colors.border.replace('border-', '').replace('/10', '')}
          isVisible={selected}
          minWidth={140}
          minHeight={120}
          lineClassName={cn('!border-2', colors.border.replace('border-', '!border-').replace('/10', ''))}
          handleClassName={cn(
            '!w-4 !h-4 !border-2 hover:!scale-125 !transition-transform',
            colors.border.replace('border-', '!bg-').replace('/10', ''),
            colors.border.replace('border-', '!border-').replace('/10', '')
          )}
        />
      )}
      {/* Connection Handles - Top and Bottom */}
      <Handle
        type="target"
        position={Position.Top}
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          '!bg-blue-500 !border-slate-700'
        )}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          '!bg-blue-500 !border-slate-700'
        )}
      />
      
      {/* Port Handles on Left Side */}
      {leftPorts.map((port, idx) => (
        <Handle
          key={`left-${port.id}`}
          type="target"
          position={Position.Left}
          id={port.id}
          className={cn(
            '!w-2.5 !h-2.5 !border-2 hover:!scale-125 transition-transform',
            port.status === 'up' ? '!bg-green-500' : '!bg-gray-500',
            '!border-slate-700'
          )}
          style={{
            top: `${20 + idx * 15}%`,
          }}
          title={`${port.name} (${port.interface})`}
        />
      ))}
      
      {/* Port Handles on Right Side */}
      {rightPorts.map((port, idx) => (
        <Handle
          key={`right-${port.id}`}
          type="source"
          position={Position.Right}
          id={port.id}
          className={cn(
            '!w-2.5 !h-2.5 !border-2 hover:!scale-125 transition-transform',
            port.status === 'up' ? '!bg-green-500' : '!bg-gray-500',
            '!border-slate-700'
          )}
          style={{
            top: `${20 + idx * 15}%`,
          }}
          title={`${port.name} (${port.interface})`}
        />
      ))}
      
      {/* Icon Container */}
      <div className={cn(
        'p-2 rounded-lg mb-2',
        colors.bg.replace('/10', '/20')
      )}>
        <Icon className={cn('w-8 h-8', colors.icon)} />
      </div>
      
      {/* Hostname or Label */}
      <div className="text-xs font-semibold text-slate-100 text-center truncate max-w-full px-1 mb-1">
        {hostname || data.label}
      </div>
      
      {/* Brand and Model */}
      {(brand || model) && (
        <div className="text-[10px] text-slate-400 font-mono mb-1">
          {brand && <span>{brand}</span>}
          {brand && model && <span> </span>}
          {model && <span>{model}</span>}
        </div>
      )}
      
      {/* Management IP - More Prominent */}
      {managementIp && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800/90 rounded-md border border-cyan-500/30 text-[10px] font-mono mb-1.5 shadow-sm">
          <Settings className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-cyan-300 font-semibold">{managementIp}</span>
        </div>
      )}
      
      {/* Port IPs - Show active port IPs */}
      {ports.length > 0 && ports.some(p => p.ipAddress && p.status === 'up') && (
        <div className="flex flex-col items-center gap-0.5 mt-1">
          {ports.filter(p => p.ipAddress && p.status === 'up').slice(0, 2).map((port) => (
            <div key={port.id} className="flex items-center gap-1 px-2 py-0.5 bg-slate-800/80 rounded text-[9px] font-mono">
              <span className="text-slate-500">{port.interface}:</span>
              <span className="text-blue-300">{port.ipAddress}</span>
            </div>
          ))}
        </div>
      )}
      
      {/* Port Count Badge */}
      {ports.length > 0 && (
        <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-slate-900/80 rounded text-[9px] text-slate-400">
          {ports.length} port{ports.length !== 1 ? 's' : ''}
        </div>
      )}
      
      {/* Resource Type Badge */}
      <div className={cn(
        'absolute -bottom-2.5 left-1/2 -translate-x-1/2',
        'px-2 py-0.5 rounded-full border',
        'bg-slate-900',
        colors.border
      )}>
        <span className={cn('text-[9px] uppercase tracking-wider font-medium', colors.icon)}>
          {resourceType.replace(/network-?/g, '').replace(/-/g, ' ')}
        </span>
      </div>
      
      {/* Lock Indicator */}
      {data.locked && (
        <div className="absolute top-1 right-1 p-0.5 bg-slate-900/80 rounded">
          <Lock className="w-3 h-3 text-slate-500" />
        </div>
      )}
    </div>
  );
});

NetworkDeviceNode.displayName = 'NetworkDeviceNode';
