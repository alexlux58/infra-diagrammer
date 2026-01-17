import React, { useState, useMemo } from 'react';
import {
  Palette,
  Settings,
  AlertTriangle,
  Wand2,
  Search,
  ChevronRight,
  Server,
  Database,
  Globe,
  Shield,
  Cloud,
  HardDrive,
  Activity,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
  MessageCircle,
  History,
  Users,
  Building2,
  MapPin,
} from 'lucide-react';
import { useGraphStore, useValidationState } from '@/core/store';
import { cn } from '@/lib/utils';
import type { ResourceType, ResourceCategory, NodeId } from '@/types/graph';
import { ResourceFormSelector, TextField, SelectField, NumberField } from '@/components/inspector/ResourceForms';
import { InfraWizard } from '@/components/wizard/InfraWizard';
import { CommentsPanel as CommentsPanelComponent } from '@/components/panels/CommentsPanel';
import { HistoryPanel as HistoryPanelComponent } from '@/components/panels/HistoryPanel';
import { CollaborationPanel } from '@/components/panels/CollaborationPanel';
import type { BaseEdge, EdgeId } from '@/types/graph';

// Resource items for the palette
interface ResourceItem {
  type: ResourceType;
  name: string;
  category: ResourceCategory;
}

const RESOURCES: ResourceItem[] = [
  // Organization / Containers
  { type: 'aws-account', name: 'AWS Account', category: 'organization' },
  { type: 'region', name: 'Region', category: 'organization' },
  { type: 'availability-zone', name: 'Availability Zone', category: 'organization' },
  // Networking
  { type: 'vpc', name: 'VPC', category: 'networking' },
  { type: 'subnet', name: 'Subnet', category: 'networking' },
  { type: 'igw', name: 'Internet Gateway', category: 'networking' },
  { type: 'nat', name: 'NAT Gateway', category: 'networking' },
  { type: 'route-table', name: 'Route Table', category: 'networking' },
  { type: 'vpc-endpoint', name: 'VPC Endpoint', category: 'networking' },
  { type: 'transit-gateway', name: 'Transit Gateway', category: 'networking' },
  { type: 'elastic-ip', name: 'Elastic IP', category: 'networking' },
  // Generic Network Devices
  { type: 'network-switch', name: 'Network Switch', category: 'networking' },
  { type: 'network-router', name: 'Network Router', category: 'networking' },
  { type: 'network-firewall', name: 'Network Firewall', category: 'networking' },
  { type: 'network-load-balancer', name: 'Network Load Balancer', category: 'networking' },
  // Compute
  { type: 'ec2', name: 'EC2 Instance', category: 'compute' },
  { type: 'asg', name: 'Auto Scaling Group', category: 'compute' },
  { type: 'lambda', name: 'Lambda Function', category: 'compute' },
  { type: 'ecs', name: 'ECS Cluster', category: 'compute' },
  { type: 'eks', name: 'EKS Cluster', category: 'compute' },
  { type: 'fargate', name: 'Fargate', category: 'compute' },
  // Database
  { type: 'rds', name: 'RDS Instance', category: 'database' },
  { type: 'aurora', name: 'Aurora Cluster', category: 'database' },
  { type: 'dynamodb', name: 'DynamoDB Table', category: 'database' },
  { type: 'elasticache', name: 'ElastiCache', category: 'database' },
  { type: 'redshift', name: 'Redshift', category: 'database' },
  // Storage
  { type: 's3', name: 'S3 Bucket', category: 'storage' },
  { type: 'efs', name: 'EFS', category: 'storage' },
  { type: 'ebs', name: 'EBS Volume', category: 'storage' },
  // Security
  { type: 'security-group', name: 'Security Group', category: 'security' },
  { type: 'nacl', name: 'Network ACL', category: 'security' },
  { type: 'waf', name: 'WAF', category: 'security' },
  { type: 'kms', name: 'KMS Key', category: 'security' },
  { type: 'secrets-manager', name: 'Secrets Manager', category: 'security' },
  { type: 'iam-role', name: 'IAM Role', category: 'security' },
  { type: 'certificate', name: 'ACM Certificate', category: 'security' },
  // Load Balancing
  { type: 'alb', name: 'Application LB', category: 'loadbalancing' },
  { type: 'nlb', name: 'Network LB', category: 'loadbalancing' },
  { type: 'cloudfront', name: 'CloudFront', category: 'loadbalancing' },
  { type: 'api-gateway', name: 'API Gateway', category: 'loadbalancing' },
  { type: 'route53', name: 'Route 53', category: 'loadbalancing' },
  // Monitoring
  { type: 'cloudwatch', name: 'CloudWatch', category: 'monitoring' },
  { type: 'sns', name: 'SNS Topic', category: 'monitoring' },
  { type: 'sqs', name: 'SQS Queue', category: 'monitoring' },
  { type: 'eventbridge', name: 'EventBridge', category: 'monitoring' },
];

const CATEGORY_INFO: Record<ResourceCategory, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  organization: { label: 'Organization', icon: Building2, color: 'text-red-400' },
  networking: { label: 'Networking', icon: Globe, color: 'text-purple-400' },
  compute: { label: 'Compute', icon: Server, color: 'text-orange-400' },
  database: { label: 'Database', icon: Database, color: 'text-blue-400' },
  storage: { label: 'Storage', icon: HardDrive, color: 'text-green-400' },
  security: { label: 'Security', icon: Shield, color: 'text-red-400' },
  loadbalancing: { label: 'Load Balancing', icon: Cloud, color: 'text-pink-400' },
  monitoring: { label: 'Monitoring', icon: Activity, color: 'text-cyan-400' },
  integration: { label: 'Integration', icon: Activity, color: 'text-pink-400' },
  analytics: { label: 'Analytics', icon: Activity, color: 'text-blue-400' },
  ml: { label: 'ML/AI', icon: Activity, color: 'text-emerald-400' },
};

// Palette Panel
function PalettePanel() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<ResourceCategory>>(
    new Set(['organization', 'networking', 'compute', 'database'])
  );
  
  const filteredResources = useMemo(() => {
    if (!searchQuery) return RESOURCES;
    const query = searchQuery.toLowerCase();
    return RESOURCES.filter(
      (r) => r.name.toLowerCase().includes(query) || r.type.toLowerCase().includes(query)
    );
  }, [searchQuery]);
  
  const groupedResources = useMemo(() => {
    const groups = new Map<ResourceCategory, ResourceItem[]>();
    filteredResources.forEach((resource) => {
      const list = groups.get(resource.category) || [];
      list.push(resource);
      groups.set(resource.category, list);
    });
    return groups;
  }, [filteredResources]);
  
  const toggleCategory = (category: ResourceCategory) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };
  
  const onDragStart = (event: React.DragEvent, type: ResourceType) => {
    event.dataTransfer.setData('application/reactflow', type);
    event.dataTransfer.effectAllowed = 'move';
  };
  
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-slate-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search resources..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {Array.from(groupedResources.entries()).map(([category, resources]) => {
          const info = CATEGORY_INFO[category];
          const Icon = info.icon;
          const isExpanded = expandedCategories.has(category);
          return (
            <div key={category} className="mb-2">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center gap-2 px-2 py-2 hover:bg-slate-800 rounded-lg transition-colors"
              >
                <ChevronRight className={cn('w-4 h-4 text-slate-500 transition-transform', isExpanded && 'rotate-90')} />
                <Icon className={cn('w-4 h-4', info.color)} />
                <span className="text-sm font-medium text-slate-300">{info.label}</span>
                <span className="ml-auto text-xs text-slate-500">{resources.length}</span>
              </button>
              {isExpanded && (
                <div className="ml-6 mt-1 space-y-1">
                  {resources.map((resource) => (
                    <div
                      key={resource.type}
                      draggable
                      onDragStart={(e) => onDragStart(e, resource.type)}
                      className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 hover:bg-slate-700/50 rounded-lg cursor-grab active:cursor-grabbing transition-colors border border-transparent hover:border-slate-600"
                    >
                      <span className="text-sm text-slate-300">{resource.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Edge Inspector Component
function EdgeInspector({ 
  edge, 
  onUpdate, 
  onClose 
}: { 
  edge: BaseEdge; 
  onUpdate: (id: EdgeId, updates: Partial<BaseEdge>) => void;
  onClose: () => void;
}) {
  const graph = useGraphStore((state) => state.graph);
  const sourceNode = graph.nodes.get(edge.source);
  const targetNode = graph.nodes.get(edge.target);
  
  const metadata = edge.metadata || {};
  const bgpConfig = metadata.bgpConfig as any;
  const multicastConfig = metadata.multicastConfig as any;
  
  const handleMetadataUpdate = (updates: Partial<typeof metadata>) => {
    onUpdate(edge.id, {
      metadata: { ...metadata, ...updates },
    });
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg border border-purple-500/30 bg-purple-500/10">
            <Globe className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Connection</h3>
            <p className="text-xs text-slate-500 uppercase">{edge.type.replace(/-/g, ' ')}</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded">
          <X className="w-4 h-4 text-slate-500" />
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Connection Info */}
        <div>
          <div className="text-xs text-slate-400 mb-2">Connected Devices</div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Source:</span>
              <span className="text-slate-300">{sourceNode?.label || edge.source}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Target:</span>
              <span className="text-slate-300">{targetNode?.label || edge.target}</span>
            </div>
          </div>
        </div>
        
        {/* Edge Type */}
        <SelectField
          label="Connection Type"
          value={edge.type}
          onChange={(value) => onUpdate(edge.id, { type: value as any })}
          options={[
            { value: 'connects', label: 'Connects' },
            { value: 'routes', label: 'Routes' },
            { value: 'bgp-peer', label: 'BGP Peer' },
            { value: 'bgp-session', label: 'BGP Session' },
            { value: 'multicast', label: 'Multicast' },
            { value: 'ospf', label: 'OSPF' },
            { value: 'eigrp', label: 'EIGRP' },
            { value: 'static-route', label: 'Static Route' },
          ]}
        />
        
        {/* Port Information */}
        <div className="pt-2 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-3">Ports & Interfaces</h4>
          <div className="grid grid-cols-2 gap-3">
            <TextField
              label="Source Port"
              value={metadata.sourcePort || ''}
              onChange={(value) => handleMetadataUpdate({ sourcePort: value })}
              placeholder="eth0"
              mono
              hint="Port/interface on source device"
            />
            <TextField
              label="Target Port"
              value={metadata.targetPort || ''}
              onChange={(value) => handleMetadataUpdate({ targetPort: value })}
              placeholder="eth1"
              mono
              hint="Port/interface on target device"
            />
          </div>
        </div>
        
        {/* BGP Configuration */}
        {(edge.type === 'bgp-peer' || edge.type === 'bgp-session') && (
          <div className="pt-2 border-t border-slate-700">
            <h4 className="text-xs font-medium text-slate-400 mb-3">BGP Configuration</h4>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Local ASN"
                value={bgpConfig?.localAsn || 0}
                onChange={(value) => handleMetadataUpdate({ 
                  bgpConfig: { ...bgpConfig, localAsn: value } 
                })}
                min={1}
                max={4294967295}
              />
              <NumberField
                label="Remote ASN"
                value={bgpConfig?.remoteAsn || 0}
                onChange={(value) => handleMetadataUpdate({ 
                  bgpConfig: { ...bgpConfig, remoteAsn: value } 
                })}
                min={1}
                max={4294967295}
              />
            </div>
            <SelectField
              label="Session Type"
              value={bgpConfig?.sessionType || 'ebgp'}
              onChange={(value) => handleMetadataUpdate({ 
                bgpConfig: { ...bgpConfig, sessionType: value } 
              })}
              options={[
                { value: 'ibgp', label: 'iBGP' },
                { value: 'ebgp', label: 'eBGP' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3 mt-3">
              <NumberField
                label="Keepalive (seconds)"
                value={bgpConfig?.keepalive || 30}
                onChange={(value) => handleMetadataUpdate({ 
                  bgpConfig: { ...bgpConfig, keepalive: value } 
                })}
                min={1}
                max={65535}
              />
              <NumberField
                label="Hold Time (seconds)"
                value={bgpConfig?.holdTime || 90}
                onChange={(value) => handleMetadataUpdate({ 
                  bgpConfig: { ...bgpConfig, holdTime: value } 
                })}
                min={1}
                max={65535}
              />
            </div>
          </div>
        )}
        
        {/* Multicast Configuration */}
        {edge.type === 'multicast' && (
          <div className="pt-2 border-t border-slate-700">
            <h4 className="text-xs font-medium text-slate-400 mb-3">Multicast Configuration</h4>
            <TextField
              label="Group Address"
              value={multicastConfig?.groupAddress || ''}
              onChange={(value) => handleMetadataUpdate({ 
                multicastConfig: { ...multicastConfig, groupAddress: value } 
              })}
              placeholder="239.0.0.1"
              mono
            />
            <SelectField
              label="Protocol"
              value={multicastConfig?.protocol || 'igmp'}
              onChange={(value) => handleMetadataUpdate({ 
                multicastConfig: { ...multicastConfig, protocol: value } 
              })}
              options={[
                { value: 'igmp', label: 'IGMP' },
                { value: 'pim', label: 'PIM' },
                { value: 'msdp', label: 'MSDP' },
              ]}
            />
            <TextField
              label="RP Address (Rendezvous Point)"
              value={multicastConfig?.rpAddress || ''}
              onChange={(value) => handleMetadataUpdate({ 
                multicastConfig: { ...multicastConfig, rpAddress: value } 
              })}
              placeholder="192.168.1.1"
              mono
            />
          </div>
        )}
        
        {/* OSPF Configuration */}
        {edge.type === 'ospf' && (
          <div className="pt-2 border-t border-slate-700">
            <h4 className="text-xs font-medium text-slate-400 mb-3">OSPF Configuration</h4>
            <TextField
              label="OSPF Area"
              value={metadata.ospfArea || ''}
              onChange={(value) => handleMetadataUpdate({ ospfArea: value })}
              placeholder="0.0.0.0"
              mono
            />
            <NumberField
              label="Link Cost"
              value={metadata.ospfCost || 1}
              onChange={(value) => handleMetadataUpdate({ ospfCost: value })}
              min={1}
              max={65535}
            />
          </div>
        )}
        
        {/* Additional Settings */}
        <div className="pt-2 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-3">Additional Settings</h4>
          <NumberField
            label="VLAN ID"
            value={metadata.vlan || 0}
            onChange={(value) => handleMetadataUpdate({ vlan: value })}
            min={0}
            max={4094}
            hint="0 = untagged"
          />
          <NumberField
            label="MTU"
            value={metadata.mtu || 1500}
            onChange={(value) => handleMetadataUpdate({ mtu: value })}
            min={68}
            max={9216}
          />
          <TextField
            label="Description"
            value={metadata.description || ''}
            onChange={(value) => handleMetadataUpdate({ description: value })}
            placeholder="Connection description..."
          />
        </div>
      </div>
    </div>
  );
}

// Inspector Panel
function InspectorPanel() {
  const inspectorNodeId = useGraphStore((state) => state.inspectorNodeId);
  const inspectorEdgeId = useGraphStore((state) => state.inspectorEdgeId);
  const graph = useGraphStore((state) => state.graph);
  const updateNode = useGraphStore((state) => state.updateNode);
  const updateEdge = useGraphStore((state) => state.updateEdge);
  const setInspectorNode = useGraphStore((state) => state.setInspectorNode);
  const setInspectorEdge = useGraphStore((state) => state.setInspectorEdge);
  
  const node = inspectorNodeId ? graph.nodes.get(inspectorNodeId) : null;
  const edge = inspectorEdgeId ? graph.edges.get(inspectorEdgeId) : null;
  
  const handlePropertiesUpdate = (properties: Record<string, unknown>) => {
    if (node) {
      // For network devices, sync properties to metadata
      const isNetworkDevice = ['network-switch', 'network-router', 'network-firewall', 'network-load-balancer'].includes(node.type);
      
      if (isNetworkDevice) {
        const metadataUpdates: Partial<typeof node.metadata> = {};
        
        // Sync hostname, brand, model, ports, managementIp to metadata
        if (properties.hostname !== undefined) metadataUpdates.hostname = properties.hostname as string;
        if (properties.brand !== undefined) metadataUpdates.brand = properties.brand as string;
        if (properties.model !== undefined) metadataUpdates.model = properties.model as string;
        if (properties.managementIp !== undefined) metadataUpdates.managementIp = properties.managementIp as string;
        if (properties.ports !== undefined) metadataUpdates.ports = properties.ports as any;
        
        updateNode(node.id, { 
          properties,
          metadata: { ...node.metadata, ...metadataUpdates }
        });
      } else {
        updateNode(node.id, { properties });
      }
    }
  };
  
  // Show edge inspector if edge is selected
  if (edge && !node) {
    return <EdgeInspector edge={edge} onUpdate={updateEdge} onClose={() => setInspectorEdge(null)} />;
  }
  
  if (!node) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4">
        <Settings className="w-12 h-12 mb-2 opacity-50" />
        <p className="text-sm text-center">Select a resource or connection to view and edit its properties</p>
      </div>
    );
  }
  
  const categoryColors: Record<string, string> = {
    networking: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    compute: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
    database: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    storage: 'text-green-400 bg-green-500/10 border-green-500/30',
    security: 'text-red-400 bg-red-500/10 border-red-500/30',
    loadbalancing: 'text-pink-400 bg-pink-500/10 border-pink-500/30',
    monitoring: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
  };
  
  const category = CATEGORY_INFO[
    RESOURCES.find((r) => r.type === node.type)?.category || 'compute'
  ];
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg border ${categoryColors[RESOURCES.find((r) => r.type === node.type)?.category || 'compute'] || 'bg-slate-800'}`}>
            {React.createElement(category?.icon || Settings, { className: 'w-5 h-5' })}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">{node.label}</h3>
            <p className="text-xs text-slate-500 uppercase">{node.type.replace(/-/g, ' ')}</p>
          </div>
        </div>
        <button onClick={() => setInspectorNode(null)} className="p-1 hover:bg-slate-700 rounded">
          <X className="w-4 h-4 text-slate-500" />
        </button>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Basic Info */}
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Display Name</label>
          <input
            type="text"
            value={node.label}
            onChange={(e) => updateNode(node.id, { label: e.target.value })}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        
        {/* Position and Size */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">X Position</label>
            <div className="px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-400 font-mono">
              {Math.round(node.position.x)}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Y Position</label>
            <div className="px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm text-slate-400 font-mono">
              {Math.round(node.position.y)}
            </div>
          </div>
        </div>
        
        {/* Size - Editable if not locked */}
        {!node.locked && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Width</label>
              <input
                type="number"
                value={Math.round(node.dimensions.width)}
                onChange={(e) => {
                  const width = Math.max(90, parseInt(e.target.value) || 90);
                  updateNode(node.id, { dimensions: { ...node.dimensions, width } });
                }}
                min={90}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Height</label>
              <input
                type="number"
                value={Math.round(node.dimensions.height)}
                onChange={(e) => {
                  const height = Math.max(90, parseInt(e.target.value) || 90);
                  updateNode(node.id, { dimensions: { ...node.dimensions, height } });
                }}
                min={90}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>
          </div>
        )}
        
        {node.locked && (
          <div className="p-2 bg-slate-800/50 rounded-lg border border-slate-700">
            <p className="text-xs text-slate-500 text-center">
              🔒 Component is locked. Unlock to resize.
            </p>
          </div>
        )}
        
        {/* Resource-Specific Properties */}
        <div className="pt-4 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-3 flex items-center gap-2">
            <Settings className="w-3 h-3" />
            Resource Configuration
          </h4>
          <ResourceFormSelector node={node} onUpdate={handlePropertiesUpdate} />
        </div>
        
        {/* Metadata */}
        <div className="pt-4 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-2">Metadata</h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Created</span>
              <span className="text-slate-400">
                {new Date(node.metadata.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Last Updated</span>
              <span className="text-slate-400">
                {new Date(node.metadata.updatedAt).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Created By</span>
              <span className="text-slate-400 capitalize">{node.metadata.createdBy}</span>
            </div>
          </div>
        </div>
        
        {/* Notes */}
        <div className="pt-4 border-t border-slate-700">
          <h4 className="text-xs font-medium text-slate-400 mb-2">Notes</h4>
          <textarea
            value={node.metadata.notes || ''}
            onChange={(e) => updateNode(node.id, { 
              metadata: { ...node.metadata, notes: e.target.value } 
            })}
            placeholder="Add notes about this resource..."
            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none h-20"
          />
        </div>
      </div>
    </div>
  );
}

// Validation Panel
function ValidationPanel() {
  const validationState = useValidationState();
  const validate = useGraphStore((state) => state.validate);
  const selectNode = useGraphStore((state) => state.selectNode);
  const setInspectorNode = useGraphStore((state) => state.setInspectorNode);
  
  const totalIssues = validationState.errors.length + validationState.warnings.length + validationState.info.length;
  
  const handleIssueClick = (nodeIds: NodeId[]) => {
    if (nodeIds.length > 0) {
      selectNode(nodeIds[0]);
      setInspectorNode(nodeIds[0]);
    }
  };
  
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-3 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-200">Validation</h3>
          {validationState.isValid ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <AlertCircle className="w-4 h-4 text-yellow-400" />}
        </div>
        <button onClick={validate} disabled={validationState.isValidating} className="px-3 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors disabled:opacity-50">
          {validationState.isValidating ? 'Checking...' : 'Run Check'}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {totalIssues === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-slate-500">
            <CheckCircle2 className="w-8 h-8 mb-2 text-green-400" />
            <p className="text-sm">No issues found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {validationState.errors.map((issue) => (
              <button key={issue.id} onClick={() => handleIssueClick(issue.nodeIds)} className="w-full text-left p-3 bg-red-500/10 border border-red-500/30 rounded-lg hover:bg-red-500/20">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-red-200">{issue.message}</p>
                    {issue.suggestion && <p className="text-xs text-red-300/70 mt-1">{issue.suggestion}</p>}
                  </div>
                </div>
              </button>
            ))}
            {validationState.warnings.map((issue) => (
              <button key={issue.id} onClick={() => handleIssueClick(issue.nodeIds)} className="w-full text-left p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg hover:bg-yellow-500/20">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-yellow-200">{issue.message}</p>
                    {issue.suggestion && <p className="text-xs text-yellow-300/70 mt-1">{issue.suggestion}</p>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Wizard Panel
function WizardPanel() {
  const [showWizard, setShowWizard] = useState(false);
  const setActiveTab = useGraphStore((state) => state.setActiveSidebarTab);
  
  const handleComplete = () => {
    setShowWizard(false);
    setActiveTab('palette');
  };
  
  const handleCancel = () => {
    setShowWizard(false);
  };
  
  if (showWizard) {
    return <InfraWizard onComplete={handleComplete} onCancel={handleCancel} />;
  }
  
  return (
    <div className="flex flex-col items-center justify-center h-full text-slate-500 p-4">
      <Wand2 className="w-12 h-12 mb-4 text-purple-400" />
      <h3 className="text-lg font-semibold text-slate-200 mb-2">Infrastructure Wizard</h3>
      <p className="text-sm text-center text-slate-400 mb-6">
        Quickly generate common AWS architectures using our guided wizard.
      </p>
      <div className="space-y-3 w-full max-w-xs">
        <button 
          onClick={() => setShowWizard(true)}
          className="w-full px-4 py-3 bg-purple-500 hover:bg-purple-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <Wand2 className="w-4 h-4" />
          Start Wizard
        </button>
        <div className="text-xs text-slate-500 text-center">
          Create VPCs, subnets, load balancers, and more in minutes
        </div>
      </div>
      <div className="mt-8 p-4 bg-slate-800/50 rounded-lg w-full max-w-xs">
        <h4 className="text-xs font-medium text-slate-400 mb-2">Quick Templates</h4>
        <div className="space-y-2">
          <button 
            onClick={() => setShowWizard(true)}
            className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
          >
            3-Tier Web App
          </button>
          <button 
            onClick={() => setShowWizard(true)}
            className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
          >
            Serverless API
          </button>
          <button 
            onClick={() => setShowWizard(true)}
            className="w-full text-left px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 rounded transition-colors"
          >
            Data Lake
          </button>
        </div>
      </div>
    </div>
  );
}

// Main Sidebar Component
type Tab = 'palette' | 'inspector' | 'validation' | 'wizard' | 'comments' | 'history' | 'collaboration';

const TAB_CONFIG: { id: Tab; icon: React.ComponentType<{ className?: string }>; label: string }[] = [
  { id: 'palette', icon: Palette, label: 'Resources' },
  { id: 'inspector', icon: Settings, label: 'Inspector' },
  { id: 'validation', icon: AlertTriangle, label: 'Validation' },
  { id: 'wizard', icon: Wand2, label: 'Wizard' },
  { id: 'comments', icon: MessageCircle, label: 'Comments' },
  { id: 'history', icon: History, label: 'History' },
  { id: 'collaboration', icon: Users, label: 'Collaborate' },
];

export function Sidebar() {
  const activeTab = useGraphStore((state) => state.activeSidebarTab);
  const setActiveTab = useGraphStore((state) => state.setActiveSidebarTab);
  const validationState = useValidationState();
  
  return (
    <div className="w-80 bg-slate-900 border-l border-slate-700 flex flex-col">
      <div className="flex border-b border-slate-700">
        {TAB_CONFIG.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            title={label}
            className={cn(
              'flex-1 p-3 flex items-center justify-center transition-colors relative',
              activeTab === id ? 'text-purple-400 bg-slate-800' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
            )}
          >
            <Icon className="w-5 h-5" />
            {id === 'validation' && !validationState.isValid && <span className="absolute top-2 right-2 w-2 h-2 bg-yellow-400 rounded-full" />}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-hidden">
        {activeTab === 'palette' && <PalettePanel />}
        {activeTab === 'inspector' && <InspectorPanel />}
        {activeTab === 'validation' && <ValidationPanel />}
        {activeTab === 'wizard' && <WizardPanel />}
        {activeTab === 'comments' && <CommentsPanel />}
        {activeTab === 'history' && <HistoryPanel />}
        {activeTab === 'collaboration' && <CollaborationPanelWrapper />}
      </div>
    </div>
  );
}

// Panel wrapper components
function CommentsPanel() {
  return <CommentsPanelComponent />;
}

function HistoryPanel() {
  return <HistoryPanelComponent />;
}

function CollaborationPanelWrapper() {
  return <CollaborationPanel />;
}
