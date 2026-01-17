// ============================================================================
// INFRA DIAGRAMMER - CORE TYPE DEFINITIONS
// ============================================================================

// ============================================================================
// CORE IDENTIFIERS
// ============================================================================

export type NodeId = `${ResourceType}-${string}`;
export type EdgeId = `edge-${string}`;
export type GroupId = `group-${string}`;

// ============================================================================
// GEOMETRIC TYPES
// ============================================================================

export interface Position {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ============================================================================
// RESOURCE TYPES
// ============================================================================

export type ResourceCategory =
  | 'organization'
  | 'networking'
  | 'compute'
  | 'database'
  | 'storage'
  | 'security'
  | 'loadbalancing'
  | 'monitoring'
  | 'integration'
  | 'analytics'
  | 'ml';

export type ResourceType =
  // Organization / Containers
  | 'aws-account' | 'region' | 'availability-zone'
  // Networking
  | 'vpc' | 'subnet' | 'igw' | 'nat' | 'route-table' | 'vpc-endpoint' 
  | 'transit-gateway' | 'vpc-peering' | 'vpn' | 'direct-connect' | 'elastic-ip'
  // Generic Network Devices
  | 'network-switch' | 'network-router' | 'network-firewall' | 'network-load-balancer'
  | 'ec2' | 'asg' | 'launch-template' | 'lambda' | 'ecs' | 'ecs-service' 
  | 'ecs-task' | 'eks' | 'fargate' | 'batch' | 'lightsail'
  | 'rds' | 'aurora' | 'dynamodb' | 'elasticache' | 'documentdb' 
  | 'neptune' | 'redshift' | 'timestream'
  | 's3' | 'efs' | 'fsx' | 'ebs' | 'glacier' | 'backup'
  | 'security-group' | 'nacl' | 'waf' | 'kms' | 'secrets-manager' 
  | 'iam-role' | 'iam-policy' | 'certificate'
  | 'alb' | 'nlb' | 'clb' | 'target-group' | 'cloudfront' 
  | 'api-gateway' | 'route53'
  | 'cloudwatch' | 'cloudwatch-alarm' | 'sns' | 'sqs' | 'eventbridge' | 'cloudtrail'
  | 'step-functions' | 'msk' | 'kinesis' | 'appsync'
  | 'athena' | 'glue' | 'emr' | 'quicksight'
  | 'sagemaker' | 'bedrock' | 'comprehend' | 'rekognition'
  | 'custom';

export type EdgeType =
  | 'contains' | 'connects' | 'routes' | 'secures' | 'references'
  | 'peering' | 'loadbalances' | 'triggers' | 'publishes' | 'subscribes' | 'replicates'
  | 'bgp-peer' | 'bgp-session' | 'multicast' | 'ospf' | 'eigrp' | 'static-route';

// ============================================================================
// NODE DEFINITION
// ============================================================================

export interface BaseNode {
  id: NodeId;
  type: ResourceType;
  position: Position;
  dimensions: Dimensions;
  label: string;
  locked: boolean;
  hidden: boolean;
  parentId?: NodeId | GroupId;
  zIndex: number;
  handles: HandleConfig[];
  metadata: NodeMetadata;
  properties: Record<string, unknown>;
  style?: NodeStyle;
}

export interface NodeMetadata {
  createdAt: string;
  updatedAt: string;
  createdBy: 'user' | 'wizard' | 'import' | 'ai';
  notes: string;
  tags: string[];
  estimatedCost?: CostEstimate;
  terraformId?: string;
  awsArn?: string;
}

export interface NodeStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  opacity?: number;
  shadow?: boolean;
}

export interface HandleConfig {
  id: string;
  type: 'source' | 'target';
  position: 'top' | 'bottom' | 'left' | 'right';
}

export interface CostEstimate {
  hourly: number;
  monthly: number;
  yearly: number;
  currency: 'USD';
  breakdown: { name: string; amount: number; unit: string }[];
  lastUpdated: string;
}

// ============================================================================
// EDGE DEFINITION
// ============================================================================

export interface BaseEdge {
  id: EdgeId;
  source: NodeId;
  target: NodeId;
  sourceHandle?: string;
  targetHandle?: string;
  type: EdgeType;
  label?: string;
  animated: boolean;
  style?: EdgeStyle;
  metadata: EdgeMetadata;
}

export interface EdgeStyle {
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  opacity?: number;
}

export interface BGPConfig {
  localAsn: number;
  remoteAsn: number;
  sessionType: 'ibgp' | 'ebgp';
  authentication?: string;
  keepalive?: number;
  holdTime?: number;
  routeReflector?: boolean;
  communities?: string[];
}

export interface MulticastConfig {
  groupAddress: string; // e.g., "239.0.0.1"
  sourceAddress?: string;
  protocol: 'igmp' | 'pim' | 'msdp';
  rpAddress?: string; // Rendezvous Point
  mode: 'dense' | 'sparse' | 'bidir';
}

export interface EdgeMetadata {
  createdAt: string;
  updatedAt: string;
  protocol?: 'tcp' | 'udp' | 'icmp' | 'all' | 'bgp' | 'ospf' | 'eigrp' | 'igmp' | 'pim';
  port?: number | string;
  bidirectional: boolean;
  description?: string;
  // Network protocol specific
  sourcePort?: string; // Physical port/interface name on source device
  targetPort?: string; // Physical port/interface name on target device
  bgpConfig?: BGPConfig;
  multicastConfig?: MulticastConfig;
  ospfArea?: string;
  ospfCost?: number;
  vlan?: number;
  mtu?: number;
}

// ============================================================================
// GROUP DEFINITION
// ============================================================================

export interface NodeGroup {
  id: GroupId;
  label: string;
  type: 'vpc' | 'az' | 'subnet' | 'cluster' | 'region' | 'account' | 'custom';
  style: GroupStyle;
  collapsed: boolean;
  locked: boolean;
  position: Position;
  dimensions: Dimensions;
  childIds: (NodeId | GroupId)[];
  metadata: { createdAt: string; updatedAt: string; notes?: string; tags: string[] };
}

export interface GroupStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: 'solid' | 'dashed' | 'dotted';
  borderRadius?: number;
  padding?: number;
}

// ============================================================================
// GRAPH DEFINITION
// ============================================================================

export interface InfraGraph {
  id: string;
  name: string;
  description: string;
  version: string;
  cloudProvider: 'aws' | 'azure' | 'gcp' | 'multi';
  region: string;
  nodes: Map<NodeId, BaseNode>;
  edges: Map<EdgeId, BaseEdge>;
  groups: Map<GroupId, NodeGroup>;
  viewport: Viewport;
  layoutConfig: LayoutConfig;
  validationState: ValidationState;
  metadata: GraphMetadata;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface LayoutConfig {
  algorithm: 'elk-layered' | 'elk-force' | 'elk-box' | 'dagre' | 'manual';
  direction: 'TB' | 'LR' | 'BT' | 'RL';
  spacing: { horizontal: number; vertical: number; layer: number };
  respectLocks: boolean;
  animate: boolean;
  animationDuration: number;
}

export interface GraphMetadata {
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  lastModifiedBy: string;
  tags: string[];
}

// ============================================================================
// VALIDATION TYPES
// ============================================================================

export interface ValidationState {
  isValid: boolean;
  isValidating: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  info: ValidationIssue[];
  lastValidated: string | null;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
  description?: string;
  nodeIds: NodeId[];
  edgeIds?: EdgeId[];
  suggestion?: string;
  autoFix?: { label: string; apply: () => void };
}

// ============================================================================
// UI STATE TYPES
// ============================================================================

export interface SelectionState {
  selectedNodeIds: Set<NodeId>;
  selectedEdgeIds: Set<EdgeId>;
  selectedGroupIds: Set<GroupId>;
  selectionBox?: Bounds;
}

export interface HistoryState {
  past: GraphSnapshot[];
  future: GraphSnapshot[];
  maxSize: number;
}

export interface GraphSnapshot {
  timestamp: string;
  action: string;
  nodes: Map<NodeId, BaseNode>;
  edges: Map<EdgeId, BaseEdge>;
  groups: Map<GroupId, NodeGroup>;
}
