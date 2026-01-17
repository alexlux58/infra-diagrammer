import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { Building2, Globe2, MapPin, ChevronDown, ChevronRight, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// AWS ACCOUNT NODE
// ============================================================================

interface AccountNodeData {
  label: string;
  resourceType: 'aws-account';
  properties: {
    accountId?: string;
    accountAlias?: string;
    environment?: 'production' | 'staging' | 'development' | 'sandbox';
    organizationUnit?: string;
  };
  metadata: Record<string, unknown>;
  locked: boolean;
  collapsed?: boolean;
}

export const AccountNode = memo(({ data, selected }: NodeProps<AccountNodeData>) => {
  const environment = data.properties?.environment || 'production';
  
  const envColors: Record<string, { bg: string; border: string; badge: string }> = {
    production: { bg: 'bg-red-500/5', border: 'border-red-500/50', badge: 'bg-red-500' },
    staging: { bg: 'bg-yellow-500/5', border: 'border-yellow-500/50', badge: 'bg-yellow-500' },
    development: { bg: 'bg-green-500/5', border: 'border-green-500/50', badge: 'bg-green-500' },
    sandbox: { bg: 'bg-blue-500/5', border: 'border-blue-500/50', badge: 'bg-blue-500' },
  };
  
  const colors = envColors[environment] || envColors.production;
  
  return (
    <>
      {selected && !data.locked && (
        <NodeResizer 
          minWidth={300} 
          minHeight={200} 
          isVisible={selected}
          lineClassName="!border-red-400"
          handleClassName="!w-4 !h-4 !bg-red-400 !border-2 !border-red-600 hover:!scale-125 !transition-transform"
        />
      )}
      <div
        className={cn(
          'relative rounded-2xl border-2 transition-all duration-200',
          'min-w-[300px] min-h-[200px] w-full h-full',
          colors.bg,
          colors.border,
          selected && 'ring-2 ring-white/50 ring-offset-2 ring-offset-slate-900',
          data.locked && 'opacity-70'
        )}
      >
        {/* Header */}
        <div className={cn(
          'absolute -top-px left-0 right-0 px-4 py-2 rounded-t-2xl',
          'flex items-center gap-3 border-b',
          colors.border,
          'bg-gradient-to-r from-slate-900/90 to-slate-800/90 backdrop-blur-sm'
        )}>
          <div className={cn('p-1.5 rounded-lg', colors.badge)}>
            <Building2 className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100 truncate">
                {data.label}
              </span>
              <span className={cn(
                'px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider text-white',
                colors.badge
              )}>
                {environment}
              </span>
            </div>
            {data.properties?.accountId && (
              <span className="text-xs text-slate-400 font-mono">
                {data.properties.accountId}
              </span>
            )}
          </div>
          {data.locked && <Lock className="w-4 h-4 text-slate-500" />}
        </div>
        
        {/* Content Area */}
        <div className="pt-14 p-4 h-full" />
        
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Top}
          className="!w-4 !h-4 !bg-red-400 !border-2 !border-red-600 !-top-2"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-4 !h-4 !bg-red-400 !border-2 !border-red-600 !-bottom-2"
        />
      </div>
    </>
  );
});

AccountNode.displayName = 'AccountNode';

// ============================================================================
// REGION NODE
// ============================================================================

interface RegionNodeData {
  label: string;
  resourceType: 'region';
  properties: {
    regionCode?: string;
    regionName?: string;
    isEnabled?: boolean;
  };
  metadata: Record<string, unknown>;
  locked: boolean;
  collapsed?: boolean;
}

// AWS Region display names
const AWS_REGIONS: Record<string, string> = {
  'us-east-1': 'N. Virginia',
  'us-east-2': 'Ohio',
  'us-west-1': 'N. California',
  'us-west-2': 'Oregon',
  'eu-west-1': 'Ireland',
  'eu-west-2': 'London',
  'eu-west-3': 'Paris',
  'eu-central-1': 'Frankfurt',
  'eu-north-1': 'Stockholm',
  'ap-northeast-1': 'Tokyo',
  'ap-northeast-2': 'Seoul',
  'ap-southeast-1': 'Singapore',
  'ap-southeast-2': 'Sydney',
  'ap-south-1': 'Mumbai',
  'sa-east-1': 'São Paulo',
  'ca-central-1': 'Canada',
  'me-south-1': 'Bahrain',
  'af-south-1': 'Cape Town',
};

export const RegionNode = memo(({ data, selected }: NodeProps<RegionNodeData>) => {
  const regionCode = data.properties?.regionCode || 'us-east-1';
  const regionName = AWS_REGIONS[regionCode] || data.properties?.regionName || regionCode;
  
  return (
    <>
      {selected && !data.locked && (
        <NodeResizer 
          minWidth={280} 
          minHeight={180} 
          isVisible={selected}
          lineClassName="!border-emerald-400"
          handleClassName="!w-4 !h-4 !bg-emerald-400 !border-2 !border-emerald-600 hover:!scale-125 !transition-transform"
        />
      )}
      <div
        className={cn(
          'relative rounded-xl border-2 border-dashed transition-all duration-200',
          'min-w-[280px] min-h-[180px] w-full h-full',
          'bg-emerald-500/5 border-emerald-500/40',
          selected && 'ring-2 ring-white/50 ring-offset-2 ring-offset-slate-900',
          data.locked && 'opacity-70'
        )}
      >
        {/* Header */}
        <div className={cn(
          'absolute -top-px left-0 right-0 px-4 py-2 rounded-t-xl',
          'flex items-center gap-3 border-b border-dashed border-emerald-500/40',
          'bg-gradient-to-r from-slate-900/90 to-slate-800/90 backdrop-blur-sm'
        )}>
          <div className="p-1.5 rounded-lg bg-emerald-500">
            <Globe2 className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">
                {regionName}
              </span>
            </div>
            <span className="text-xs text-emerald-400 font-mono">{regionCode}</span>
          </div>
          {data.locked && <Lock className="w-4 h-4 text-slate-500" />}
        </div>
        
        {/* Content Area */}
        <div className="pt-14 p-4 h-full" />
        
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Top}
          className="!w-4 !h-4 !bg-emerald-400 !border-2 !border-emerald-600 !-top-2"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-4 !h-4 !bg-emerald-400 !border-2 !border-emerald-600 !-bottom-2"
        />
      </div>
    </>
  );
});

RegionNode.displayName = 'RegionNode';

// ============================================================================
// AVAILABILITY ZONE NODE
// ============================================================================

interface AZNodeData {
  label: string;
  resourceType: 'availability-zone';
  properties: {
    zoneName?: string;
    zoneId?: string;
    state?: 'available' | 'information' | 'impaired' | 'unavailable';
  };
  metadata: Record<string, unknown>;
  locked: boolean;
  collapsed?: boolean;
}

export const AvailabilityZoneNode = memo(({ data, selected }: NodeProps<AZNodeData>) => {
  const zoneName = data.properties?.zoneName || data.label;
  const state = data.properties?.state || 'available';
  
  const stateColors: Record<string, string> = {
    available: 'bg-green-500',
    information: 'bg-blue-500',
    impaired: 'bg-yellow-500',
    unavailable: 'bg-red-500',
  };
  
  return (
    <>
      {selected && !data.locked && (
        <NodeResizer 
          minWidth={250} 
          minHeight={150} 
          isVisible={selected}
          lineClassName="!border-cyan-400"
          handleClassName="!w-4 !h-4 !bg-cyan-400 !border-2 !border-cyan-600 hover:!scale-125 !transition-transform"
        />
      )}
      <div
        className={cn(
          'relative rounded-xl border-2 border-dotted transition-all duration-200',
          'min-w-[250px] min-h-[150px] w-full h-full',
          'bg-cyan-500/5 border-cyan-500/40',
          selected && 'ring-2 ring-white/50 ring-offset-2 ring-offset-slate-900',
          data.locked && 'opacity-70'
        )}
      >
        {/* Header */}
        <div className={cn(
          'absolute -top-px left-0 right-0 px-4 py-2 rounded-t-xl',
          'flex items-center gap-3 border-b border-dotted border-cyan-500/40',
          'bg-gradient-to-r from-slate-900/90 to-slate-800/90 backdrop-blur-sm'
        )}>
          <div className="p-1.5 rounded-lg bg-cyan-500">
            <MapPin className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-100">
                Availability Zone
              </span>
              <span className={cn(
                'w-2 h-2 rounded-full',
                stateColors[state]
              )} />
            </div>
            <span className="text-xs text-cyan-400 font-mono">{zoneName}</span>
          </div>
          {data.locked && <Lock className="w-4 h-4 text-slate-500" />}
        </div>
        
        {/* Content Area */}
        <div className="pt-14 p-4 h-full" />
        
        {/* Connection Handles */}
        <Handle
          type="target"
          position={Position.Top}
          className="!w-4 !h-4 !bg-cyan-400 !border-2 !border-cyan-600 !-top-2"
        />
        <Handle
          type="source"
          position={Position.Bottom}
          className="!w-4 !h-4 !bg-cyan-400 !border-2 !border-cyan-600 !-bottom-2"
        />
      </div>
    </>
  );
});

AvailabilityZoneNode.displayName = 'AvailabilityZoneNode';
