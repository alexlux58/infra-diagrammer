# InfraDiagrammer - Visual Infrastructure as Code Editor

## Executive Summary

InfraDiagrammer is a visual Infrastructure as Code (IaC) editor that bridges the gap between text-based Terraform/HCL and interactive architecture diagrams. It enables engineers to design, visualize, and export cloud infrastructure through an intuitive drag-and-drop interface with AI-powered natural language generation.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Core Design Principles](#core-design-principles)
3. [Technology Stack](#technology-stack)
4. [Data Model](#data-model)
5. [Feature Specifications](#feature-specifications)
6. [Implementation Phases](#implementation-phases)
7. [API Design](#api-design)
8. [Security Considerations](#security-considerations)
9. [Performance Optimization](#performance-optimization)
10. [Testing Strategy](#testing-strategy)

---

## Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           InfraDiagrammer                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │   UI Layer      │  │   Canvas Layer  │  │   Panel Layer   │             │
│  │  ─────────────  │  │  ─────────────  │  │  ─────────────  │             │
│  │  • Toolbar      │  │  • React Flow   │  │  • Palette      │             │
│  │  • Menu Bar     │  │  • Custom Nodes │  │  • Inspector    │             │
│  │  • Status Bar   │  │  • Edge Router  │  │  • Wizard       │             │
│  │  • Modals       │  │  • Minimap      │  │  • Validation   │             │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘             │
│           │                    │                    │                       │
│           └────────────────────┼────────────────────┘                       │
│                                ▼                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                        State Management Layer                         │  │
│  │  ───────────────────────────────────────────────────────────────────  │  │
│  │  • Zustand Store (Graph State)                                        │  │
│  │  • React Query (Async Operations)                                     │  │
│  │  • Undo/Redo History Stack                                            │  │
│  │  • Selection Manager                                                  │  │
│  └────────────────────────────────┬─────────────────────────────────────┘  │
│                                   ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                         Core Engine Layer                             │  │
│  │  ───────────────────────────────────────────────────────────────────  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   Graph     │  │   Layout    │  │  Validator  │  │  Exporter   │  │  │
│  │  │   Engine    │  │   Engine    │  │   Engine    │  │   Engine    │  │  │
│  │  │  ─────────  │  │  ─────────  │  │  ─────────  │  │  ─────────  │  │  │
│  │  │  • CRUD Ops │  │  • ELK.js   │  │  • AWS Rules│  │  • HCL Gen  │  │  │
│  │  │  • Topology │  │  • Dagre    │  │  • Cost Est │  │  • PNG/SVG  │  │  │
│  │  │  • Grouping │  │  • Nested   │  │  • Security │  │  • JSON     │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                   ▼                                         │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                       Integration Layer                               │  │
│  │  ───────────────────────────────────────────────────────────────────  │  │
│  │  • Terraform Plan Parser       • AI/LLM Interface                     │  │
│  │  • AWS Pricing API             • LocalStack Integration               │  │
│  │  • CloudFormation Import       • Diagram-as-Code Export               │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Interaction Flow

```
User Action                    State Update                  Side Effects
────────────────────────────────────────────────────────────────────────────
                                                             
Drag Resource    ──────►  Update Node Position  ──────►  Persist to Storage
from Palette               in Graph Store                Re-route Edges
                                                         Update Minimap

Type Natural     ──────►  Parse with LLM        ──────►  Generate Nodes
Language                  Extract Resources              Run Auto-Layout
                          Build Graph                    Trigger Validation

Import TF Plan   ──────►  Parse JSON            ──────►  Build Graph
                          Map Resources                  Calculate Layout
                          Create Edges                   Display Diagram

Export Diagram   ──────►  Traverse Graph        ──────►  Generate HCL
                          Serialize State                Create Image
                          Package Assets                 Download File
```

---

## Core Design Principles

### 1. Graph-First Architecture
The diagram is a **view** of the underlying graph model, not the source of truth. This enables:
- Multiple view representations (diagram, tree, list)
- Consistent state across components
- Easy serialization/deserialization
- Undo/redo support

### 2. Separation of Concerns
```
┌─────────────────────────────────────────────────────────────┐
│  Presentation Layer (React Components)                       │
│  • Renders current state                                     │
│  • Captures user input                                       │
│  • Dispatches actions                                        │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  State Layer (Zustand Store)                                 │
│  • Single source of truth                                    │
│  • Immutable updates                                         │
│  • Selector-based subscriptions                              │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  Domain Layer (Core Engines)                                 │
│  • Business logic                                            │
│  • Validation rules                                          │
│  • Transformation utilities                                  │
└─────────────────────────────────────────────────────────────┘
```

### 3. Plugin-Based Resource System
New cloud resources can be added without modifying core code:
```typescript
// Resource plugins follow a standard interface
interface ResourcePlugin {
  type: string;
  category: ResourceCategory;
  icon: React.FC;
  defaultProps: Record<string, unknown>;
  validationRules: ValidationRule[];
  terraformMapping: TerraformMapping;
  renderNode: React.FC<NodeProps>;
  renderInspector: React.FC<InspectorProps>;
}
```

### 4. Offline-First with Optional Backend
- Core functionality works entirely in browser
- LocalStorage/IndexedDB for persistence
- Optional backend for:
  - Team collaboration
  - Terraform plan parsing (larger files)
  - AI inference (when API key not provided)

---

## Technology Stack

### Frontend Core
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **React 18+** | UI Framework | Concurrent features, Suspense, ecosystem |
| **TypeScript 5+** | Type Safety | Catch errors early, better DX |
| **Vite** | Build Tool | Fast HMR, ESM-native, optimized builds |
| **React Flow** | Diagram Engine | Battle-tested, extensible, performant |

### State Management
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **Zustand** | Global State | Minimal boilerplate, immer integration |
| **React Query** | Async State | Caching, background updates, optimistic UI |
| **Immer** | Immutable Updates | Natural mutation syntax, structural sharing |

### Layout & Visualization
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **ELK.js** | Auto-Layout | Best for hierarchical/nested structures |
| **Dagre** | Alternative Layout | Simpler, good for flat graphs |
| **D3.js** | Custom Visualizations | Force layouts, custom edge paths |

### UI Components
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **Tailwind CSS** | Styling | Utility-first, consistent design system |
| **shadcn/ui** | Component Library | Customizable, accessible, modern |
| **Framer Motion** | Animations | Declarative, performant, gesture support |
| **Lucide Icons** | Iconography | Consistent, extensive, tree-shakeable |

### Validation & Schema
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **Zod** | Schema Validation | TypeScript-first, great inference |
| **ts-pattern** | Pattern Matching | Exhaustive type checking |

### Export & Integration
| Technology | Purpose | Rationale |
|------------|---------|-----------|
| **html-to-image** | Image Export | DOM to PNG/SVG conversion |
| **hcl2-parser** | HCL Parsing | Read existing Terraform |
| **@cdktf/provider-aws** | Type Definitions | AWS resource type safety |

---

## Data Model

### Core Graph Schema

```typescript
// ============================================================================
// CORE TYPES
// ============================================================================

type NodeId = `${string}-${string}`; // Format: "type-uuid"
type EdgeId = `edge-${string}`;
type GroupId = `group-${string}`;

interface Position {
  x: number;
  y: number;
}

interface Dimensions {
  width: number;
  height: number;
}

// ============================================================================
// NODE DEFINITION
// ============================================================================

interface BaseNode {
  id: NodeId;
  type: ResourceType;
  position: Position;
  dimensions?: Dimensions;
  label: string;
  locked: boolean;
  selected: boolean;
  parentId?: NodeId | GroupId;  // For nesting (EC2 inside Subnet)
  zIndex?: number;
  metadata: NodeMetadata;
  properties: ResourceProperties;
}

interface NodeMetadata {
  createdAt: string;
  updatedAt: string;
  createdBy: 'user' | 'wizard' | 'import' | 'ai';
  notes?: string;
  tags: string[];
  estimatedCost?: CostEstimate;
}

// Resource-specific properties (discriminated union)
type ResourceProperties = 
  | VPCProperties
  | SubnetProperties
  | EC2Properties
  | RDSProperties
  | ALBProperties
  | SecurityGroupProperties
  | IGWProperties
  | NATProperties
  | RouteTableProperties
  | S3Properties
  | LambdaProperties
  | ECSProperties
  | EKSProperties;

// ============================================================================
// EDGE DEFINITION
// ============================================================================

interface BaseEdge {
  id: EdgeId;
  source: NodeId;
  target: NodeId;
  sourceHandle?: string;
  targetHandle?: string;
  type: EdgeType;
  label?: string;
  animated?: boolean;
  style?: EdgeStyle;
  metadata: EdgeMetadata;
}

type EdgeType = 
  | 'contains'      // Parent-child relationship (VPC contains Subnet)
  | 'connects'      // Network connection (EC2 → RDS)
  | 'routes'        // Routing relationship (RouteTable → IGW)
  | 'secures'       // Security association (SG → EC2)
  | 'references'    // Generic reference
  | 'peering'       // VPC peering
  | 'loadbalances'; // ALB → Target

interface EdgeMetadata {
  createdAt: string;
  protocol?: 'tcp' | 'udp' | 'icmp' | 'all';
  port?: number | string;
  bidirectional: boolean;
}

// ============================================================================
// GRAPH DEFINITION
// ============================================================================

interface InfraGraph {
  id: string;
  name: string;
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

interface NodeGroup {
  id: GroupId;
  label: string;
  type: 'vpc' | 'az' | 'subnet' | 'cluster' | 'custom';
  style: GroupStyle;
  collapsed: boolean;
  childIds: (NodeId | GroupId)[];
}

interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

interface LayoutConfig {
  algorithm: 'elk-layered' | 'elk-force' | 'dagre' | 'manual';
  direction: 'TB' | 'LR' | 'BT' | 'RL';
  spacing: { horizontal: number; vertical: number };
  respectLocks: boolean;
}

// ============================================================================
// RESOURCE-SPECIFIC PROPERTIES
// ============================================================================

interface VPCProperties {
  cidrBlock: string;
  enableDnsHostnames: boolean;
  enableDnsSupport: boolean;
  instanceTenancy: 'default' | 'dedicated';
  tags: Record<string, string>;
}

interface SubnetProperties {
  cidrBlock: string;
  availabilityZone: string;
  mapPublicIpOnLaunch: boolean;
  subnetType: 'public' | 'private' | 'isolated';
  tags: Record<string, string>;
}

interface EC2Properties {
  instanceType: string;
  ami: string;
  keyName?: string;
  userData?: string;
  iamInstanceProfile?: string;
  monitoring: boolean;
  tags: Record<string, string>;
}

interface SecurityGroupProperties {
  description: string;
  ingressRules: SecurityGroupRule[];
  egressRules: SecurityGroupRule[];
  tags: Record<string, string>;
}

interface SecurityGroupRule {
  protocol: 'tcp' | 'udp' | 'icmp' | '-1';
  fromPort: number;
  toPort: number;
  cidrBlocks?: string[];
  securityGroups?: string[];
  description?: string;
}

// ... Additional resource property interfaces
```

### Validation State Schema

```typescript
interface ValidationState {
  isValid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  info: ValidationIssue[];
  lastValidated: string;
}

interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code: ValidationCode;
  message: string;
  nodeIds: NodeId[];
  edgeIds?: EdgeId[];
  suggestion?: string;
  autoFix?: () => void;
}

type ValidationCode =
  | 'CIDR_OVERLAP'
  | 'MISSING_IGW_ROUTE'
  | 'MISSING_NAT_ROUTE'
  | 'OPEN_SECURITY_GROUP'
  | 'ORPHAN_RESOURCE'
  | 'AZ_MISMATCH'
  | 'MISSING_DEPENDENCY'
  | 'COST_WARNING'
  | 'BEST_PRACTICE';
```

---

## Feature Specifications

### Feature 1: Natural Language to Diagram

**User Story**: As a user, I want to describe my infrastructure in plain English and have it automatically generate a diagram.

**Flow**:
```
┌──────────────────────────────────────────────────────────────────────────┐
│  User Input: "Create a VPC with 2 public subnets and 2 private subnets  │
│  across 2 AZs. Add an ALB in public subnets pointing to EC2 in private  │
│  subnets with RDS in isolated subnets."                                  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  LLM Processing (Claude/GPT-4)                                           │
│  ─────────────────────────────────────────────────────────────────────── │
│  System Prompt: Extract AWS resources and relationships as JSON          │
│  Output Schema: { resources: [], relationships: [], configuration: {} }  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  Resource Extraction Result                                              │
│  ─────────────────────────────────────────────────────────────────────── │
│  {                                                                       │
│    "resources": [                                                        │
│      { "type": "vpc", "id": "main-vpc", "cidr": "10.0.0.0/16" },        │
│      { "type": "subnet", "id": "pub-1a", "az": "a", "public": true },   │
│      { "type": "subnet", "id": "pub-1b", "az": "b", "public": true },   │
│      { "type": "subnet", "id": "priv-1a", "az": "a", "public": false }, │
│      { "type": "subnet", "id": "priv-1b", "az": "b", "public": false }, │
│      { "type": "alb", "id": "web-alb" },                                │
│      { "type": "ec2", "id": "app-1", "count": 2 },                      │
│      { "type": "rds", "id": "db-1", "multiAz": true }                   │
│    ],                                                                    │
│    "relationships": [                                                    │
│      { "from": "pub-*", "to": "main-vpc", "type": "contains" },         │
│      { "from": "alb", "to": "pub-*", "type": "placement" },             │
│      { "from": "alb", "to": "app-*", "type": "routes" },                │
│      { "from": "app-*", "to": "db-1", "type": "connects" }              │
│    ]                                                                     │
│  }                                                                       │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  Graph Builder                                                           │
│  ─────────────────────────────────────────────────────────────────────── │
│  • Create node instances with default properties                         │
│  • Apply CIDR calculations (subnet sizing)                               │
│  • Create edge instances                                                 │
│  • Infer missing resources (IGW, NAT, Route Tables)                     │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  Layout Engine (ELK.js)                                                  │
│  ─────────────────────────────────────────────────────────────────────── │
│  • Calculate optimal positions                                           │
│  • Handle nesting (subnets inside VPC)                                   │
│  • Route edges around obstacles                                          │
│  • Apply AZ column alignment                                             │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│  Rendered Diagram                                                        │
│  ─────────────────────────────────────────────────────────────────────── │
│  ┌─────────────────────────────────────────────────────────────────┐    │
│  │  VPC (10.0.0.0/16)                                              │    │
│  │  ┌─────────────────────┐    ┌─────────────────────┐             │    │
│  │  │   AZ-a              │    │   AZ-b              │             │    │
│  │  │ ┌─────┐  ┌─────┐   │    │ ┌─────┐  ┌─────┐   │             │    │
│  │  │ │Pub-a│  │Priv-a│  │    │ │Pub-b│  │Priv-b│  │             │    │
│  │  │ │[ALB]│  │[EC2] │  │    │ │[ALB]│  │[EC2] │  │             │    │
│  │  │ └──┬──┘  └──┬───┘  │    │ └──┬──┘  └──┬───┘  │             │    │
│  │  └────┼────────┼──────┘    └────┼────────┼──────┘             │    │
│  │       │        │                │        │                     │    │
│  │       └────────┼────────────────┼────────┘                     │    │
│  │                │                │                              │    │
│  │           ┌────▼────────────────▼────┐                        │    │
│  │           │     RDS (Multi-AZ)       │                        │    │
│  │           └──────────────────────────┘                        │    │
│  └─────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Feature 2: Interactive Diagram Editor

**Capabilities**:

| Interaction | Behavior |
|-------------|----------|
| **Drag node** | Updates position, re-routes connected edges |
| **Resize group** | Adjusts contained nodes, maintains constraints |
| **Draw edge** | Creates connection, validates compatibility |
| **Select multiple** | Box select or Ctrl+click for bulk operations |
| **Copy/Paste** | Duplicates with new IDs, offset position |
| **Undo/Redo** | Full history with command pattern |
| **Zoom/Pan** | Smooth viewport manipulation |
| **Minimap** | Overview navigation for large diagrams |

**Keyboard Shortcuts**:
```
Ctrl+Z        Undo
Ctrl+Shift+Z  Redo
Ctrl+C        Copy selected
Ctrl+V        Paste
Ctrl+A        Select all
Delete        Remove selected
Ctrl+G        Group selected
Ctrl+Shift+G  Ungroup
Ctrl+L        Auto-layout
Ctrl+S        Save
Ctrl+E        Export menu
```

### Feature 3: Infrastructure Wizard

**Wizard Flow**:
```
Step 1: Region & VPC
├── Select AWS Region
├── VPC CIDR (with calculator)
└── Enable DNS settings

Step 2: Availability Zones
├── Number of AZs (1-3)
└── AZ selection (us-east-1a, 1b, 1c)

Step 3: Subnet Design
├── Subnets per AZ
├── Public/Private/Isolated split
├── CIDR auto-calculation
└── NAT strategy (per-AZ / centralized / none)

Step 4: Connectivity
├── Internet Gateway (auto for public)
├── NAT Gateway placement
├── VPC Endpoints (S3, DynamoDB, etc.)
└── VPN/Direct Connect (optional)

Step 5: Compute Layer
├── EC2 instances
├── Auto Scaling Groups
├── ECS/EKS clusters
└── Lambda functions

Step 6: Data Layer
├── RDS instances
├── ElastiCache
├── S3 buckets
└── DynamoDB tables

Step 7: Load Balancing
├── ALB/NLB configuration
├── Target group mapping
└── Health check settings

Step 8: Security
├── Security group generation
├── NACL configuration
└── IAM roles (basic)

[Generate Diagram] → Produces complete infrastructure
```

### Feature 4: Terraform Integration

**Import Capabilities**:
```typescript
// Supported import sources
type ImportSource = 
  | { type: 'terraform-plan'; data: TerraformPlanJson }
  | { type: 'terraform-state'; data: TerraformStateJson }
  | { type: 'terraform-graph'; data: string }  // DOT format
  | { type: 'cloudformation'; data: CloudFormationTemplate }
  | { type: 'diagram-json'; data: InfraGraph };

// Resource mapping
const terraformToNode: Record<string, ResourceType> = {
  'aws_vpc': 'vpc',
  'aws_subnet': 'subnet',
  'aws_instance': 'ec2',
  'aws_db_instance': 'rds',
  'aws_lb': 'alb',
  'aws_security_group': 'security-group',
  'aws_internet_gateway': 'igw',
  'aws_nat_gateway': 'nat',
  'aws_route_table': 'route-table',
  'aws_s3_bucket': 's3',
  'aws_lambda_function': 'lambda',
  'aws_ecs_cluster': 'ecs',
  'aws_eks_cluster': 'eks',
  // ... 50+ mappings
};
```

**Export Capabilities**:
```typescript
// Supported export formats
type ExportFormat = 
  | { type: 'terraform-hcl'; options: HclExportOptions }
  | { type: 'terraform-json'; options: JsonExportOptions }
  | { type: 'cloudformation'; options: CfnExportOptions }
  | { type: 'diagram-json'; options: JsonExportOptions }
  | { type: 'image-png'; options: ImageExportOptions }
  | { type: 'image-svg'; options: ImageExportOptions }
  | { type: 'drawio'; options: DrawioExportOptions };

interface HclExportOptions {
  moduleStructure: 'flat' | 'modular';
  includeVariables: boolean;
  includeOutputs: boolean;
  providerConfig: boolean;
  formatting: 'terraform-fmt' | 'raw';
}
```

### Feature 5: Real-Time Validation

**Validation Rules**:

```typescript
const awsValidationRules: ValidationRule[] = [
  // Network Validation
  {
    id: 'cidr-overlap',
    severity: 'error',
    check: (graph) => {
      const subnets = getNodesByType(graph, 'subnet');
      const overlaps = findCidrOverlaps(subnets);
      return overlaps.map(([a, b]) => ({
        code: 'CIDR_OVERLAP',
        message: `Subnet ${a.label} overlaps with ${b.label}`,
        nodeIds: [a.id, b.id],
        suggestion: 'Adjust CIDR blocks to eliminate overlap'
      }));
    }
  },
  
  // Routing Validation
  {
    id: 'public-subnet-igw',
    severity: 'warning',
    check: (graph) => {
      const publicSubnets = getNodesByType(graph, 'subnet')
        .filter(n => n.properties.subnetType === 'public');
      const igws = getNodesByType(graph, 'igw');
      
      return publicSubnets
        .filter(subnet => !hasRouteToIgw(graph, subnet, igws))
        .map(subnet => ({
          code: 'MISSING_IGW_ROUTE',
          message: `Public subnet ${subnet.label} has no route to Internet Gateway`,
          nodeIds: [subnet.id],
          suggestion: 'Add a route table with 0.0.0.0/0 → IGW',
          autoFix: () => createIgwRoute(graph, subnet)
        }));
    }
  },
  
  // Security Validation
  {
    id: 'open-security-group',
    severity: 'warning',
    check: (graph) => {
      const sgs = getNodesByType(graph, 'security-group');
      
      return sgs
        .filter(sg => hasOpenIngressRule(sg))
        .map(sg => ({
          code: 'OPEN_SECURITY_GROUP',
          message: `Security group ${sg.label} allows 0.0.0.0/0 ingress`,
          nodeIds: [sg.id],
          suggestion: 'Restrict source CIDR to known IPs or security groups'
        }));
    }
  },
  
  // Best Practices
  {
    id: 'multi-az-rds',
    severity: 'info',
    check: (graph) => {
      const rdsInstances = getNodesByType(graph, 'rds');
      
      return rdsInstances
        .filter(rds => !rds.properties.multiAz)
        .map(rds => ({
          code: 'BEST_PRACTICE',
          message: `RDS instance ${rds.label} is not Multi-AZ`,
          nodeIds: [rds.id],
          suggestion: 'Enable Multi-AZ for production workloads'
        }));
    }
  },
  
  // Cost Warnings
  {
    id: 'nat-per-az-cost',
    severity: 'info',
    check: (graph) => {
      const nats = getNodesByType(graph, 'nat');
      if (nats.length > 1) {
        const monthlyCost = nats.length * 45; // ~$45/month per NAT
        return [{
          code: 'COST_WARNING',
          message: `${nats.length} NAT Gateways will cost ~$${monthlyCost}/month`,
          nodeIds: nats.map(n => n.id),
          suggestion: 'Consider centralized NAT for non-production'
        }];
      }
      return [];
    }
  }
];
```

---

## Implementation Phases

### Phase 1: Core Foundation (Weeks 1-2)

**Deliverables**:
- [ ] Project scaffolding with Vite + React + TypeScript
- [ ] Base React Flow canvas with zoom/pan
- [ ] Custom node components for 5 core resources (VPC, Subnet, EC2, RDS, ALB)
- [ ] Basic edge rendering
- [ ] Zustand store for graph state
- [ ] Save/load to localStorage
- [ ] PNG export

**Success Criteria**:
- Can create nodes via drag-drop
- Can connect nodes with edges
- Can save and reload diagram
- Can export as image

### Phase 2: Layout & Nesting (Weeks 3-4)

**Deliverables**:
- [ ] ELK.js integration for auto-layout
- [ ] Nested node support (EC2 inside Subnet inside VPC)
- [ ] Group/ungroup functionality
- [ ] AZ column alignment
- [ ] Edge routing around obstacles
- [ ] Minimap component
- [ ] Undo/redo system

**Success Criteria**:
- Auto-layout produces clean diagrams
- Nested resources display correctly
- Can undo/redo any operation

### Phase 3: Resource Library (Weeks 5-6)

**Deliverables**:
- [ ] Complete AWS resource library (30+ types)
- [ ] Resource property inspectors
- [ ] AWS official icons integration
- [ ] Resource search/filter in palette
- [ ] Drag-drop from palette
- [ ] Resource templates/presets

**Success Criteria**:
- All common AWS resources available
- Can edit resource properties
- Palette is searchable and organized

### Phase 4: Wizard & AI (Weeks 7-8)

**Deliverables**:
- [ ] Infrastructure wizard component
- [ ] Step-by-step guided flow
- [ ] CIDR calculator
- [ ] Natural language input
- [ ] LLM integration (Claude API)
- [ ] Generated diagram from description

**Success Criteria**:
- Wizard generates valid infrastructure
- Natural language produces accurate diagrams
- CIDR calculations are correct

### Phase 5: Validation & Export (Weeks 9-10)

**Deliverables**:
- [ ] Validation engine with AWS rules
- [ ] Real-time validation display
- [ ] Auto-fix suggestions
- [ ] Terraform HCL export
- [ ] Terraform JSON export
- [ ] SVG export with styling
- [ ] CloudFormation export (basic)

**Success Criteria**:
- Validation catches common errors
- Exported Terraform is valid HCL
- Exports maintain visual fidelity

### Phase 6: Import & Polish (Weeks 11-12)

**Deliverables**:
- [ ] Terraform plan JSON import
- [ ] Terraform state import
- [ ] Cost estimation integration
- [ ] Keyboard shortcuts
- [ ] Accessibility improvements
- [ ] Performance optimization
- [ ] Documentation & examples

**Success Criteria**:
- Can import existing Terraform
- Cost estimates are reasonable
- App is performant with 100+ nodes

---

## API Design

### Graph Operations API

```typescript
// Core CRUD operations
interface GraphOperations {
  // Nodes
  addNode(node: Partial<BaseNode>): NodeId;
  updateNode(id: NodeId, updates: Partial<BaseNode>): void;
  removeNode(id: NodeId): void;
  getNode(id: NodeId): BaseNode | undefined;
  getNodes(): BaseNode[];
  getNodesByType(type: ResourceType): BaseNode[];
  
  // Edges
  addEdge(edge: Partial<BaseEdge>): EdgeId;
  updateEdge(id: EdgeId, updates: Partial<BaseEdge>): void;
  removeEdge(id: EdgeId): void;
  getEdge(id: EdgeId): BaseEdge | undefined;
  getEdges(): BaseEdge[];
  getConnectedEdges(nodeId: NodeId): BaseEdge[];
  
  // Groups
  createGroup(nodeIds: NodeId[], options?: GroupOptions): GroupId;
  dissolveGroup(groupId: GroupId): void;
  addToGroup(groupId: GroupId, nodeIds: NodeId[]): void;
  removeFromGroup(groupId: GroupId, nodeIds: NodeId[]): void;
  
  // Bulk operations
  batchUpdate(operations: GraphOperation[]): void;
  clear(): void;
  
  // Queries
  findPath(from: NodeId, to: NodeId): NodeId[];
  getDescendants(nodeId: NodeId): NodeId[];
  getAncestors(nodeId: NodeId): NodeId[];
}
```

### Layout API

```typescript
interface LayoutEngine {
  // Apply layout to entire graph
  layoutGraph(
    graph: InfraGraph, 
    options?: LayoutOptions
  ): Promise<Map<NodeId, Position>>;
  
  // Layout subset of nodes
  layoutSubgraph(
    graph: InfraGraph, 
    nodeIds: NodeId[], 
    options?: LayoutOptions
  ): Promise<Map<NodeId, Position>>;
  
  // Calculate positions without applying
  calculateLayout(
    graph: InfraGraph, 
    options?: LayoutOptions
  ): Promise<LayoutResult>;
}

interface LayoutOptions {
  algorithm: LayoutAlgorithm;
  direction: 'TB' | 'LR' | 'BT' | 'RL';
  nodeSpacing: number;
  layerSpacing: number;
  respectLocks: boolean;
  animate: boolean;
  animationDuration: number;
}

interface LayoutResult {
  positions: Map<NodeId, Position>;
  dimensions: Map<NodeId, Dimensions>;
  edgePaths: Map<EdgeId, Point[]>;
}
```

### Export API

```typescript
interface ExportEngine {
  // Terraform exports
  toTerraformHcl(graph: InfraGraph, options?: HclOptions): string;
  toTerraformJson(graph: InfraGraph, options?: JsonOptions): object;
  
  // Image exports
  toPng(viewport: HTMLElement, options?: ImageOptions): Promise<Blob>;
  toSvg(viewport: HTMLElement, options?: ImageOptions): Promise<string>;
  
  // Data exports
  toJson(graph: InfraGraph): string;
  toDrawio(graph: InfraGraph): string;
  
  // CloudFormation
  toCloudFormation(graph: InfraGraph): object;
}
```

---

## Security Considerations

### Data Security
- **Local-first**: All data stored client-side by default
- **No telemetry**: No usage data sent without consent
- **API key handling**: Never stored in code, environment variables only
- **Export sanitization**: Strip sensitive data (passwords, keys) from exports

### Input Validation
- **Schema validation**: All imports validated against Zod schemas
- **Sanitization**: HTML/script injection prevention in labels
- **Size limits**: Maximum node/edge counts to prevent DoS

### LLM Security
- **Prompt injection prevention**: Sanitize user input before LLM
- **Output validation**: Validate LLM output against expected schema
- **Rate limiting**: Prevent excessive API calls

---

## Performance Optimization

### Rendering Optimization
```typescript
// Virtualization for large graphs
const VirtualizedCanvas: React.FC = () => {
  const visibleNodes = useVisibleNodes(); // Only nodes in viewport
  const visibleEdges = useVisibleEdges();
  
  return (
    <ReactFlow
      nodes={visibleNodes}
      edges={visibleEdges}
      // React Flow handles virtualization internally
      onlyRenderVisibleElements
    />
  );
};

// Memoized node components
const MemoizedNode = React.memo(CustomNode, (prev, next) => {
  return (
    prev.data.label === next.data.label &&
    prev.selected === next.selected &&
    prev.dragging === next.dragging
  );
});
```

### State Optimization
```typescript
// Selective subscriptions with Zustand
const useNodePosition = (id: NodeId) => {
  return useStore(
    useCallback(
      (state) => state.nodes.get(id)?.position,
      [id]
    ),
    shallow
  );
};

// Batch updates
const batchUpdateNodes = (updates: NodeUpdate[]) => {
  useStore.setState(
    produce((draft) => {
      updates.forEach(({ id, changes }) => {
        const node = draft.nodes.get(id);
        if (node) Object.assign(node, changes);
      });
    })
  );
};
```

### Layout Optimization
```typescript
// Web Worker for layout calculations
const layoutWorker = new Worker(
  new URL('./layout.worker.ts', import.meta.url)
);

const calculateLayoutAsync = (graph: InfraGraph): Promise<LayoutResult> => {
  return new Promise((resolve) => {
    layoutWorker.postMessage({ type: 'CALCULATE', graph });
    layoutWorker.onmessage = (e) => resolve(e.data);
  });
};

// layout.worker.ts
self.onmessage = async (e) => {
  if (e.data.type === 'CALCULATE') {
    const result = await elkLayout(e.data.graph);
    self.postMessage(result);
  }
};
```

---

## Testing Strategy

### Unit Tests
```typescript
// Graph operations
describe('GraphEngine', () => {
  it('should add node with generated ID', () => {
    const graph = createGraph();
    const id = graph.addNode({ type: 'ec2', label: 'Web Server' });
    
    expect(id).toMatch(/^ec2-[a-z0-9]+$/);
    expect(graph.getNode(id)).toBeDefined();
  });
  
  it('should remove node and connected edges', () => {
    const graph = createGraph();
    const ec2 = graph.addNode({ type: 'ec2' });
    const rds = graph.addNode({ type: 'rds' });
    const edge = graph.addEdge({ source: ec2, target: rds });
    
    graph.removeNode(ec2);
    
    expect(graph.getNode(ec2)).toBeUndefined();
    expect(graph.getEdge(edge)).toBeUndefined();
  });
});

// Validation rules
describe('ValidationEngine', () => {
  it('should detect CIDR overlap', () => {
    const graph = createGraphWithOverlappingSubnets();
    const result = validate(graph);
    
    expect(result.errors).toContainEqual(
      expect.objectContaining({ code: 'CIDR_OVERLAP' })
    );
  });
});
```

### Integration Tests
```typescript
// Terraform export
describe('TerraformExport', () => {
  it('should generate valid HCL', async () => {
    const graph = createSampleGraph();
    const hcl = exportToHcl(graph);
    
    // Write to temp file and validate
    const tempFile = await writeTempFile(hcl);
    const result = await exec(`terraform validate ${tempFile}`);
    
    expect(result.exitCode).toBe(0);
  });
});

// Layout engine
describe('LayoutEngine', () => {
  it('should not overlap nodes', async () => {
    const graph = createRandomGraph(50);
    const result = await calculateLayout(graph);
    
    const overlaps = findOverlappingNodes(result.positions);
    expect(overlaps).toHaveLength(0);
  });
});
```

### E2E Tests
```typescript
// Playwright tests
test('create diagram from wizard', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-testid="wizard-button"]');
  
  // Fill wizard
  await page.fill('[name="vpcCidr"]', '10.0.0.0/16');
  await page.selectOption('[name="azCount"]', '2');
  await page.click('[data-testid="next-step"]');
  // ... continue wizard
  
  await page.click('[data-testid="generate"]');
  
  // Verify diagram
  const nodes = await page.locator('[data-testid="flow-node"]').count();
  expect(nodes).toBeGreaterThan(5);
});
```

---

## Appendix: Resource Type Registry

```typescript
const resourceRegistry: ResourceDefinition[] = [
  // Networking
  { type: 'vpc', category: 'networking', icon: VpcIcon, ... },
  { type: 'subnet', category: 'networking', icon: SubnetIcon, ... },
  { type: 'igw', category: 'networking', icon: IgwIcon, ... },
  { type: 'nat', category: 'networking', icon: NatIcon, ... },
  { type: 'route-table', category: 'networking', icon: RouteTableIcon, ... },
  { type: 'vpc-endpoint', category: 'networking', icon: VpcEndpointIcon, ... },
  { type: 'transit-gateway', category: 'networking', icon: TgwIcon, ... },
  { type: 'vpc-peering', category: 'networking', icon: PeeringIcon, ... },
  
  // Compute
  { type: 'ec2', category: 'compute', icon: Ec2Icon, ... },
  { type: 'asg', category: 'compute', icon: AsgIcon, ... },
  { type: 'lambda', category: 'compute', icon: LambdaIcon, ... },
  { type: 'ecs', category: 'compute', icon: EcsIcon, ... },
  { type: 'eks', category: 'compute', icon: EksIcon, ... },
  { type: 'fargate', category: 'compute', icon: FargateIcon, ... },
  
  // Database
  { type: 'rds', category: 'database', icon: RdsIcon, ... },
  { type: 'aurora', category: 'database', icon: AuroraIcon, ... },
  { type: 'dynamodb', category: 'database', icon: DynamoIcon, ... },
  { type: 'elasticache', category: 'database', icon: ElasticacheIcon, ... },
  { type: 'documentdb', category: 'database', icon: DocumentDbIcon, ... },
  
  // Storage
  { type: 's3', category: 'storage', icon: S3Icon, ... },
  { type: 'efs', category: 'storage', icon: EfsIcon, ... },
  { type: 'fsx', category: 'storage', icon: FsxIcon, ... },
  
  // Security
  { type: 'security-group', category: 'security', icon: SgIcon, ... },
  { type: 'nacl', category: 'security', icon: NaclIcon, ... },
  { type: 'waf', category: 'security', icon: WafIcon, ... },
  { type: 'kms', category: 'security', icon: KmsIcon, ... },
  
  // Load Balancing
  { type: 'alb', category: 'loadbalancing', icon: AlbIcon, ... },
  { type: 'nlb', category: 'loadbalancing', icon: NlbIcon, ... },
  { type: 'cloudfront', category: 'loadbalancing', icon: CloudfrontIcon, ... },
  { type: 'api-gateway', category: 'loadbalancing', icon: ApiGwIcon, ... },
  
  // Monitoring
  { type: 'cloudwatch', category: 'monitoring', icon: CloudwatchIcon, ... },
  { type: 'sns', category: 'monitoring', icon: SnsIcon, ... },
  { type: 'sqs', category: 'monitoring', icon: SqsIcon, ... },
];
```
