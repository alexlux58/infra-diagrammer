import React, { useState, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Globe,
  Layers,
  Network,
  Server,
  Database,
  Shield,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { useGraphStore } from '@/core/store';
import { calculateLayout } from '@/core/layout';
import { generateSubnetCidrs, parseCidr } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { ResourceType, NodeId, Position } from '@/types/graph';

// ============================================================================
// WIZARD TYPES
// ============================================================================

interface WizardConfig {
  // Step 1: Region & VPC
  region: string;
  vpcName: string;
  vpcCidr: string;
  
  // Step 2: Availability Zones
  azCount: number;
  azs: string[];
  
  // Step 3: Subnet Design
  publicSubnetsPerAz: number;
  privateSubnetsPerAz: number;
  subnetCidrPrefix: number;
  
  // Step 4: Gateways
  includeIgw: boolean;
  natStrategy: 'per-az' | 'single' | 'none';
  
  // Step 5: Compute
  includeBastion: boolean;
  includeAlb: boolean;
  ec2Count: number;
  
  // Step 6: Database
  includeRds: boolean;
  rdsMultiAz: boolean;
  includeElasticache: boolean;
}

const DEFAULT_CONFIG: WizardConfig = {
  region: 'us-east-1',
  vpcName: 'Main VPC',
  vpcCidr: '10.0.0.0/16',
  azCount: 2,
  azs: ['us-east-1a', 'us-east-1b'],
  publicSubnetsPerAz: 1,
  privateSubnetsPerAz: 1,
  subnetCidrPrefix: 24,
  includeIgw: true,
  natStrategy: 'per-az',
  includeBastion: false,
  includeAlb: true,
  ec2Count: 2,
  includeRds: true,
  rdsMultiAz: true,
  includeElasticache: false,
};

const AWS_REGIONS = [
  { value: 'us-east-1', label: 'US East (N. Virginia)' },
  { value: 'us-east-2', label: 'US East (Ohio)' },
  { value: 'us-west-1', label: 'US West (N. California)' },
  { value: 'us-west-2', label: 'US West (Oregon)' },
  { value: 'eu-west-1', label: 'EU (Ireland)' },
  { value: 'eu-central-1', label: 'EU (Frankfurt)' },
  { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
  { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
];

// ============================================================================
// STEP COMPONENTS
// ============================================================================

interface StepProps {
  config: WizardConfig;
  onChange: (updates: Partial<WizardConfig>) => void;
}

function StepRegionVpc({ config, onChange }: StepProps) {
  const cidrInfo = parseCidr(config.vpcCidr);
  
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          AWS Region
        </label>
        <select
          value={config.region}
          onChange={(e) => {
            const region = e.target.value;
            const azs = [1, 2, 3].slice(0, config.azCount).map(
              (i) => `${region}${String.fromCharCode(96 + i)}`
            );
            onChange({ region, azs });
          }}
          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          {AWS_REGIONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          VPC Name
        </label>
        <input
          type="text"
          value={config.vpcName}
          onChange={(e) => onChange({ vpcName: e.target.value })}
          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
          placeholder="Enter VPC name"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          VPC CIDR Block
        </label>
        <input
          type="text"
          value={config.vpcCidr}
          onChange={(e) => onChange({ vpcCidr: e.target.value })}
          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
          placeholder="10.0.0.0/16"
        />
        {cidrInfo && (
          <div className="mt-2 p-3 bg-slate-800/50 rounded-lg text-xs text-slate-400">
            <div className="grid grid-cols-2 gap-2">
              <div>Network: <span className="text-slate-300 font-mono">{cidrInfo.network}</span></div>
              <div>Usable IPs: <span className="text-slate-300">{cidrInfo.usableHosts.toLocaleString()}</span></div>
              <div>First: <span className="text-slate-300 font-mono">{cidrInfo.firstHost}</span></div>
              <div>Last: <span className="text-slate-300 font-mono">{cidrInfo.lastHost}</span></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StepAvailabilityZones({ config, onChange }: StepProps) {
  const handleAzCountChange = (count: number) => {
    const azs = Array.from({ length: count }, (_, i) => 
      `${config.region}${String.fromCharCode(97 + i)}`
    );
    onChange({ azCount: count, azs });
  };
  
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Number of Availability Zones
        </label>
        <div className="flex gap-2">
          {[1, 2, 3].map((count) => (
            <button
              key={count}
              onClick={() => handleAzCountChange(count)}
              className={cn(
                'flex-1 py-3 rounded-lg border-2 transition-colors text-sm font-medium',
                config.azCount === count
                  ? 'bg-purple-500/20 border-purple-500 text-purple-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
              )}
            >
              {count} AZ{count > 1 ? 's' : ''}
            </button>
          ))}
        </div>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Selected Availability Zones
        </label>
        <div className="space-y-2">
          {config.azs.map((az, i) => (
            <div
              key={i}
              className="flex items-center gap-2 px-3 py-2 bg-slate-800 rounded-lg"
            >
              <Globe className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-slate-300 font-mono">{az}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-blue-300">
            Using multiple AZs provides high availability. For production workloads,
            we recommend at least 2 AZs.
          </p>
        </div>
      </div>
    </div>
  );
}

function StepSubnetDesign({ config, onChange }: StepProps) {
  const totalSubnets = (config.publicSubnetsPerAz + config.privateSubnetsPerAz) * config.azCount;
  const cidrInfo = parseCidr(config.vpcCidr);
  const maxSubnets = cidrInfo ? Math.pow(2, config.subnetCidrPrefix - cidrInfo.prefix) : 0;
  
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Public Subnets per AZ
        </label>
        <div className="flex gap-2">
          {[0, 1, 2].map((count) => (
            <button
              key={count}
              onClick={() => onChange({ publicSubnetsPerAz: count })}
              className={cn(
                'flex-1 py-2 rounded-lg border-2 transition-colors text-sm font-medium',
                config.publicSubnetsPerAz === count
                  ? 'bg-green-500/20 border-green-500 text-green-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
              )}
            >
              {count}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Public subnets have direct internet access via Internet Gateway
        </p>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Private Subnets per AZ
        </label>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((count) => (
            <button
              key={count}
              onClick={() => onChange({ privateSubnetsPerAz: count })}
              className={cn(
                'flex-1 py-2 rounded-lg border-2 transition-colors text-sm font-medium',
                config.privateSubnetsPerAz === count
                  ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
              )}
            >
              {count}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Private subnets require NAT Gateway for outbound internet access
        </p>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Subnet CIDR Prefix
        </label>
        <select
          value={config.subnetCidrPrefix}
          onChange={(e) => onChange({ subnetCidrPrefix: Number(e.target.value) })}
          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value={20}>/20 (4,094 IPs per subnet)</option>
          <option value={22}>/22 (1,022 IPs per subnet)</option>
          <option value={24}>/24 (254 IPs per subnet)</option>
          <option value={26}>/26 (62 IPs per subnet)</option>
          <option value={28}>/28 (14 IPs per subnet)</option>
        </select>
      </div>
      
      <div className="p-3 bg-slate-800/50 rounded-lg">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Total Subnets:</span>
          <span className={cn(
            'font-medium',
            totalSubnets > maxSubnets ? 'text-red-400' : 'text-slate-200'
          )}>
            {totalSubnets} / {maxSubnets} available
          </span>
        </div>
      </div>
    </div>
  );
}

function StepGateways({ config, onChange }: StepProps) {
  const hasPublicSubnets = config.publicSubnetsPerAz > 0;
  const hasPrivateSubnets = config.privateSubnetsPerAz > 0;
  
  return (
    <div className="space-y-6">
      <div>
        <label className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-300">Internet Gateway</span>
            <p className="text-xs text-slate-500">Required for public subnets</p>
          </div>
          <button
            onClick={() => onChange({ includeIgw: !config.includeIgw })}
            disabled={hasPublicSubnets}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              config.includeIgw ? 'bg-purple-500' : 'bg-slate-700',
              hasPublicSubnets && 'opacity-50 cursor-not-allowed'
            )}
          >
            <span
              className={cn(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                config.includeIgw ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </label>
      </div>
      
      {hasPrivateSubnets && (
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            NAT Gateway Strategy
          </label>
          <div className="space-y-2">
            <button
              onClick={() => onChange({ natStrategy: 'per-az' })}
              className={cn(
                'w-full p-3 rounded-lg border-2 text-left transition-colors',
                config.natStrategy === 'per-az'
                  ? 'bg-purple-500/20 border-purple-500'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-600'
              )}
            >
              <div className="text-sm font-medium text-slate-200">NAT per AZ</div>
              <p className="text-xs text-slate-400 mt-1">
                High availability, higher cost (~$45/month per NAT)
              </p>
            </button>
            <button
              onClick={() => onChange({ natStrategy: 'single' })}
              className={cn(
                'w-full p-3 rounded-lg border-2 text-left transition-colors',
                config.natStrategy === 'single'
                  ? 'bg-purple-500/20 border-purple-500'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-600'
              )}
            >
              <div className="text-sm font-medium text-slate-200">Single NAT</div>
              <p className="text-xs text-slate-400 mt-1">
                Cost-effective, single point of failure
              </p>
            </button>
            <button
              onClick={() => onChange({ natStrategy: 'none' })}
              className={cn(
                'w-full p-3 rounded-lg border-2 text-left transition-colors',
                config.natStrategy === 'none'
                  ? 'bg-purple-500/20 border-purple-500'
                  : 'bg-slate-800 border-slate-700 hover:border-slate-600'
              )}
            >
              <div className="text-sm font-medium text-slate-200">No NAT</div>
              <p className="text-xs text-slate-400 mt-1">
                Private subnets won't have outbound internet access
              </p>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepCompute({ config, onChange }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <label className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-300">Application Load Balancer</span>
            <p className="text-xs text-slate-500">Distribute traffic across instances</p>
          </div>
          <button
            onClick={() => onChange({ includeAlb: !config.includeAlb })}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              config.includeAlb ? 'bg-purple-500' : 'bg-slate-700'
            )}
          >
            <span
              className={cn(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                config.includeAlb ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </label>
      </div>
      
      <div>
        <label className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-300">Bastion Host</span>
            <p className="text-xs text-slate-500">SSH jump server in public subnet</p>
          </div>
          <button
            onClick={() => onChange({ includeBastion: !config.includeBastion })}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              config.includeBastion ? 'bg-purple-500' : 'bg-slate-700'
            )}
          >
            <span
              className={cn(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                config.includeBastion ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </label>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          EC2 Instances (in private subnets)
        </label>
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4].map((count) => (
            <button
              key={count}
              onClick={() => onChange({ ec2Count: count })}
              className={cn(
                'flex-1 py-2 rounded-lg border-2 transition-colors text-sm font-medium',
                config.ec2Count === count
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
              )}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepDatabase({ config, onChange }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <label className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-300">RDS Database</span>
            <p className="text-xs text-slate-500">Managed relational database</p>
          </div>
          <button
            onClick={() => onChange({ includeRds: !config.includeRds })}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              config.includeRds ? 'bg-purple-500' : 'bg-slate-700'
            )}
          >
            <span
              className={cn(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                config.includeRds ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </label>
        
        {config.includeRds && (
          <div className="mt-3 ml-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={config.rdsMultiAz}
                onChange={(e) => onChange({ rdsMultiAz: e.target.checked })}
                className="w-4 h-4 rounded bg-slate-800 border-slate-700 text-purple-500 focus:ring-purple-500"
              />
              <span className="text-sm text-slate-400">Multi-AZ deployment</span>
            </label>
          </div>
        )}
      </div>
      
      <div>
        <label className="flex items-center justify-between">
          <div>
            <span className="text-sm font-medium text-slate-300">ElastiCache</span>
            <p className="text-xs text-slate-500">In-memory caching (Redis/Memcached)</p>
          </div>
          <button
            onClick={() => onChange({ includeElasticache: !config.includeElasticache })}
            className={cn(
              'relative w-12 h-6 rounded-full transition-colors',
              config.includeElasticache ? 'bg-purple-500' : 'bg-slate-700'
            )}
          >
            <span
              className={cn(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                config.includeElasticache ? 'left-7' : 'left-1'
              )}
            />
          </button>
        </label>
      </div>
    </div>
  );
}

function StepReview({ config }: { config: WizardConfig }) {
  const totalSubnets = (config.publicSubnetsPerAz + config.privateSubnetsPerAz) * config.azCount;
  const natCount = config.natStrategy === 'per-az' ? config.azCount : config.natStrategy === 'single' ? 1 : 0;
  
  const resources = [
    { label: 'VPC', count: 1, icon: Globe },
    { label: 'Subnets', count: totalSubnets, icon: Layers },
    config.includeIgw && { label: 'Internet Gateway', count: 1, icon: Network },
    natCount > 0 && { label: 'NAT Gateways', count: natCount, icon: Network },
    config.includeAlb && { label: 'Load Balancer', count: 1, icon: Server },
    config.includeBastion && { label: 'Bastion Host', count: 1, icon: Server },
    config.ec2Count > 0 && { label: 'EC2 Instances', count: config.ec2Count, icon: Server },
    config.includeRds && { label: 'RDS Database', count: 1, icon: Database },
    config.includeElasticache && { label: 'ElastiCache', count: 1, icon: Database },
    { label: 'Security Groups', count: 3, icon: Shield },
  ].filter(Boolean) as { label: string; count: number; icon: React.ComponentType<{ className?: string }> }[];
  
  const estimatedMonthlyCost = 
    (natCount * 45) + // NAT Gateway
    (config.includeAlb ? 20 : 0) + // ALB
    (config.ec2Count * 15) + // EC2 (t3.micro estimate)
    (config.includeRds ? (config.rdsMultiAz ? 50 : 25) : 0) + // RDS
    (config.includeElasticache ? 15 : 0); // ElastiCache
  
  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-medium text-slate-300 mb-3">Configuration Summary</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">Region</span>
            <span className="text-slate-200">{config.region}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">VPC CIDR</span>
            <span className="text-slate-200 font-mono">{config.vpcCidr}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Availability Zones</span>
            <span className="text-slate-200">{config.azCount}</span>
          </div>
        </div>
      </div>
      
      <div>
        <h4 className="text-sm font-medium text-slate-300 mb-3">Resources to Create</h4>
        <div className="grid grid-cols-2 gap-2">
          {resources.map(({ label, count, icon: Icon }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg"
            >
              <Icon className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-slate-300">{label}</span>
              <span className="ml-auto text-sm font-medium text-slate-400">×{count}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className="p-3 bg-slate-800/50 rounded-lg">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Estimated Monthly Cost</span>
          <span className="text-green-400 font-medium">
            ~${estimatedMonthlyCost}/mo
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Excludes data transfer and varies by instance types
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN WIZARD COMPONENT
// ============================================================================

const STEPS = [
  { id: 'region', title: 'Region & VPC', icon: Globe },
  { id: 'azs', title: 'Availability Zones', icon: Layers },
  { id: 'subnets', title: 'Subnet Design', icon: Layers },
  { id: 'gateways', title: 'Gateways', icon: Network },
  { id: 'compute', title: 'Compute', icon: Server },
  { id: 'database', title: 'Database', icon: Database },
  { id: 'review', title: 'Review', icon: Check },
];

interface InfraWizardProps {
  onComplete: () => void;
  onCancel: () => void;
}

export function InfraWizard({ onComplete, onCancel }: InfraWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [config, setConfig] = useState<WizardConfig>(DEFAULT_CONFIG);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const addNode = useGraphStore((state) => state.addNode);
  const addEdge = useGraphStore((state) => state.addEdge);
  const moveNodes = useGraphStore((state) => state.moveNodes);
  const clearGraph = useGraphStore((state) => state.clearGraph);
  const graph = useGraphStore((state) => state.graph);
  
  const handleConfigChange = useCallback((updates: Partial<WizardConfig>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
  }, []);
  
  const generateInfrastructure = useCallback(async () => {
    setIsGenerating(true);
    
    try {
      // Clear existing graph
      clearGraph();
      
      const nodeIds: NodeId[] = [];
      const edgePairs: [NodeId, NodeId][] = [];
      
      // Create VPC
      const vpcId = addNode('vpc', { x: 400, y: 100 }, {
        label: config.vpcName,
        dimensions: { width: 800, height: 600 },
        properties: {
          cidrBlock: config.vpcCidr,
          enableDnsHostnames: true,
          enableDnsSupport: true,
        },
      });
      nodeIds.push(vpcId);
      
      // Generate subnet CIDRs
      const totalSubnets = (config.publicSubnetsPerAz + config.privateSubnetsPerAz) * config.azCount;
      const subnetCidrs = generateSubnetCidrs(config.vpcCidr, totalSubnets, config.subnetCidrPrefix);
      
      let cidrIndex = 0;
      const subnetsByAz: Record<string, { public: NodeId[]; private: NodeId[] }> = {};
      
      // Create subnets for each AZ
      for (let azIdx = 0; azIdx < config.azCount; azIdx++) {
        const az = config.azs[azIdx];
        subnetsByAz[az] = { public: [], private: [] };
        
        // Public subnets
        for (let i = 0; i < config.publicSubnetsPerAz; i++) {
          const subnetId = addNode('subnet', { x: 100 + azIdx * 300, y: 200 + i * 120 }, {
            label: `Public ${az.slice(-2).toUpperCase()}-${i + 1}`,
            dimensions: { width: 200, height: 100 },
            properties: {
              cidrBlock: subnetCidrs[cidrIndex++],
              availabilityZone: az,
              subnetType: 'public',
              mapPublicIpOnLaunch: true,
            },
          });
          nodeIds.push(subnetId);
          subnetsByAz[az].public.push(subnetId);
        }
        
        // Private subnets
        for (let i = 0; i < config.privateSubnetsPerAz; i++) {
          const subnetId = addNode('subnet', { x: 100 + azIdx * 300, y: 350 + i * 120 }, {
            label: `Private ${az.slice(-2).toUpperCase()}-${i + 1}`,
            dimensions: { width: 200, height: 100 },
            properties: {
              cidrBlock: subnetCidrs[cidrIndex++],
              availabilityZone: az,
              subnetType: 'private',
              mapPublicIpOnLaunch: false,
            },
          });
          nodeIds.push(subnetId);
          subnetsByAz[az].private.push(subnetId);
        }
      }
      
      // Create Internet Gateway
      let igwId: NodeId | null = null;
      if (config.includeIgw) {
        igwId = addNode('igw', { x: 50, y: 100 });
        nodeIds.push(igwId);
        edgePairs.push([igwId, vpcId]);
      }
      
      // Create NAT Gateways
      const natIds: NodeId[] = [];
      if (config.natStrategy !== 'none') {
        const natCount = config.natStrategy === 'per-az' ? config.azCount : 1;
        for (let i = 0; i < natCount; i++) {
          const az = config.azs[i];
          const publicSubnets = subnetsByAz[az]?.public;
          
          const natId = addNode('nat', { x: 100 + i * 300, y: 150 }, {
            label: `NAT-${config.azs[i].slice(-2).toUpperCase()}`,
          });
          nodeIds.push(natId);
          natIds.push(natId);
          
          // Connect NAT to public subnet
          if (publicSubnets?.[0]) {
            edgePairs.push([natId, publicSubnets[0]]);
          }
        }
      }
      
      // Create ALB
      let albId: NodeId | null = null;
      if (config.includeAlb) {
        albId = addNode('alb', { x: 400, y: 50 }, {
          label: 'Application LB',
        });
        nodeIds.push(albId);
        
        // Connect ALB to public subnets
        for (const az of Object.keys(subnetsByAz)) {
          if (subnetsByAz[az].public[0]) {
            edgePairs.push([albId, subnetsByAz[az].public[0]]);
          }
        }
      }
      
      // Create Bastion Host
      if (config.includeBastion && config.publicSubnetsPerAz > 0) {
        const firstPublicSubnet = Object.values(subnetsByAz)[0]?.public[0];
        if (firstPublicSubnet) {
          const bastionId = addNode('ec2', { x: 150, y: 250 }, {
            label: 'Bastion',
            properties: {
              instanceType: 't3.micro',
            },
          });
          nodeIds.push(bastionId);
        }
      }
      
      // Create EC2 Instances
      const ec2Ids: NodeId[] = [];
      if (config.ec2Count > 0 && config.privateSubnetsPerAz > 0) {
        const privateSubnets = Object.values(subnetsByAz).flatMap((s) => s.private);
        
        for (let i = 0; i < config.ec2Count; i++) {
          const subnetIndex = i % privateSubnets.length;
          const ec2Id = addNode('ec2', { x: 150 + (i % config.azCount) * 300, y: 400 + Math.floor(i / config.azCount) * 80 }, {
            label: `App Server ${i + 1}`,
            properties: {
              instanceType: 't3.micro',
            },
          });
          nodeIds.push(ec2Id);
          ec2Ids.push(ec2Id);
          
          // Connect ALB to EC2
          if (albId) {
            edgePairs.push([albId, ec2Id]);
          }
        }
      }
      
      // Create RDS
      let rdsId: NodeId | null = null;
      if (config.includeRds && config.privateSubnetsPerAz > 0) {
        rdsId = addNode('rds', { x: 400, y: 550 }, {
          label: config.rdsMultiAz ? 'RDS Multi-AZ' : 'RDS',
          properties: {
            multiAz: config.rdsMultiAz,
            instanceClass: 'db.t3.micro',
          },
        });
        nodeIds.push(rdsId);
        
        // Connect EC2 to RDS
        ec2Ids.forEach((ec2Id) => {
          edgePairs.push([ec2Id, rdsId!]);
        });
      }
      
      // Create ElastiCache
      if (config.includeElasticache && config.privateSubnetsPerAz > 0) {
        const cacheId = addNode('elasticache', { x: 600, y: 550 }, {
          label: 'Redis Cache',
        });
        nodeIds.push(cacheId);
        
        // Connect EC2 to Cache
        ec2Ids.forEach((ec2Id) => {
          edgePairs.push([ec2Id, cacheId]);
        });
      }
      
      // Create Security Groups (visual representation)
      const albSgId = addNode('security-group', { x: 50, y: 500 }, {
        label: 'ALB-SG',
        properties: {
          description: 'Security group for ALB',
          ingressRules: [{ protocol: 'tcp', fromPort: 80, toPort: 80, cidrBlocks: ['0.0.0.0/0'] }],
        },
      });
      nodeIds.push(albSgId);
      
      const appSgId = addNode('security-group', { x: 50, y: 580 }, {
        label: 'App-SG',
        properties: {
          description: 'Security group for application servers',
        },
      });
      nodeIds.push(appSgId);
      
      const dbSgId = addNode('security-group', { x: 50, y: 660 }, {
        label: 'DB-SG',
        properties: {
          description: 'Security group for database',
        },
      });
      nodeIds.push(dbSgId);
      
      // Create edges
      edgePairs.forEach(([source, target]) => {
        addEdge(source, target, 'connects');
      });
      
      // Apply auto-layout
      const nodes = Array.from(useGraphStore.getState().graph.nodes.values());
      const edges = Array.from(useGraphStore.getState().graph.edges.values());
      const groups = Array.from(useGraphStore.getState().graph.groups.values());
      
      const layoutResult = await calculateLayout({
        nodes,
        edges,
        groups,
        config: graph.layoutConfig,
      });
      
      const updates = Array.from(layoutResult.nodePositions.entries()).map(([id, position]) => ({
        id,
        position,
      }));
      
      if (updates.length > 0) {
        moveNodes(updates);
      }
      
      onComplete();
    } catch (error) {
      console.error('Failed to generate infrastructure:', error);
    } finally {
      setIsGenerating(false);
    }
  }, [config, addNode, addEdge, moveNodes, clearGraph, graph.layoutConfig, onComplete]);
  
  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      generateInfrastructure();
    }
  };
  
  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <StepRegionVpc config={config} onChange={handleConfigChange} />;
      case 1:
        return <StepAvailabilityZones config={config} onChange={handleConfigChange} />;
      case 2:
        return <StepSubnetDesign config={config} onChange={handleConfigChange} />;
      case 3:
        return <StepGateways config={config} onChange={handleConfigChange} />;
      case 4:
        return <StepCompute config={config} onChange={handleConfigChange} />;
      case 5:
        return <StepDatabase config={config} onChange={handleConfigChange} />;
      case 6:
        return <StepReview config={config} />;
      default:
        return null;
    }
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <h2 className="text-lg font-semibold text-slate-200">Infrastructure Wizard</h2>
        </div>
        <p className="text-sm text-slate-400">
          Create a common AWS architecture in minutes
        </p>
      </div>
      
      {/* Step Indicators */}
      <div className="px-4 py-3 border-b border-slate-700">
        <div className="flex items-center justify-between">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            
            return (
              <React.Fragment key={step.id}>
                <button
                  onClick={() => index <= currentStep && setCurrentStep(index)}
                  disabled={index > currentStep}
                  className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-full transition-colors',
                    isActive && 'bg-purple-500 text-white',
                    isCompleted && 'bg-purple-500/30 text-purple-300',
                    !isActive && !isCompleted && 'bg-slate-800 text-slate-500'
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                </button>
                {index < STEPS.length - 1 && (
                  <div
                    className={cn(
                      'flex-1 h-0.5 mx-1',
                      index < currentStep ? 'bg-purple-500' : 'bg-slate-700'
                    )}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
        <div className="mt-2 text-center">
          <span className="text-sm font-medium text-slate-300">
            {STEPS[currentStep].title}
          </span>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {renderStepContent()}
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t border-slate-700 flex justify-between">
        <button
          onClick={currentStep === 0 ? onCancel : handleBack}
          className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors"
        >
          {currentStep === 0 ? 'Cancel' : (
            <span className="flex items-center gap-1">
              <ChevronLeft className="w-4 h-4" />
              Back
            </span>
          )}
        </button>
        <button
          onClick={handleNext}
          disabled={isGenerating}
          className={cn(
            'px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-1',
            currentStep === STEPS.length - 1
              ? 'bg-green-500 hover:bg-green-600 text-white'
              : 'bg-purple-500 hover:bg-purple-600 text-white',
            isGenerating && 'opacity-50 cursor-not-allowed'
          )}
        >
          {isGenerating ? (
            'Generating...'
          ) : currentStep === STEPS.length - 1 ? (
            <>
              <Sparkles className="w-4 h-4" />
              Generate
            </>
          ) : (
            <>
              Next
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
