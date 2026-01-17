// ============================================================================
// INFRASTRUCTURE VALIDATION ENGINE
// ============================================================================

import type { 
  InfraGraph, 
  BaseNode, 
  BaseEdge, 
  NodeId, 
  ValidationIssue,
  ValidationState,
  ResourceType,
} from '@/types/graph';
import { parseCidr } from '@/lib/utils';

// ============================================================================
// VALIDATION RULE TYPES
// ============================================================================

interface ValidationContext {
  graph: InfraGraph;
  nodes: BaseNode[];
  edges: BaseEdge[];
  nodesByType: Map<ResourceType, BaseNode[]>;
  connectedTo: Map<NodeId, NodeId[]>;
  connectedFrom: Map<NodeId, NodeId[]>;
}

type ValidationRule = (ctx: ValidationContext) => ValidationIssue[];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function buildContext(graph: InfraGraph): ValidationContext {
  const nodes = Array.from(graph.nodes.values());
  const edges = Array.from(graph.edges.values());
  
  // Group nodes by type
  const nodesByType = new Map<ResourceType, BaseNode[]>();
  nodes.forEach((node) => {
    const list = nodesByType.get(node.type) || [];
    list.push(node);
    nodesByType.set(node.type, list);
  });
  
  // Build connection maps
  const connectedTo = new Map<NodeId, NodeId[]>();
  const connectedFrom = new Map<NodeId, NodeId[]>();
  
  edges.forEach((edge) => {
    // Forward connections (source -> target)
    const toList = connectedTo.get(edge.source) || [];
    toList.push(edge.target);
    connectedTo.set(edge.source, toList);
    
    // Reverse connections (target <- source)
    const fromList = connectedFrom.get(edge.target) || [];
    fromList.push(edge.source);
    connectedFrom.set(edge.target, fromList);
  });
  
  return {
    graph,
    nodes,
    edges,
    nodesByType,
    connectedTo,
    connectedFrom,
  };
}

function getNodeById(ctx: ValidationContext, id: NodeId): BaseNode | undefined {
  return ctx.graph.nodes.get(id);
}

function isConnected(ctx: ValidationContext, nodeId: NodeId): boolean {
  return (
    (ctx.connectedTo.get(nodeId)?.length ?? 0) > 0 ||
    (ctx.connectedFrom.get(nodeId)?.length ?? 0) > 0
  );
}

// ============================================================================
// VALIDATION RULES
// ============================================================================

/**
 * Check for CIDR block overlaps between subnets
 */
const checkCidrOverlap: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  
  for (let i = 0; i < subnets.length; i++) {
    for (let j = i + 1; j < subnets.length; j++) {
      const subnet1 = subnets[i];
      const subnet2 = subnets[j];
      
      const cidr1 = (subnet1.properties as { cidrBlock?: string }).cidrBlock;
      const cidr2 = (subnet2.properties as { cidrBlock?: string }).cidrBlock;
      
      if (cidr1 && cidr2 && doCidrsOverlap(cidr1, cidr2)) {
        issues.push({
          id: `cidr-overlap-${subnet1.id}-${subnet2.id}`,
          severity: 'error',
          code: 'CIDR_OVERLAP',
          message: `CIDR blocks overlap: ${subnet1.label} (${cidr1}) and ${subnet2.label} (${cidr2})`,
          description: 'Overlapping CIDR blocks will cause routing conflicts.',
          nodeIds: [subnet1.id, subnet2.id],
          suggestion: 'Adjust the CIDR blocks to ensure they do not overlap.',
        });
      }
    }
  }
  
  return issues;
};

/**
 * Check if two CIDR blocks overlap
 */
function doCidrsOverlap(cidr1: string, cidr2: string): boolean {
  const parsed1 = parseCidr(cidr1);
  const parsed2 = parseCidr(cidr2);
  
  if (!parsed1 || !parsed2) return false;
  
  const ip1Start = ipToNumber(parsed1.network);
  const ip1End = ip1Start + parsed1.totalHosts - 1;
  const ip2Start = ipToNumber(parsed2.network);
  const ip2End = ip2Start + parsed2.totalHosts - 1;
  
  return ip1Start <= ip2End && ip2Start <= ip1End;
}

function ipToNumber(ip: string): number {
  const parts = ip.split('.').map(Number);
  return (parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3];
}

/**
 * Check for public subnets without Internet Gateway route
 */
const checkPublicSubnetIgw: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  const igws = ctx.nodesByType.get('igw') || [];
  
  if (igws.length === 0) {
    const publicSubnets = subnets.filter(
      (s) => (s.properties as { subnetType?: string }).subnetType === 'public'
    );
    
    publicSubnets.forEach((subnet) => {
      issues.push({
        id: `missing-igw-${subnet.id}`,
        severity: 'warning',
        code: 'MISSING_IGW',
        message: `Public subnet "${subnet.label}" has no Internet Gateway`,
        description: 'Public subnets require an Internet Gateway for internet access.',
        nodeIds: [subnet.id],
        suggestion: 'Add an Internet Gateway and connect it to the VPC.',
      });
    });
  }
  
  return issues;
};

/**
 * Check for private subnets without NAT Gateway (if they need internet)
 */
const checkPrivateSubnetNat: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  const nats = ctx.nodesByType.get('nat') || [];
  
  const privateSubnets = subnets.filter(
    (s) => (s.properties as { subnetType?: string }).subnetType === 'private'
  );
  
  if (privateSubnets.length > 0 && nats.length === 0) {
    issues.push({
      id: 'missing-nat-gateway',
      severity: 'info',
      code: 'MISSING_NAT',
      message: 'Private subnets have no NAT Gateway',
      description: 'Resources in private subnets will not have outbound internet access without a NAT Gateway.',
      nodeIds: privateSubnets.map((s) => s.id),
      suggestion: 'Add a NAT Gateway if your private resources need to access the internet.',
    });
  }
  
  return issues;
};

/**
 * Check for open security group rules (0.0.0.0/0)
 */
const checkOpenSecurityGroups: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const securityGroups = ctx.nodesByType.get('security-group') || [];
  
  const sensitivePorts = [22, 3389, 3306, 5432, 27017, 6379];
  
  securityGroups.forEach((sg) => {
    const props = sg.properties as {
      ingressRules?: Array<{
        protocol: string;
        fromPort: number;
        toPort: number;
        cidrBlocks?: string[];
      }>;
    };
    
    props.ingressRules?.forEach((rule) => {
      const hasOpenCidr = rule.cidrBlocks?.includes('0.0.0.0/0');
      const isSensitivePort = sensitivePorts.some(
        (port) => port >= rule.fromPort && port <= rule.toPort
      );
      
      if (hasOpenCidr && isSensitivePort) {
        issues.push({
          id: `open-sg-${sg.id}-${rule.fromPort}`,
          severity: 'warning',
          code: 'OPEN_SECURITY_GROUP',
          message: `Security group "${sg.label}" allows 0.0.0.0/0 on port ${rule.fromPort}`,
          description: 'Open access on sensitive ports is a security risk.',
          nodeIds: [sg.id],
          suggestion: 'Restrict the source CIDR to known IP ranges or other security groups.',
        });
      }
    });
  });
  
  return issues;
};

/**
 * Check for orphan resources (no connections)
 */
const checkOrphanResources: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  
  // Resources that are typically standalone
  const standaloneTypes: ResourceType[] = ['vpc', 's3', 'dynamodb', 'kms', 'cloudwatch', 'sns', 'sqs'];
  
  ctx.nodes.forEach((node) => {
    if (standaloneTypes.includes(node.type)) return;
    
    if (!isConnected(ctx, node.id)) {
      issues.push({
        id: `orphan-${node.id}`,
        severity: 'warning',
        code: 'ORPHAN_RESOURCE',
        message: `"${node.label}" has no connections`,
        description: 'This resource is not connected to any other resource.',
        nodeIds: [node.id],
        suggestion: 'Connect this resource to other components or remove it if unused.',
      });
    }
  });
  
  return issues;
};

/**
 * Check for RDS without Multi-AZ in production-looking setups
 */
const checkRdsMultiAz: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const rdsInstances = ctx.nodesByType.get('rds') || [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  
  // If there are multiple AZs, suggest Multi-AZ for RDS
  const azs = new Set(
    subnets
      .map((s) => (s.properties as { availabilityZone?: string }).availabilityZone)
      .filter(Boolean)
  );
  
  if (azs.size > 1) {
    rdsInstances.forEach((rds) => {
      const props = rds.properties as { multiAz?: boolean };
      if (!props.multiAz) {
        issues.push({
          id: `rds-multiaz-${rds.id}`,
          severity: 'info',
          code: 'BEST_PRACTICE',
          message: `RDS "${rds.label}" is not Multi-AZ`,
          description: 'Your infrastructure spans multiple AZs, but RDS is single-AZ.',
          nodeIds: [rds.id],
          suggestion: 'Enable Multi-AZ for high availability in production.',
        });
      }
    });
  }
  
  return issues;
};

/**
 * Check for VPC without proper tagging
 */
const checkVpcConfiguration: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const vpcs = ctx.nodesByType.get('vpc') || [];
  
  vpcs.forEach((vpc) => {
    const props = vpc.properties as { 
      cidrBlock?: string;
      enableDnsHostnames?: boolean;
      enableDnsSupport?: boolean;
    };
    
    // Check DNS settings
    if (props.enableDnsHostnames === false || props.enableDnsSupport === false) {
      issues.push({
        id: `vpc-dns-${vpc.id}`,
        severity: 'info',
        code: 'BEST_PRACTICE',
        message: `VPC "${vpc.label}" has DNS features disabled`,
        description: 'DNS hostnames and support are often needed for service discovery.',
        nodeIds: [vpc.id],
        suggestion: 'Enable DNS hostnames and DNS support for better service integration.',
      });
    }
    
    // Check CIDR size
    const cidrInfo = parseCidr(props.cidrBlock || '10.0.0.0/16');
    if (cidrInfo && cidrInfo.prefix > 24) {
      issues.push({
        id: `vpc-cidr-small-${vpc.id}`,
        severity: 'warning',
        code: 'SMALL_CIDR',
        message: `VPC "${vpc.label}" has a small CIDR block (/${cidrInfo.prefix})`,
        description: 'A small VPC CIDR may limit your ability to add subnets.',
        nodeIds: [vpc.id],
        suggestion: 'Consider using a /16 or /20 CIDR for more flexibility.',
      });
    }
  });
  
  return issues;
};

/**
 * Check for ALB without target groups or EC2 connections
 */
const checkLoadBalancerTargets: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const albs = ctx.nodesByType.get('alb') || [];
  const nlbs = ctx.nodesByType.get('nlb') || [];
  const loadBalancers = [...albs, ...nlbs];
  
  loadBalancers.forEach((lb) => {
    const targets = ctx.connectedTo.get(lb.id) || [];
    const computeTargets = targets.filter((targetId) => {
      const target = getNodeById(ctx, targetId);
      return target && ['ec2', 'ecs', 'eks', 'fargate', 'lambda'].includes(target.type);
    });
    
    if (computeTargets.length === 0) {
      issues.push({
        id: `lb-no-targets-${lb.id}`,
        severity: 'warning',
        code: 'LB_NO_TARGETS',
        message: `Load balancer "${lb.label}" has no compute targets`,
        description: 'A load balancer without targets cannot route traffic.',
        nodeIds: [lb.id],
        suggestion: 'Connect the load balancer to EC2, ECS, or Lambda targets.',
      });
    }
  });
  
  return issues;
};

/**
 * Check NAT Gateway placement
 */
const checkNatGatewayPlacement: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const nats = ctx.nodesByType.get('nat') || [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  
  // NAT Gateways should be in public subnets
  // This is a simplified check - in real implementation you'd check the associations
  const publicSubnets = subnets.filter(
    (s) => (s.properties as { subnetType?: string }).subnetType === 'public'
  );
  
  if (nats.length > 0 && publicSubnets.length === 0) {
    issues.push({
      id: 'nat-no-public-subnet',
      severity: 'error',
      code: 'NAT_PLACEMENT',
      message: 'NAT Gateway exists but no public subnets found',
      description: 'NAT Gateways must be placed in public subnets with an Internet Gateway route.',
      nodeIds: nats.map((n) => n.id),
      suggestion: 'Create a public subnet and place the NAT Gateway there.',
    });
  }
  
  return issues;
};

/**
 * Check for high-availability recommendations
 */
const checkHighAvailability: ValidationRule = (ctx) => {
  const issues: ValidationIssue[] = [];
  const subnets = ctx.nodesByType.get('subnet') || [];
  const ec2Instances = ctx.nodesByType.get('ec2') || [];
  
  // Check if using single AZ
  const azs = new Set(
    subnets
      .map((s) => (s.properties as { availabilityZone?: string }).availabilityZone)
      .filter(Boolean)
  );
  
  if (azs.size === 1 && ec2Instances.length > 0) {
    issues.push({
      id: 'single-az-warning',
      severity: 'info',
      code: 'SINGLE_AZ',
      message: 'Infrastructure is deployed in a single Availability Zone',
      description: 'Single-AZ deployments have a single point of failure.',
      nodeIds: ec2Instances.map((e) => e.id),
      suggestion: 'Consider deploying across multiple AZs for high availability.',
    });
  }
  
  return issues;
};

// ============================================================================
// MAIN VALIDATION FUNCTION
// ============================================================================

const ALL_RULES: ValidationRule[] = [
  checkCidrOverlap,
  checkPublicSubnetIgw,
  checkPrivateSubnetNat,
  checkOpenSecurityGroups,
  checkOrphanResources,
  checkRdsMultiAz,
  checkVpcConfiguration,
  checkLoadBalancerTargets,
  checkNatGatewayPlacement,
  checkHighAvailability,
];

/**
 * Run all validation rules on the graph
 */
export function validateGraph(graph: InfraGraph): ValidationState {
  const ctx = buildContext(graph);
  const allIssues: ValidationIssue[] = [];
  
  // Run all validation rules
  ALL_RULES.forEach((rule) => {
    try {
      const issues = rule(ctx);
      allIssues.push(...issues);
    } catch (error) {
      console.error('Validation rule failed:', error);
    }
  });
  
  // Categorize issues by severity
  const errors = allIssues.filter((i) => i.severity === 'error');
  const warnings = allIssues.filter((i) => i.severity === 'warning');
  const info = allIssues.filter((i) => i.severity === 'info');
  
  return {
    isValid: errors.length === 0,
    isValidating: false,
    errors,
    warnings,
    info,
    lastValidated: new Date().toISOString(),
  };
}

/**
 * Run validation rules for a specific subset
 */
export function validateNodes(graph: InfraGraph, nodeIds: NodeId[]): ValidationIssue[] {
  const state = validateGraph(graph);
  const allIssues = [...state.errors, ...state.warnings, ...state.info];
  
  return allIssues.filter((issue) =>
    issue.nodeIds.some((id) => nodeIds.includes(id))
  );
}
