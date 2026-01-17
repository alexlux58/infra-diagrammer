import React, { memo } from 'react';
import { EdgeProps, getBezierPath, EdgeLabelRenderer } from '@xyflow/react';
import { cn } from '@/lib/utils';
import type { EdgeMetadata, BGPConfig, MulticastConfig } from '@/types/graph';

// ============================================================================
// ENHANCED EDGE COMPONENT WITH DETAILED LABELS
// ============================================================================

interface EnhancedEdgeData {
  edgeType: string;
  metadata: EdgeMetadata;
}

export const EnhancedEdge = memo(({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  data,
  selected,
}: EdgeProps<EnhancedEdgeData>) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const metadata = data?.metadata || ({} as EdgeMetadata);
  const edgeType = data?.edgeType || 'connects';

  // Get port names from metadata
  const sourcePort = metadata.sourcePort || '';
  const targetPort = metadata.targetPort || '';
  
  // Get IP addresses
  const sourceIp = metadata.sourcePort ? '' : ''; // Will be populated from node
  const targetIp = metadata.targetPort ? '' : ''; // Will be populated from node
  
  // Get protocol-specific info
  const bgpConfig = metadata.bgpConfig as BGPConfig | undefined;
  const multicastConfig = metadata.multicastConfig as MulticastConfig | undefined;
  const vlan = metadata.vlan;
  const protocol = metadata.protocol;
  const port = metadata.port;

  // Determine edge color based on type
  const getEdgeColor = () => {
    switch (edgeType) {
      case 'bgp-peer':
      case 'bgp-session':
        return '#3B82F6'; // Blue for BGP
      case 'multicast':
        return '#10B981'; // Green for multicast
      case 'ospf':
        return '#F59E0B'; // Orange for OSPF
      case 'eigrp':
        return '#8B5CF6'; // Purple for EIGRP
      case 'static-route':
        return '#64748B'; // Gray for static
      case 'routes':
        return '#EC4899'; // Pink for routing
      case 'secures':
        return '#EF4444'; // Red for security
      default:
        return selected ? '#8B5CF6' : '#64748b';
    }
  };

  // Determine stroke width
  const strokeWidth = selected ? 3 : (edgeType.includes('bgp') || edgeType === 'multicast' ? 2.5 : 2);

  // Build label text
  const buildLabel = () => {
    const parts: string[] = [];

    // Port information
    if (sourcePort && targetPort) {
      parts.push(`${sourcePort} → ${targetPort}`);
    } else if (sourcePort) {
      parts.push(`Port: ${sourcePort}`);
    } else if (targetPort) {
      parts.push(`→ ${targetPort}`);
    }

    // BGP information
    if (bgpConfig) {
      const asnInfo = `AS${bgpConfig.localAsn} ↔ AS${bgpConfig.remoteAsn}`;
      parts.push(asnInfo);
      if (bgpConfig.sessionType) {
        parts.push(bgpConfig.sessionType.toUpperCase());
      }
    }

    // Multicast information
    if (multicastConfig) {
      parts.push(`MC: ${multicastConfig.groupAddress}`);
      if (multicastConfig.protocol) {
        parts.push(multicastConfig.protocol.toUpperCase());
      }
    }

    // OSPF information
    if (edgeType === 'ospf') {
      if (metadata.ospfArea) {
        parts.push(`Area: ${metadata.ospfArea}`);
      }
      if (metadata.ospfCost !== undefined) {
        parts.push(`Cost: ${metadata.ospfCost}`);
      }
    }

    // VLAN information
    if (vlan !== undefined && vlan > 0) {
      parts.push(`VLAN ${vlan}`);
    }

    // Protocol and port
    if (protocol && protocol !== 'all') {
      parts.push(protocol.toUpperCase());
    }
    if (port) {
      parts.push(`Port ${port}`);
    }

    // IP addresses (if available in metadata)
    if (metadata.description && metadata.description.includes('IP:')) {
      const ipMatch = metadata.description.match(/IP:\s*([\d.]+)/);
      if (ipMatch) {
        parts.push(ipMatch[1]);
      }
    }

    return parts.length > 0 ? parts.join(' • ') : edgeType.replace(/-/g, ' ').toUpperCase();
  };

  const labelText = buildLabel();
  const edgeColor = getEdgeColor();

  return (
    <>
      <path
        id={id}
        style={{
          ...style,
          stroke: edgeColor,
          strokeWidth,
        }}
        className={cn(
          'react-flow__edge-path',
          selected && 'react-flow__edge-selected',
          (edgeType.includes('bgp') || edgeType === 'multicast') && 'animate-pulse'
        )}
        d={edgePath}
        markerEnd={markerEnd}
      />
      
      {/* Enhanced Label */}
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          <div
            className={cn(
              'px-2 py-1 rounded-md text-xs font-medium shadow-lg border',
              'bg-slate-900/95 backdrop-blur-sm',
              'border-slate-700',
              selected && 'ring-2 ring-purple-500',
              'max-w-[200px] text-center',
              'break-words'
            )}
            style={{
              color: edgeColor,
              borderColor: edgeColor + '40',
            }}
          >
            {/* Main label */}
            <div className="text-[10px] leading-tight font-semibold">
              {labelText}
            </div>
            
            {/* Additional details in smaller text */}
            {(bgpConfig || multicastConfig || vlan) && (
              <div className="mt-1 pt-1 border-t border-slate-700/50 text-[9px] text-slate-400">
                {bgpConfig && (
                  <div>
                    {bgpConfig.keepalive && `Keepalive: ${bgpConfig.keepalive}s`}
                    {bgpConfig.holdTime && ` • Hold: ${bgpConfig.holdTime}s`}
                  </div>
                )}
                {multicastConfig && multicastConfig.rpAddress && (
                  <div>RP: {multicastConfig.rpAddress}</div>
                )}
                {metadata.mtu && (
                  <div>MTU: {metadata.mtu}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
});

EnhancedEdge.displayName = 'EnhancedEdge';
