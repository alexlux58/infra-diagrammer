// ============================================================================
// TERRAFORM IMPORT UTILITIES
// ============================================================================

import { v4 as uuidv4 } from 'uuid';
import type { 
  BaseNode, 
  BaseEdge, 
  NodeId, 
  EdgeId, 
  ResourceType,
  Position,
} from '@/types/graph';

// ============================================================================
// TERRAFORM RESOURCE TYPE MAPPING
// ============================================================================

const TERRAFORM_TO_NODE_TYPE: Record<string, ResourceType> = {
  // Networking
  'aws_vpc': 'vpc',
  'aws_subnet': 'subnet',
  'aws_internet_gateway': 'igw',
  'aws_nat_gateway': 'nat',
  'aws_route_table': 'route-table',
  'aws_route_table_association': 'route-table',
  'aws_vpc_endpoint': 'vpc-endpoint',
  'aws_ec2_transit_gateway': 'transit-gateway',
  'aws_vpc_peering_connection': 'vpc-peering',
  'aws_eip': 'elastic-ip',
  'aws_vpn_gateway': 'vpn',
  
  // Compute
  'aws_instance': 'ec2',
  'aws_launch_template': 'launch-template',
  'aws_autoscaling_group': 'asg',
  'aws_lambda_function': 'lambda',
  'aws_ecs_cluster': 'ecs',
  'aws_ecs_service': 'ecs-service',
  'aws_ecs_task_definition': 'ecs-task',
  'aws_eks_cluster': 'eks',
  
  // Database
  'aws_db_instance': 'rds',
  'aws_rds_cluster': 'aurora',
  'aws_dynamodb_table': 'dynamodb',
  'aws_elasticache_cluster': 'elasticache',
  'aws_elasticache_replication_group': 'elasticache',
  'aws_docdb_cluster': 'documentdb',
  'aws_neptune_cluster': 'neptune',
  'aws_redshift_cluster': 'redshift',
  
  // Storage
  'aws_s3_bucket': 's3',
  'aws_efs_file_system': 'efs',
  'aws_fsx_lustre_file_system': 'fsx',
  'aws_fsx_windows_file_system': 'fsx',
  'aws_ebs_volume': 'ebs',
  
  // Security
  'aws_security_group': 'security-group',
  'aws_network_acl': 'nacl',
  'aws_wafv2_web_acl': 'waf',
  'aws_waf_web_acl': 'waf',
  'aws_kms_key': 'kms',
  'aws_secretsmanager_secret': 'secrets-manager',
  'aws_iam_role': 'iam-role',
  'aws_iam_policy': 'iam-policy',
  'aws_acm_certificate': 'certificate',
  
  // Load Balancing
  'aws_lb': 'alb',
  'aws_alb': 'alb',
  'aws_elb': 'clb',
  'aws_lb_target_group': 'target-group',
  'aws_cloudfront_distribution': 'cloudfront',
  'aws_apigatewayv2_api': 'api-gateway',
  'aws_api_gateway_rest_api': 'api-gateway',
  'aws_route53_zone': 'route53',
  
  // Monitoring
  'aws_cloudwatch_log_group': 'cloudwatch',
  'aws_cloudwatch_metric_alarm': 'cloudwatch-alarm',
  'aws_sns_topic': 'sns',
  'aws_sqs_queue': 'sqs',
  'aws_cloudwatch_event_rule': 'eventbridge',
  'aws_cloudtrail': 'cloudtrail',
  
  // Integration
  'aws_sfn_state_machine': 'step-functions',
  'aws_msk_cluster': 'msk',
  'aws_kinesis_stream': 'kinesis',
  
  // Analytics
  'aws_athena_workgroup': 'athena',
  'aws_glue_catalog_database': 'glue',
  'aws_emr_cluster': 'emr',
  
  // ML
  'aws_sagemaker_endpoint': 'sagemaker',
};

// ============================================================================
// TERRAFORM PLAN JSON TYPES
// ============================================================================

interface TerraformPlanResource {
  address: string;
  mode: 'managed' | 'data';
  type: string;
  name: string;
  provider_name: string;
  values: Record<string, unknown>;
  depends_on?: string[];
}

interface TerraformPlanJson {
  format_version: string;
  terraform_version: string;
  planned_values?: {
    root_module?: {
      resources?: TerraformPlanResource[];
      child_modules?: {
        address: string;
        resources?: TerraformPlanResource[];
      }[];
    };
  };
  prior_state?: {
    values?: {
      root_module?: {
        resources?: TerraformPlanResource[];
        child_modules?: {
          address: string;
          resources?: TerraformPlanResource[];
        }[];
      };
    };
  };
}

interface TerraformStateJson {
  version: number;
  terraform_version: string;
  resources: {
    mode: string;
    type: string;
    name: string;
    provider: string;
    instances: {
      attributes: Record<string, unknown>;
      dependencies?: string[];
    }[];
  }[];
}

// ============================================================================
// IMPORT RESULT
// ============================================================================

export interface ImportResult {
  nodes: BaseNode[];
  edges: BaseEdge[];
  errors: string[];
  warnings: string[];
}

// ============================================================================
// IMPORT FUNCTIONS
// ============================================================================

/**
 * Import from Terraform Plan JSON (terraform show -json plan.out)
 */
export function importTerraformPlan(planJson: TerraformPlanJson): ImportResult {
  const nodes: BaseNode[] = [];
  const edges: BaseEdge[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const resourceAddressToNodeId = new Map<string, NodeId>();
  
  // Collect all resources from planned_values and prior_state
  const allResources: TerraformPlanResource[] = [];
  
  // From planned_values
  if (planJson.planned_values?.root_module?.resources) {
    allResources.push(...planJson.planned_values.root_module.resources);
  }
  if (planJson.planned_values?.root_module?.child_modules) {
    planJson.planned_values.root_module.child_modules.forEach((module) => {
      if (module.resources) {
        allResources.push(...module.resources);
      }
    });
  }
  
  // From prior_state (existing resources)
  if (planJson.prior_state?.values?.root_module?.resources) {
    const existingAddresses = new Set(allResources.map((r) => r.address));
    planJson.prior_state.values.root_module.resources.forEach((resource) => {
      if (!existingAddresses.has(resource.address)) {
        allResources.push(resource);
      }
    });
  }
  
  // Process resources
  allResources.forEach((resource, index) => {
    if (resource.mode !== 'managed') return;
    
    const nodeType = TERRAFORM_TO_NODE_TYPE[resource.type];
    if (!nodeType) {
      warnings.push(`Unknown resource type: ${resource.type} (${resource.address})`);
      return;
    }
    
    const nodeId = `${nodeType}-${uuidv4().slice(0, 8)}` as NodeId;
    resourceAddressToNodeId.set(resource.address, nodeId);
    
    // Calculate position in a grid layout
    const col = index % 5;
    const row = Math.floor(index / 5);
    const position: Position = {
      x: 100 + col * 180,
      y: 100 + row * 150,
    };
    
    // Extract properties based on resource type
    const properties = extractProperties(resource.type, resource.values);
    
    const node: BaseNode = {
      id: nodeId,
      type: nodeType,
      position,
      dimensions: getDefaultDimensions(nodeType),
      label: resource.name || resource.type,
      locked: false,
      hidden: false,
      zIndex: index,
      handles: [
        { id: 'top', type: 'target', position: 'top' },
        { id: 'bottom', type: 'source', position: 'bottom' },
      ],
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: 'import',
        notes: `Imported from Terraform: ${resource.address}`,
        tags: [],
        terraformId: resource.address,
      },
      properties,
    };
    
    nodes.push(node);
  });
  
  // Create edges based on dependencies
  allResources.forEach((resource) => {
    const sourceNodeId = resourceAddressToNodeId.get(resource.address);
    if (!sourceNodeId) return;
    
    resource.depends_on?.forEach((depAddress) => {
      const targetNodeId = resourceAddressToNodeId.get(depAddress);
      if (targetNodeId) {
        const edgeId = `edge-${uuidv4().slice(0, 8)}` as EdgeId;
        edges.push({
          id: edgeId,
          source: targetNodeId,
          target: sourceNodeId,
          type: 'references',
          animated: false,
          metadata: {
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            bidirectional: false,
            description: 'Terraform dependency',
          },
        });
      }
    });
  });
  
  // Create edges based on resource references in values
  allResources.forEach((resource) => {
    const sourceNodeId = resourceAddressToNodeId.get(resource.address);
    if (!sourceNodeId) return;
    
    const referencedIds = findResourceReferences(resource.values, resourceAddressToNodeId);
    referencedIds.forEach((targetNodeId) => {
      if (targetNodeId !== sourceNodeId) {
        const edgeId = `edge-${uuidv4().slice(0, 8)}` as EdgeId;
        edges.push({
          id: edgeId,
          source: targetNodeId,
          target: sourceNodeId,
          type: 'connects',
          animated: false,
          metadata: {
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            bidirectional: false,
          },
        });
      }
    });
  });
  
  return { nodes, edges, errors, warnings };
}

/**
 * Import from Terraform State JSON (terraform show -json)
 */
export function importTerraformState(stateJson: TerraformStateJson): ImportResult {
  const nodes: BaseNode[] = [];
  const edges: BaseEdge[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  const resourceAddressToNodeId = new Map<string, NodeId>();
  
  let index = 0;
  
  stateJson.resources.forEach((resource) => {
    if (resource.mode !== 'managed') return;
    
    const nodeType = TERRAFORM_TO_NODE_TYPE[resource.type];
    if (!nodeType) {
      warnings.push(`Unknown resource type: ${resource.type}`);
      return;
    }
    
    resource.instances.forEach((instance, instanceIndex) => {
      const nodeId = `${nodeType}-${uuidv4().slice(0, 8)}` as NodeId;
      const address = `${resource.type}.${resource.name}${resource.instances.length > 1 ? `[${instanceIndex}]` : ''}`;
      resourceAddressToNodeId.set(address, nodeId);
      
      const col = index % 5;
      const row = Math.floor(index / 5);
      const position: Position = {
        x: 100 + col * 180,
        y: 100 + row * 150,
      };
      
      const properties = extractProperties(resource.type, instance.attributes);
      
      const node: BaseNode = {
        id: nodeId,
        type: nodeType,
        position,
        dimensions: getDefaultDimensions(nodeType),
        label: resource.name,
        locked: false,
        hidden: false,
        zIndex: index,
        handles: [
          { id: 'top', type: 'target', position: 'top' },
          { id: 'bottom', type: 'source', position: 'bottom' },
        ],
        metadata: {
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          createdBy: 'import',
          notes: `Imported from Terraform state: ${address}`,
          tags: [],
          terraformId: address,
          awsArn: instance.attributes.arn as string | undefined,
        },
        properties,
      };
      
      nodes.push(node);
      
      // Create edges based on dependencies
      instance.dependencies?.forEach((depAddress) => {
        const targetNodeId = resourceAddressToNodeId.get(depAddress);
        if (targetNodeId) {
          const edgeId = `edge-${uuidv4().slice(0, 8)}` as EdgeId;
          edges.push({
            id: edgeId,
            source: targetNodeId,
            target: nodeId,
            type: 'references',
            animated: false,
            metadata: {
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              bidirectional: false,
            },
          });
        }
      });
      
      index++;
    });
  });
  
  return { nodes, edges, errors, warnings };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getDefaultDimensions(nodeType: ResourceType): { width: number; height: number } {
  switch (nodeType) {
    case 'vpc':
      return { width: 400, height: 300 };
    case 'subnet':
      return { width: 200, height: 150 };
    default:
      return { width: 80, height: 80 };
  }
}

function extractProperties(
  resourceType: string,
  values: Record<string, unknown>
): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  
  switch (resourceType) {
    case 'aws_vpc':
      props.cidrBlock = values.cidr_block;
      props.enableDnsHostnames = values.enable_dns_hostnames;
      props.enableDnsSupport = values.enable_dns_support;
      props.instanceTenancy = values.instance_tenancy;
      break;
      
    case 'aws_subnet':
      props.cidrBlock = values.cidr_block;
      props.availabilityZone = values.availability_zone;
      props.mapPublicIpOnLaunch = values.map_public_ip_on_launch;
      props.subnetType = values.map_public_ip_on_launch ? 'public' : 'private';
      break;
      
    case 'aws_instance':
      props.instanceType = values.instance_type;
      props.ami = values.ami;
      props.keyName = values.key_name;
      break;
      
    case 'aws_db_instance':
      props.engine = values.engine;
      props.engineVersion = values.engine_version;
      props.instanceClass = values.instance_class;
      props.allocatedStorage = values.allocated_storage;
      props.multiAz = values.multi_az;
      break;
      
    case 'aws_s3_bucket':
      props.bucketName = values.bucket;
      props.versioning = values.versioning;
      break;
      
    case 'aws_security_group':
      props.description = values.description;
      props.ingressRules = values.ingress;
      props.egressRules = values.egress;
      break;
      
    case 'aws_lb':
      props.scheme = values.internal ? 'internal' : 'internet-facing';
      props.loadBalancerType = values.load_balancer_type;
      break;
      
    case 'aws_lambda_function':
      props.runtime = values.runtime;
      props.memorySize = values.memory_size;
      props.timeout = values.timeout;
      props.handler = values.handler;
      break;
      
    default:
      // Copy common properties
      if (values.name) props.name = values.name;
      if (values.description) props.description = values.description;
      if (values.tags) props.tags = values.tags;
  }
  
  return props;
}

function findResourceReferences(
  values: Record<string, unknown>,
  addressMap: Map<string, NodeId>
): NodeId[] {
  const foundIds: NodeId[] = [];
  
  function searchValue(value: unknown): void {
    if (typeof value === 'string') {
      // Check if the value matches any known resource address
      addressMap.forEach((nodeId, address) => {
        // Simple check for resource ID references
        if (value.includes(address) || address.includes(value)) {
          foundIds.push(nodeId);
        }
      });
    } else if (Array.isArray(value)) {
      value.forEach(searchValue);
    } else if (typeof value === 'object' && value !== null) {
      Object.values(value).forEach(searchValue);
    }
  }
  
  // Look for common reference fields
  const referenceFields = [
    'vpc_id', 'subnet_id', 'subnet_ids', 'security_group_ids', 
    'security_groups', 'target_group_arn', 'role_arn', 'bucket',
    'db_subnet_group_name', 'cluster_identifier', 'function_name',
  ];
  
  referenceFields.forEach((field) => {
    if (values[field]) {
      searchValue(values[field]);
    }
  });
  
  return [...new Set(foundIds)];
}

/**
 * Parse a Terraform file and detect its type
 */
export function detectTerraformFileType(content: string): 'plan' | 'state' | 'unknown' {
  try {
    const json = JSON.parse(content);
    
    if (json.format_version && (json.planned_values || json.prior_state)) {
      return 'plan';
    }
    
    if (json.version && json.resources && Array.isArray(json.resources)) {
      return 'state';
    }
    
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * Import Terraform JSON automatically detecting type
 */
export function importTerraform(content: string): ImportResult {
  const type = detectTerraformFileType(content);
  
  try {
    const json = JSON.parse(content);
    
    if (type === 'plan') {
      return importTerraformPlan(json as TerraformPlanJson);
    } else if (type === 'state') {
      return importTerraformState(json as TerraformStateJson);
    } else {
      return {
        nodes: [],
        edges: [],
        errors: ['Unable to determine Terraform file type. Expected plan or state JSON.'],
        warnings: [],
      };
    }
  } catch (error) {
    return {
      nodes: [],
      edges: [],
      errors: [`Failed to parse Terraform JSON: ${error}`],
      warnings: [],
    };
  }
}
