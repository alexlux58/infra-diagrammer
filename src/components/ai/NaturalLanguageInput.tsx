// ============================================================================
// NATURAL LANGUAGE INPUT COMPONENT
// ============================================================================

import React, { useState, useCallback } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Lightbulb,
  Wand2,
} from 'lucide-react';
import { useGraphStore } from '@/core/store';
import { calculateLayout } from '@/core/layout';
import { cn } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import type { ResourceType, NodeId, Position } from '@/types/graph';

// ============================================================================
// AI RESPONSE PARSER
// ============================================================================

interface ParsedResource {
  type: ResourceType;
  name: string;
  properties: Record<string, unknown>;
}

interface ParsedRelationship {
  from: string;
  to: string;
  type: 'connects' | 'contains' | 'routes' | 'secures';
}

interface ParsedInfrastructure {
  resources: ParsedResource[];
  relationships: ParsedRelationship[];
}

// Simple keyword-based parsing (can be replaced with LLM API)
function parseNaturalLanguage(input: string): ParsedInfrastructure {
  const resources: ParsedResource[] = [];
  const relationships: ParsedRelationship[] = [];
  const text = input.toLowerCase();
  
  // Resource detection patterns
  const patterns: { pattern: RegExp; type: ResourceType; defaultName: string }[] = [
    { pattern: /\bvpc\b/i, type: 'vpc', defaultName: 'Main VPC' },
    { pattern: /\bpublic subnet/i, type: 'subnet', defaultName: 'Public Subnet' },
    { pattern: /\bprivate subnet/i, type: 'subnet', defaultName: 'Private Subnet' },
    { pattern: /\bsubnet/i, type: 'subnet', defaultName: 'Subnet' },
    { pattern: /\binternet gateway|igw\b/i, type: 'igw', defaultName: 'Internet Gateway' },
    { pattern: /\bnat gateway|nat\b/i, type: 'nat', defaultName: 'NAT Gateway' },
    { pattern: /\bec2|instance|server/i, type: 'ec2', defaultName: 'EC2 Instance' },
    { pattern: /\brds|database|mysql|postgres/i, type: 'rds', defaultName: 'RDS Database' },
    { pattern: /\bs3|bucket|storage/i, type: 's3', defaultName: 'S3 Bucket' },
    { pattern: /\balb|load balancer|elb/i, type: 'alb', defaultName: 'Load Balancer' },
    { pattern: /\blambda|function|serverless/i, type: 'lambda', defaultName: 'Lambda Function' },
    { pattern: /\bapi gateway|api\b/i, type: 'api-gateway', defaultName: 'API Gateway' },
    { pattern: /\bcloudfront|cdn/i, type: 'cloudfront', defaultName: 'CloudFront' },
    { pattern: /\beks|kubernetes|k8s/i, type: 'eks', defaultName: 'EKS Cluster' },
    { pattern: /\becs|container/i, type: 'ecs', defaultName: 'ECS Cluster' },
    { pattern: /\bdynamodb|nosql/i, type: 'dynamodb', defaultName: 'DynamoDB Table' },
    { pattern: /\bcache|redis|elasticache/i, type: 'elasticache', defaultName: 'ElastiCache' },
    { pattern: /\bsecurity group|sg\b/i, type: 'security-group', defaultName: 'Security Group' },
    { pattern: /\broute53|dns/i, type: 'route53', defaultName: 'Route 53' },
    { pattern: /\bsqs|queue/i, type: 'sqs', defaultName: 'SQS Queue' },
    { pattern: /\bsns|notification/i, type: 'sns', defaultName: 'SNS Topic' },
  ];
  
  // Count patterns
  const counts: Record<string, number> = {};
  
  // Detect number modifiers
  const numberMatch = text.match(/(\d+)\s*(ec2|instance|server|subnet|az)/i);
  const count = numberMatch ? parseInt(numberMatch[1]) : 1;
  
  // Check for multi-AZ pattern
  const azMatch = text.match(/(\d+)\s*az|multi.?az/i);
  const azCount = azMatch ? parseInt(azMatch[1]) || 2 : 1;
  
  patterns.forEach(({ pattern, type, defaultName }) => {
    if (pattern.test(text)) {
      const key = type;
      counts[key] = (counts[key] || 0) + 1;
      
      // Determine properties based on context
      const properties: Record<string, unknown> = {};
      
      if (type === 'vpc') {
        properties.cidrBlock = '10.0.0.0/16';
        properties.enableDnsHostnames = true;
        properties.enableDnsSupport = true;
      }
      
      if (type === 'subnet') {
        const isPublic = text.includes('public');
        properties.subnetType = isPublic ? 'public' : 'private';
        properties.mapPublicIpOnLaunch = isPublic;
      }
      
      if (type === 'ec2') {
        properties.instanceType = 't3.micro';
      }
      
      if (type === 'rds') {
        properties.multiAz = text.includes('multi') || azCount > 1;
        properties.engine = text.includes('postgres') ? 'postgres' : 'mysql';
      }
      
      resources.push({
        type,
        name: `${defaultName}${counts[key] > 1 ? ` ${counts[key]}` : ''}`,
        properties,
      });
    }
  });
  
  // Handle count modifiers (e.g., "2 EC2 instances")
  if (count > 1 && resources.some((r) => r.type === 'ec2')) {
    const ec2Index = resources.findIndex((r) => r.type === 'ec2');
    for (let i = 1; i < count; i++) {
      resources.push({
        type: 'ec2',
        name: `EC2 Instance ${i + 1}`,
        properties: { instanceType: 't3.micro' },
      });
    }
  }
  
  // Handle AZs for subnets
  if (azCount > 1 && resources.some((r) => r.type === 'subnet')) {
    const subnets = resources.filter((r) => r.type === 'subnet');
    const newSubnets: ParsedResource[] = [];
    
    subnets.forEach((subnet) => {
      for (let i = 1; i < azCount; i++) {
        newSubnets.push({
          type: 'subnet',
          name: `${subnet.name} AZ${i + 1}`,
          properties: { ...subnet.properties, availabilityZone: `us-east-1${String.fromCharCode(98 + i)}` },
        });
      }
    });
    
    resources.push(...newSubnets);
  }
  
  // Create relationships based on common patterns
  const vpc = resources.find((r) => r.type === 'vpc');
  const subnets = resources.filter((r) => r.type === 'subnet');
  const igw = resources.find((r) => r.type === 'igw');
  const nat = resources.find((r) => r.type === 'nat');
  const alb = resources.find((r) => r.type === 'alb');
  const ec2s = resources.filter((r) => r.type === 'ec2');
  const rds = resources.find((r) => r.type === 'rds');
  
  // VPC contains subnets
  if (vpc && subnets.length > 0) {
    subnets.forEach((subnet) => {
      relationships.push({ from: vpc.name, to: subnet.name, type: 'contains' });
    });
  }
  
  // IGW connects to VPC
  if (igw && vpc) {
    relationships.push({ from: igw.name, to: vpc.name, type: 'connects' });
  }
  
  // NAT connects to public subnet
  if (nat) {
    const publicSubnet = subnets.find((s) => s.properties.subnetType === 'public');
    if (publicSubnet) {
      relationships.push({ from: nat.name, to: publicSubnet.name, type: 'connects' });
    }
  }
  
  // ALB connects to EC2
  if (alb && ec2s.length > 0) {
    ec2s.forEach((ec2) => {
      relationships.push({ from: alb.name, to: ec2.name, type: 'connects' });
    });
  }
  
  // EC2 connects to RDS
  if (ec2s.length > 0 && rds) {
    ec2s.forEach((ec2) => {
      relationships.push({ from: ec2.name, to: rds.name, type: 'connects' });
    });
  }
  
  return { resources, relationships };
}

// ============================================================================
// EXAMPLE PROMPTS
// ============================================================================

const EXAMPLE_PROMPTS = [
  'Create a VPC with 2 public and 2 private subnets across 2 AZs',
  'Web application with ALB, 3 EC2 instances, and RDS database',
  'Serverless API with API Gateway, Lambda, and DynamoDB',
  'Static website with S3, CloudFront, and Route 53',
  'Container platform with ECS cluster and load balancer',
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface NaturalLanguageInputProps {
  onClose?: () => void;
}

export function NaturalLanguageInput({ onClose }: NaturalLanguageInputProps) {
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const addNode = useGraphStore((state) => state.addNode);
  const addEdge = useGraphStore((state) => state.addEdge);
  const moveNodes = useGraphStore((state) => state.moveNodes);
  const graph = useGraphStore((state) => state.graph);
  
  const handleGenerate = useCallback(async () => {
    if (!input.trim()) return;
    
    setIsProcessing(true);
    setError(null);
    setSuccess(false);
    
    try {
      // Parse the natural language input
      const parsed = parseNaturalLanguage(input);
      
      if (parsed.resources.length === 0) {
        throw new Error('Could not identify any AWS resources in your description. Try being more specific.');
      }
      
      // Create nodes
      const nameToNodeId = new Map<string, NodeId>();
      const nodeIds: NodeId[] = [];
      
      parsed.resources.forEach((resource, index) => {
        const col = index % 4;
        const row = Math.floor(index / 4);
        
        const nodeId = addNode(resource.type, {
          x: 100 + col * 200,
          y: 100 + row * 150,
        }, {
          label: resource.name,
          properties: resource.properties,
        });
        
        nameToNodeId.set(resource.name, nodeId);
        nodeIds.push(nodeId);
      });
      
      // Create edges
      parsed.relationships.forEach((rel) => {
        const sourceId = nameToNodeId.get(rel.from);
        const targetId = nameToNodeId.get(rel.to);
        
        if (sourceId && targetId) {
          addEdge(sourceId, targetId, rel.type);
        }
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
      
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setInput('');
      }, 2000);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsProcessing(false);
    }
  }, [input, addNode, addEdge, moveNodes, graph.layoutConfig]);
  
  const handleExampleClick = (example: string) => {
    setInput(example);
  };
  
  return (
    <div className="p-4 bg-slate-800/95 backdrop-blur-sm rounded-xl border border-slate-700 shadow-xl max-w-lg w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-400" />
          <h3 className="text-sm font-semibold text-slate-200">AI Infrastructure Generator</h3>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-300">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      
      {/* Input */}
      <div className="space-y-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your infrastructure in natural language..."
          className="w-full px-3 py-3 bg-slate-900 border border-slate-600 rounded-lg text-sm text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
          rows={3}
          disabled={isProcessing}
        />
        
        {/* Status Messages */}
        {error && (
          <div className="flex items-start gap-2 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
            <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-red-300">{error}</p>
          </div>
        )}
        
        {success && (
          <div className="flex items-center gap-2 p-2 bg-green-500/10 border border-green-500/30 rounded-lg">
            <CheckCircle2 className="w-4 h-4 text-green-400" />
            <p className="text-xs text-green-300">Infrastructure generated successfully!</p>
          </div>
        )}
        
        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={!input.trim() || isProcessing}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 disabled:hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              Generate Infrastructure
            </>
          )}
        </button>
      </div>
      
      {/* Example Prompts */}
      <div className="mt-4 pt-4 border-t border-slate-700">
        <div className="flex items-center gap-2 mb-2">
          <Lightbulb className="w-4 h-4 text-yellow-400" />
          <span className="text-xs font-medium text-slate-400">Try these examples:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_PROMPTS.map((example, index) => (
            <button
              key={index}
              onClick={() => handleExampleClick(example)}
              className="px-2 py-1 text-xs bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded transition-colors"
            >
              {example.slice(0, 40)}...
            </button>
          ))}
        </div>
      </div>
      
      {/* Note */}
      <p className="mt-3 text-xs text-slate-500 text-center">
        For best results, describe your architecture with specific AWS services
      </p>
    </div>
  );
}
