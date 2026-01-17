import React, { memo } from 'react';
import { Handle, Position, NodeProps, NodeResizer } from '@xyflow/react';
import { 
  Server, 
  Database, 
  Globe, 
  Shield, 
  Cloud, 
  Box, 
  HardDrive,
  Layers,
  Lock,
  Activity,
  Zap,
  MessageSquare,
  Bell,
  Building2,
  Globe2,
  MapPin,
  Network,
  Router,
  Loader,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ResourceType } from '@/types/graph';

// ============================================================================
// ICON MAPPING
// ============================================================================

const iconMap: Record<ResourceType, React.ComponentType<{ className?: string }>> = {
  // Organization
  'aws-account': Building2,
  'region': Globe2,
  'availability-zone': MapPin,
  // Networking
  vpc: Globe,
  subnet: Layers,
  igw: Globe,
  nat: Globe,
  'route-table': Layers,
  'vpc-endpoint': Globe,
  'transit-gateway': Globe,
  'vpc-peering': Globe,
  vpn: Lock,
  'direct-connect': Globe,
  'elastic-ip': Globe,
  // Generic Network Devices (will use NetworkDeviceNode, but keep for fallback)
  'network-switch': Network,
  'network-router': Router,
  'network-firewall': Shield,
  'network-load-balancer': Loader,
  
  // Compute
  ec2: Server,
  asg: Server,
  'launch-template': Server,
  lambda: Zap,
  ecs: Box,
  'ecs-service': Box,
  'ecs-task': Box,
  eks: Box,
  fargate: Box,
  batch: Box,
  lightsail: Server,
  
  // Database
  rds: Database,
  aurora: Database,
  dynamodb: Database,
  elasticache: Database,
  documentdb: Database,
  neptune: Database,
  redshift: Database,
  timestream: Database,
  
  // Storage
  s3: HardDrive,
  efs: HardDrive,
  fsx: HardDrive,
  ebs: HardDrive,
  glacier: HardDrive,
  backup: HardDrive,
  
  // Security
  'security-group': Shield,
  nacl: Shield,
  waf: Shield,
  kms: Lock,
  'secrets-manager': Lock,
  'iam-role': Lock,
  'iam-policy': Lock,
  certificate: Lock,
  
  // Load Balancing
  alb: Cloud,
  nlb: Cloud,
  clb: Cloud,
  'target-group': Cloud,
  cloudfront: Cloud,
  'api-gateway': Cloud,
  route53: Globe,
  
  // Monitoring
  cloudwatch: Activity,
  'cloudwatch-alarm': Bell,
  sns: Bell,
  sqs: MessageSquare,
  eventbridge: Activity,
  cloudtrail: Activity,
  
  // Integration
  'step-functions': Activity,
  msk: MessageSquare,
  kinesis: Activity,
  appsync: Cloud,
  
  // Analytics
  athena: Database,
  glue: Database,
  emr: Server,
  quicksight: Activity,
  
  // ML
  sagemaker: Server,
  bedrock: Server,
  comprehend: Server,
  rekognition: Server,
  
  // Custom
  custom: Box,
};

// ============================================================================
// COLOR MAPPING
// ============================================================================

const colorMap: Record<string, { bg: string; border: string; icon: string }> = {
  organization: {
    bg: 'bg-red-500/10',
    border: 'border-red-500',
    icon: 'text-red-400',
  },
  networking: {
    bg: 'bg-purple-500/10',
    border: 'border-purple-500',
    icon: 'text-purple-400',
  },
  compute: {
    bg: 'bg-orange-500/10',
    border: 'border-orange-500',
    icon: 'text-orange-400',
  },
  database: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500',
    icon: 'text-blue-400',
  },
  storage: {
    bg: 'bg-green-500/10',
    border: 'border-green-500',
    icon: 'text-green-400',
  },
  security: {
    bg: 'bg-red-500/10',
    border: 'border-red-500',
    icon: 'text-red-400',
  },
  loadbalancing: {
    bg: 'bg-pink-500/10',
    border: 'border-pink-500',
    icon: 'text-pink-400',
  },
  monitoring: {
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500',
    icon: 'text-cyan-400',
  },
  integration: {
    bg: 'bg-pink-500/10',
    border: 'border-pink-500',
    icon: 'text-pink-400',
  },
  analytics: {
    bg: 'bg-blue-500/10',
    border: 'border-blue-500',
    icon: 'text-blue-400',
  },
  ml: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500',
    icon: 'text-emerald-400',
  },
};

// Resource to category mapping
const categoryMap: Record<ResourceType, string> = {
  // Organization
  'aws-account': 'organization',
  'region': 'organization',
  'availability-zone': 'organization',
  // Networking
  vpc: 'networking',
  subnet: 'networking',
  igw: 'networking',
  nat: 'networking',
  'route-table': 'networking',
  'vpc-endpoint': 'networking',
  'transit-gateway': 'networking',
  'vpc-peering': 'networking',
  vpn: 'networking',
  'direct-connect': 'networking',
  'elastic-ip': 'networking',
  ec2: 'compute',
  asg: 'compute',
  'launch-template': 'compute',
  lambda: 'compute',
  ecs: 'compute',
  'ecs-service': 'compute',
  'ecs-task': 'compute',
  eks: 'compute',
  fargate: 'compute',
  batch: 'compute',
  lightsail: 'compute',
  rds: 'database',
  aurora: 'database',
  dynamodb: 'database',
  elasticache: 'database',
  documentdb: 'database',
  neptune: 'database',
  redshift: 'database',
  timestream: 'database',
  s3: 'storage',
  efs: 'storage',
  fsx: 'storage',
  ebs: 'storage',
  glacier: 'storage',
  backup: 'storage',
  'security-group': 'security',
  nacl: 'security',
  waf: 'security',
  kms: 'security',
  'secrets-manager': 'security',
  'iam-role': 'security',
  'iam-policy': 'security',
  certificate: 'security',
  alb: 'loadbalancing',
  nlb: 'loadbalancing',
  clb: 'loadbalancing',
  'target-group': 'loadbalancing',
  cloudfront: 'loadbalancing',
  'api-gateway': 'loadbalancing',
  route53: 'loadbalancing',
  cloudwatch: 'monitoring',
  'cloudwatch-alarm': 'monitoring',
  sns: 'monitoring',
  sqs: 'monitoring',
  eventbridge: 'monitoring',
  cloudtrail: 'monitoring',
  'step-functions': 'integration',
  msk: 'integration',
  kinesis: 'integration',
  appsync: 'integration',
  athena: 'analytics',
  glue: 'analytics',
  emr: 'analytics',
  quicksight: 'analytics',
  sagemaker: 'ml',
  bedrock: 'ml',
  comprehend: 'ml',
  rekognition: 'ml',
  custom: 'compute',
};

// ============================================================================
// CUSTOM NODE COMPONENT
// ============================================================================

interface CustomNodeData {
  label: string;
  resourceType: ResourceType;
  properties: Record<string, unknown>;
  metadata: Record<string, unknown>;
  locked: boolean;
}

export const CustomNode = memo(({ data, selected }: NodeProps<CustomNodeData>) => {
  const resourceType = data.resourceType || 'custom';
  const category = categoryMap[resourceType] || 'compute';
  const colors = colorMap[category];
  const Icon = iconMap[resourceType] || Box;
  
  // Extract IP addresses for compute resources
  const privateIp = data.properties?.privateIp as string | undefined;
  const publicIp = data.properties?.publicIp as string | undefined;
  const instanceType = data.properties?.instanceType as string | undefined;
  
  // Check if this is a compute resource that might have an IP
  const isCompute = ['ec2', 'ecs', 'eks', 'lambda', 'fargate'].includes(resourceType);
  
  return (
    <div
      className={cn(
        'relative flex flex-col items-center',
        'rounded-xl border-2 transition-all duration-200',
        'min-w-[90px] p-3 pb-4',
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
          minWidth={90}
          minHeight={90}
          lineClassName={cn('!border-2', colors.border.replace('border-', '!border-').replace('/10', ''))}
          handleClassName={cn(
            '!w-4 !h-4 !border-2 hover:!scale-125 !transition-transform',
            colors.border.replace('border-', '!bg-').replace('/10', ''),
            colors.border.replace('border-', '!border-').replace('/10', '')
          )}
        />
      )}
      {/* Connection Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          colors.border.replace('border-', '!bg-').replace('/10', ''),
          '!border-slate-700'
        )}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          colors.border.replace('border-', '!bg-').replace('/10', ''),
          '!border-slate-700'
        )}
      />
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          colors.border.replace('border-', '!bg-').replace('/10', ''),
          '!border-slate-700'
        )}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className={cn(
          '!w-3 !h-3 !border-2 hover:!scale-125 transition-transform',
          colors.border.replace('border-', '!bg-').replace('/10', ''),
          '!border-slate-700'
        )}
      />
      
      {/* Icon Container */}
      <div className={cn(
        'p-2 rounded-lg mb-2',
        colors.bg.replace('/10', '/20')
      )}>
        <Icon className={cn('w-7 h-7', colors.icon)} />
      </div>
      
      {/* Label */}
      <div className="text-xs font-semibold text-slate-100 text-center truncate max-w-full px-1 mb-1">
        {data.label}
      </div>
      
      {/* Instance Type for EC2 */}
      {instanceType && resourceType === 'ec2' && (
        <div className="text-[10px] text-slate-400 font-mono mb-1">
          {instanceType}
        </div>
      )}
      
      {/* IP Addresses for Compute Resources - More Prominent */}
      {isCompute && (privateIp || publicIp) && (
        <div className="flex flex-col items-center gap-1 mt-1.5">
          {privateIp && (
            <div className="flex items-center gap-1 px-2.5 py-1 bg-slate-800/90 rounded-md border border-indigo-500/30 text-[10px] font-mono shadow-sm">
              <span className="text-slate-400">IP:</span>
              <span className="text-indigo-300 font-semibold">{privateIp}</span>
            </div>
          )}
          {publicIp && (
            <div className="flex items-center gap-1 px-2.5 py-1 bg-slate-800/90 rounded-md border border-green-500/30 text-[10px] font-mono shadow-sm">
              <span className="text-slate-400">Public:</span>
              <span className="text-green-300 font-semibold">{publicIp}</span>
            </div>
          )}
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
          {resourceType.replace(/-/g, ' ')}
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

CustomNode.displayName = 'CustomNode';
