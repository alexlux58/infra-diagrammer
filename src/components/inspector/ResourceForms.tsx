// ============================================================================
// RESOURCE-SPECIFIC PROPERTY FORMS
// ============================================================================

import React from 'react';
import type { BaseNode, ResourceType } from '@/types/graph';

// ============================================================================
// FORM FIELD COMPONENTS
// ============================================================================

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  mono?: boolean;
  disabled?: boolean;
  hint?: string;
}

export function TextField({ 
  label, 
  value, 
  onChange, 
  placeholder, 
  mono,
  disabled,
  hint 
}: TextFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1">
        {label}
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 ${mono ? 'font-mono' : ''}`}
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}

export function SelectField({ label, value, onChange, options, disabled }: SelectFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1">
        {label}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

interface ToggleFieldProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function ToggleField({ label, description, checked, onChange, disabled }: ToggleFieldProps) {
  return (
    <label className="flex items-start justify-between">
      <div>
        <span className="text-sm text-slate-300">{label}</span>
        {description && <p className="text-xs text-slate-500">{description}</p>}
      </div>
      <button
        type="button"
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ml-2 ${
          checked ? 'bg-purple-500' : 'bg-slate-700'
        } ${disabled ? 'opacity-50' : ''}`}
      >
        <span
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
            checked ? 'left-5' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

export function NumberField({ label, value, onChange, min, max, step, disabled }: NumberFieldProps) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1">
        {label}
      </label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
      />
    </div>
  );
}

// ============================================================================
// RESOURCE-SPECIFIC FORMS
// ============================================================================

interface ResourceFormProps {
  node: BaseNode;
  onUpdate: (properties: Record<string, unknown>) => void;
}

// VPC Form
export function VPCForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    cidrBlock?: string;
    enableDnsHostnames?: boolean;
    enableDnsSupport?: boolean;
    instanceTenancy?: string;
  };

  return (
    <div className="space-y-4">
      <TextField
        label="CIDR Block"
        value={props.cidrBlock || '10.0.0.0/16'}
        onChange={(value) => onUpdate({ ...props, cidrBlock: value })}
        mono
        placeholder="10.0.0.0/16"
        hint="IPv4 CIDR block for the VPC"
      />
      <ToggleField
        label="DNS Hostnames"
        description="Enable DNS hostnames in the VPC"
        checked={props.enableDnsHostnames ?? true}
        onChange={(checked) => onUpdate({ ...props, enableDnsHostnames: checked })}
      />
      <ToggleField
        label="DNS Support"
        description="Enable DNS resolution in the VPC"
        checked={props.enableDnsSupport ?? true}
        onChange={(checked) => onUpdate({ ...props, enableDnsSupport: checked })}
      />
      <SelectField
        label="Instance Tenancy"
        value={props.instanceTenancy || 'default'}
        onChange={(value) => onUpdate({ ...props, instanceTenancy: value })}
        options={[
          { value: 'default', label: 'Default' },
          { value: 'dedicated', label: 'Dedicated' },
        ]}
      />
    </div>
  );
}

// Subnet Form
export function SubnetForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    cidrBlock?: string;
    availabilityZone?: string;
    subnetType?: string;
    mapPublicIpOnLaunch?: boolean;
  };

  return (
    <div className="space-y-4">
      <TextField
        label="CIDR Block"
        value={props.cidrBlock || '10.0.1.0/24'}
        onChange={(value) => onUpdate({ ...props, cidrBlock: value })}
        mono
        placeholder="10.0.1.0/24"
      />
      <TextField
        label="Availability Zone"
        value={props.availabilityZone || 'us-east-1a'}
        onChange={(value) => onUpdate({ ...props, availabilityZone: value })}
        placeholder="us-east-1a"
      />
      <SelectField
        label="Subnet Type"
        value={props.subnetType || 'private'}
        onChange={(value) => onUpdate({ ...props, subnetType: value })}
        options={[
          { value: 'public', label: 'Public' },
          { value: 'private', label: 'Private' },
          { value: 'isolated', label: 'Isolated' },
        ]}
      />
      <ToggleField
        label="Auto-assign Public IP"
        description="Automatically assign public IPs to instances"
        checked={props.mapPublicIpOnLaunch ?? false}
        onChange={(checked) => onUpdate({ ...props, mapPublicIpOnLaunch: checked })}
      />
    </div>
  );
}

// EC2 Form
export function EC2Form({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    instanceType?: string;
    ami?: string;
    keyName?: string;
    monitoring?: boolean;
    privateIp?: string;
    publicIp?: string;
  };

  return (
    <div className="space-y-4">
      <SelectField
        label="Instance Type"
        value={props.instanceType || 't3.micro'}
        onChange={(value) => onUpdate({ ...props, instanceType: value })}
        options={[
          { value: 't3.nano', label: 't3.nano (2 vCPU, 0.5 GB)' },
          { value: 't3.micro', label: 't3.micro (2 vCPU, 1 GB)' },
          { value: 't3.small', label: 't3.small (2 vCPU, 2 GB)' },
          { value: 't3.medium', label: 't3.medium (2 vCPU, 4 GB)' },
          { value: 't3.large', label: 't3.large (2 vCPU, 8 GB)' },
          { value: 'm5.large', label: 'm5.large (2 vCPU, 8 GB)' },
          { value: 'm5.xlarge', label: 'm5.xlarge (4 vCPU, 16 GB)' },
          { value: 'c5.large', label: 'c5.large (2 vCPU, 4 GB)' },
          { value: 'r5.large', label: 'r5.large (2 vCPU, 16 GB)' },
        ]}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Private IP"
          value={props.privateIp || ''}
          onChange={(value) => onUpdate({ ...props, privateIp: value })}
          mono
          placeholder="10.0.1.10"
          hint="From subnet CIDR"
        />
        <TextField
          label="Public IP"
          value={props.publicIp || ''}
          onChange={(value) => onUpdate({ ...props, publicIp: value })}
          mono
          placeholder="54.x.x.x"
          hint="Elastic IP"
        />
      </div>
      <TextField
        label="AMI ID"
        value={props.ami || ''}
        onChange={(value) => onUpdate({ ...props, ami: value })}
        mono
        placeholder="ami-0c55b159cbfafe1f0"
        hint="Amazon Machine Image ID"
      />
      <TextField
        label="Key Pair Name"
        value={props.keyName || ''}
        onChange={(value) => onUpdate({ ...props, keyName: value })}
        placeholder="my-key-pair"
      />
      <ToggleField
        label="Detailed Monitoring"
        description="Enable detailed CloudWatch monitoring"
        checked={props.monitoring ?? false}
        onChange={(checked) => onUpdate({ ...props, monitoring: checked })}
      />
    </div>
  );
}

// RDS Form
export function RDSForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    engine?: string;
    engineVersion?: string;
    instanceClass?: string;
    allocatedStorage?: number;
    multiAz?: boolean;
    publiclyAccessible?: boolean;
  };

  return (
    <div className="space-y-4">
      <SelectField
        label="Database Engine"
        value={props.engine || 'mysql'}
        onChange={(value) => onUpdate({ ...props, engine: value })}
        options={[
          { value: 'mysql', label: 'MySQL' },
          { value: 'postgres', label: 'PostgreSQL' },
          { value: 'mariadb', label: 'MariaDB' },
          { value: 'oracle-ee', label: 'Oracle Enterprise' },
          { value: 'sqlserver-ex', label: 'SQL Server Express' },
        ]}
      />
      <SelectField
        label="Instance Class"
        value={props.instanceClass || 'db.t3.micro'}
        onChange={(value) => onUpdate({ ...props, instanceClass: value })}
        options={[
          { value: 'db.t3.micro', label: 'db.t3.micro (2 vCPU, 1 GB)' },
          { value: 'db.t3.small', label: 'db.t3.small (2 vCPU, 2 GB)' },
          { value: 'db.t3.medium', label: 'db.t3.medium (2 vCPU, 4 GB)' },
          { value: 'db.m5.large', label: 'db.m5.large (2 vCPU, 8 GB)' },
          { value: 'db.r5.large', label: 'db.r5.large (2 vCPU, 16 GB)' },
        ]}
      />
      <NumberField
        label="Allocated Storage (GB)"
        value={props.allocatedStorage || 20}
        onChange={(value) => onUpdate({ ...props, allocatedStorage: value })}
        min={20}
        max={65536}
        step={1}
      />
      <ToggleField
        label="Multi-AZ Deployment"
        description="Create standby instance in different AZ"
        checked={props.multiAz ?? false}
        onChange={(checked) => onUpdate({ ...props, multiAz: checked })}
      />
      <ToggleField
        label="Publicly Accessible"
        description="Allow connections from outside the VPC"
        checked={props.publiclyAccessible ?? false}
        onChange={(checked) => onUpdate({ ...props, publiclyAccessible: checked })}
      />
    </div>
  );
}

// S3 Form
export function S3Form({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    versioning?: boolean;
    encryption?: boolean;
    publicAccess?: boolean;
    lifecycle?: boolean;
  };

  return (
    <div className="space-y-4">
      <ToggleField
        label="Versioning"
        description="Keep multiple versions of objects"
        checked={props.versioning ?? false}
        onChange={(checked) => onUpdate({ ...props, versioning: checked })}
      />
      <ToggleField
        label="Server-Side Encryption"
        description="Encrypt objects at rest"
        checked={props.encryption ?? true}
        onChange={(checked) => onUpdate({ ...props, encryption: checked })}
      />
      <ToggleField
        label="Block Public Access"
        description="Prevent public access to bucket"
        checked={props.publicAccess ?? false}
        onChange={(checked) => onUpdate({ ...props, publicAccess: checked })}
      />
    </div>
  );
}

// ALB Form
export function ALBForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    scheme?: string;
    ipAddressType?: string;
    deletionProtection?: boolean;
  };

  return (
    <div className="space-y-4">
      <SelectField
        label="Scheme"
        value={props.scheme || 'internet-facing'}
        onChange={(value) => onUpdate({ ...props, scheme: value })}
        options={[
          { value: 'internet-facing', label: 'Internet-facing' },
          { value: 'internal', label: 'Internal' },
        ]}
      />
      <SelectField
        label="IP Address Type"
        value={props.ipAddressType || 'ipv4'}
        onChange={(value) => onUpdate({ ...props, ipAddressType: value })}
        options={[
          { value: 'ipv4', label: 'IPv4' },
          { value: 'dualstack', label: 'Dual-stack (IPv4 + IPv6)' },
        ]}
      />
      <ToggleField
        label="Deletion Protection"
        description="Prevent accidental deletion"
        checked={props.deletionProtection ?? false}
        onChange={(checked) => onUpdate({ ...props, deletionProtection: checked })}
      />
    </div>
  );
}

// Lambda Form
export function LambdaForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    runtime?: string;
    memorySize?: number;
    timeout?: number;
    handler?: string;
  };

  return (
    <div className="space-y-4">
      <SelectField
        label="Runtime"
        value={props.runtime || 'nodejs18.x'}
        onChange={(value) => onUpdate({ ...props, runtime: value })}
        options={[
          { value: 'nodejs18.x', label: 'Node.js 18.x' },
          { value: 'nodejs20.x', label: 'Node.js 20.x' },
          { value: 'python3.11', label: 'Python 3.11' },
          { value: 'python3.12', label: 'Python 3.12' },
          { value: 'java17', label: 'Java 17' },
          { value: 'java21', label: 'Java 21' },
          { value: 'go1.x', label: 'Go 1.x' },
          { value: 'dotnet6', label: '.NET 6' },
        ]}
      />
      <NumberField
        label="Memory (MB)"
        value={props.memorySize || 128}
        onChange={(value) => onUpdate({ ...props, memorySize: value })}
        min={128}
        max={10240}
        step={64}
      />
      <NumberField
        label="Timeout (seconds)"
        value={props.timeout || 30}
        onChange={(value) => onUpdate({ ...props, timeout: value })}
        min={1}
        max={900}
      />
      <TextField
        label="Handler"
        value={props.handler || 'index.handler'}
        onChange={(value) => onUpdate({ ...props, handler: value })}
        placeholder="index.handler"
      />
    </div>
  );
}

// Security Group Form
export function SecurityGroupForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    description?: string;
  };

  return (
    <div className="space-y-4">
      <TextField
        label="Description"
        value={props.description || ''}
        onChange={(value) => onUpdate({ ...props, description: value })}
        placeholder="Security group description"
      />
      <div className="p-3 bg-slate-800/50 rounded-lg">
        <p className="text-xs text-slate-400">
          Ingress and egress rules can be configured after generating Terraform code.
        </p>
      </div>
    </div>
  );
}

// AWS Account Form
export function AWSAccountForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    accountId?: string;
    accountAlias?: string;
    environment?: string;
    organizationUnit?: string;
  };

  return (
    <div className="space-y-4">
      <TextField
        label="Account ID"
        value={props.accountId || ''}
        onChange={(value) => onUpdate({ ...props, accountId: value })}
        mono
        placeholder="123456789012"
        hint="12-digit AWS account ID"
      />
      <TextField
        label="Account Alias"
        value={props.accountAlias || ''}
        onChange={(value) => onUpdate({ ...props, accountAlias: value })}
        placeholder="my-account-alias"
      />
      <SelectField
        label="Environment"
        value={props.environment || 'development'}
        onChange={(value) => onUpdate({ ...props, environment: value })}
        options={[
          { value: 'production', label: 'Production' },
          { value: 'staging', label: 'Staging' },
          { value: 'development', label: 'Development' },
          { value: 'sandbox', label: 'Sandbox' },
        ]}
      />
      <TextField
        label="Organization Unit"
        value={props.organizationUnit || ''}
        onChange={(value) => onUpdate({ ...props, organizationUnit: value })}
        placeholder="ou-xxxx-xxxxxxxx"
      />
    </div>
  );
}

// Region Form
export function RegionForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    regionCode?: string;
    regionName?: string;
  };

  const regions = [
    { value: 'us-east-1', label: 'US East (N. Virginia)' },
    { value: 'us-east-2', label: 'US East (Ohio)' },
    { value: 'us-west-1', label: 'US West (N. California)' },
    { value: 'us-west-2', label: 'US West (Oregon)' },
    { value: 'eu-west-1', label: 'Europe (Ireland)' },
    { value: 'eu-west-2', label: 'Europe (London)' },
    { value: 'eu-west-3', label: 'Europe (Paris)' },
    { value: 'eu-central-1', label: 'Europe (Frankfurt)' },
    { value: 'eu-north-1', label: 'Europe (Stockholm)' },
    { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
    { value: 'ap-northeast-2', label: 'Asia Pacific (Seoul)' },
    { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
    { value: 'ap-southeast-2', label: 'Asia Pacific (Sydney)' },
    { value: 'ap-south-1', label: 'Asia Pacific (Mumbai)' },
    { value: 'sa-east-1', label: 'South America (São Paulo)' },
    { value: 'ca-central-1', label: 'Canada (Central)' },
  ];

  return (
    <div className="space-y-4">
      <SelectField
        label="Region"
        value={props.regionCode || 'us-east-1'}
        onChange={(value) => {
          const region = regions.find(r => r.value === value);
          onUpdate({ 
            ...props, 
            regionCode: value,
            regionName: region?.label.split('(')[1]?.replace(')', '') || value
          });
        }}
        options={regions}
      />
    </div>
  );
}

// Availability Zone Form
export function AvailabilityZoneForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    zoneName?: string;
    zoneId?: string;
    state?: string;
  };

  return (
    <div className="space-y-4">
      <TextField
        label="Zone Name"
        value={props.zoneName || ''}
        onChange={(value) => onUpdate({ ...props, zoneName: value })}
        mono
        placeholder="us-east-1a"
        hint="e.g., us-east-1a, us-east-1b"
      />
      <TextField
        label="Zone ID"
        value={props.zoneId || ''}
        onChange={(value) => onUpdate({ ...props, zoneId: value })}
        mono
        placeholder="use1-az1"
        hint="Optional: AWS zone ID"
      />
      <SelectField
        label="State"
        value={props.state || 'available'}
        onChange={(value) => onUpdate({ ...props, state: value })}
        options={[
          { value: 'available', label: 'Available' },
          { value: 'information', label: 'Information' },
          { value: 'impaired', label: 'Impaired' },
          { value: 'unavailable', label: 'Unavailable' },
        ]}
      />
    </div>
  );
}

// Network Device Form (Switch, Router, Firewall, Load Balancer)
export function NetworkDeviceForm({ node, onUpdate }: ResourceFormProps) {
  const props = node.properties as {
    hostname?: string;
    brand?: string;
    model?: string;
    managementIp?: string;
    serialNumber?: string;
    firmwareVersion?: string;
    ports?: Array<{
      id: string;
      name: string;
      interface: string;
      type: string;
      speed?: string;
      status: string;
      macAddress?: string;
      ipAddress?: string;
      subnet?: string;
      vlan?: number;
      description?: string;
    }>;
  };
  
  const metadata = node.metadata;
  const updateMetadata = (updates: Partial<typeof metadata>) => {
    // Update both properties and metadata for network devices
    const newProps = { ...props };
    const newMetadata = { ...metadata, ...updates };
    
    // Sync hostname, brand, model, ports to metadata
    if (updates.hostname !== undefined) newProps.hostname = updates.hostname as string;
    if (updates.brand !== undefined) newProps.brand = updates.brand as string;
    if (updates.model !== undefined) newProps.model = updates.model as string;
    if (updates.managementIp !== undefined) newProps.managementIp = updates.managementIp as string;
    if (updates.ports !== undefined) newProps.ports = updates.ports as any;
    
    onUpdate(newProps);
    // Also update node metadata through the updateNode function
    // This will be handled by the parent component
  };
  
  const addPort = () => {
    const ports = props.ports || [];
    const newPort = {
      id: `port-${Date.now()}`,
      name: `Port ${ports.length + 1}`,
      interface: `eth${ports.length}`,
      type: 'ethernet',
      speed: '1Gbps',
      status: 'up',
    };
    updateMetadata({ ports: [...ports, newPort] });
  };
  
  const updatePort = (portId: string, updates: Partial<typeof props.ports[0]>) => {
    const ports = (props.ports || []).map(p => 
      p.id === portId ? { ...p, ...updates } : p
    );
    updateMetadata({ ports });
  };
  
  const removePort = (portId: string) => {
    const ports = (props.ports || []).filter(p => p.id !== portId);
    updateMetadata({ ports });
  };
  
  return (
    <div className="space-y-4">
      <TextField
        label="Hostname"
        value={props.hostname || metadata.hostname || ''}
        onChange={(value) => {
          updateMetadata({ hostname: value });
          onUpdate({ ...props, hostname: value });
        }}
        placeholder="switch-01"
        hint="Device hostname"
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Brand"
          value={props.brand || metadata.brand || ''}
          onChange={(value) => {
            updateMetadata({ brand: value });
            onUpdate({ ...props, brand: value });
          }}
          placeholder="Cisco, Juniper, Generic"
          hint="Manufacturer"
        />
        <TextField
          label="Model"
          value={props.model || metadata.model || ''}
          onChange={(value) => {
            updateMetadata({ model: value });
            onUpdate({ ...props, model: value });
          }}
          placeholder="Catalyst 2960"
          hint="Device model"
        />
      </div>
      <TextField
        label="Management IP"
        value={props.managementIp || metadata.managementIp || ''}
        onChange={(value) => {
          updateMetadata({ managementIp: value });
          onUpdate({ ...props, managementIp: value });
        }}
        mono
        placeholder="192.168.1.1"
        hint="IP for device management"
      />
      <TextField
        label="Serial Number"
        value={props.serialNumber || ''}
        onChange={(value) => onUpdate({ ...props, serialNumber: value })}
        placeholder="SN123456789"
      />
      <TextField
        label="Firmware Version"
        value={props.firmwareVersion || ''}
        onChange={(value) => onUpdate({ ...props, firmwareVersion: value })}
        placeholder="15.2(4)S"
      />
      
      {/* Ports Section */}
      <div className="pt-4 border-t border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-medium text-slate-400">Ports & Interfaces</h4>
          <button
            onClick={addPort}
            className="px-2 py-1 text-xs bg-purple-500 hover:bg-purple-600 text-white rounded transition-colors"
          >
            + Add Port
          </button>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {(props.ports || []).map((port) => (
            <div key={port.id} className="p-3 bg-slate-800/50 rounded-lg border border-slate-700">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <TextField
                      label="Port Name"
                      value={port.name}
                      onChange={(value) => updatePort(port.id, { name: value })}
                      placeholder="Port 1"
                    />
                    <TextField
                      label="Interface"
                      value={port.interface}
                      onChange={(value) => updatePort(port.id, { interface: value })}
                      placeholder="eth0"
                      mono
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <SelectField
                      label="Type"
                      value={port.type}
                      onChange={(value) => updatePort(port.id, { type: value })}
                      options={[
                        { value: 'ethernet', label: 'Ethernet' },
                        { value: 'fiber', label: 'Fiber' },
                        { value: 'serial', label: 'Serial' },
                        { value: 'wireless', label: 'Wireless' },
                        { value: 'virtual', label: 'Virtual' },
                      ]}
                    />
                    <SelectField
                      label="Status"
                      value={port.status}
                      onChange={(value) => updatePort(port.id, { status: value })}
                      options={[
                        { value: 'up', label: 'Up' },
                        { value: 'down', label: 'Down' },
                        { value: 'unknown', label: 'Unknown' },
                      ]}
                    />
                  </div>
                  <TextField
                    label="Speed"
                    value={port.speed || ''}
                    onChange={(value) => updatePort(port.id, { speed: value })}
                    placeholder="1Gbps"
                    mono
                  />
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <TextField
                      label="IP Address"
                      value={port.ipAddress || ''}
                      onChange={(value) => updatePort(port.id, { ipAddress: value })}
                      placeholder="192.168.1.10"
                      mono
                    />
                    <TextField
                      label="MAC Address"
                      value={port.macAddress || ''}
                      onChange={(value) => updatePort(port.id, { macAddress: value })}
                      placeholder="00:11:22:33:44:55"
                      mono
                    />
                  </div>
                  <NumberField
                    label="VLAN"
                    value={port.vlan || 0}
                    onChange={(value) => updatePort(port.id, { vlan: value })}
                    min={0}
                    max={4094}
                  />
                </div>
                <button
                  onClick={() => removePort(port.id)}
                  className="ml-2 p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded transition-colors"
                  title="Remove port"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
          {(!props.ports || props.ports.length === 0) && (
            <p className="text-xs text-slate-500 text-center py-4">
              No ports configured. Click "Add Port" to add one.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// Generic Form for resources without specific forms
export function GenericForm({ node, onUpdate }: ResourceFormProps) {
  return (
    <div className="p-3 bg-slate-800/50 rounded-lg">
      <p className="text-xs text-slate-400 text-center">
        Configure this resource's properties in the generated Terraform code.
      </p>
    </div>
  );
}

// ============================================================================
// FORM SELECTOR
// ============================================================================

interface ResourceFormSelectorProps {
  node: BaseNode;
  onUpdate: (properties: Record<string, unknown>) => void;
}

export function ResourceFormSelector({ node, onUpdate }: ResourceFormSelectorProps) {
  const formMap: Partial<Record<ResourceType, React.FC<ResourceFormProps>>> = {
    'aws-account': AWSAccountForm,
    'region': RegionForm,
    'availability-zone': AvailabilityZoneForm,
    vpc: VPCForm,
    subnet: SubnetForm,
    ec2: EC2Form,
    rds: RDSForm,
    aurora: RDSForm,
    s3: S3Form,
    alb: ALBForm,
    nlb: ALBForm,
    lambda: LambdaForm,
    'security-group': SecurityGroupForm,
    // Network devices
    'network-switch': NetworkDeviceForm,
    'network-router': NetworkDeviceForm,
    'network-firewall': NetworkDeviceForm,
    'network-load-balancer': NetworkDeviceForm,
  };

  const FormComponent = formMap[node.type] || GenericForm;
  
  return <FormComponent node={node} onUpdate={onUpdate} />;
}
