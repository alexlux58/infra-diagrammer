import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind CSS classes with clsx
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generate a unique ID
 */
export function generateId(prefix: string = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

/**
 * Format currency
 */
export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Calculate CIDR information
 */
export function parseCidr(cidr: string): {
  network: string;
  prefix: number;
  totalHosts: number;
  usableHosts: number;
  firstHost: string;
  lastHost: string;
  broadcast: string;
} | null {
  const match = cidr.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);
  if (!match) return null;
  
  const [, a, b, c, d, prefix] = match.map(Number);
  const ip = (a << 24) | (b << 16) | (c << 8) | d;
  const prefixNum = prefix;
  const mask = ~((1 << (32 - prefixNum)) - 1);
  const network = ip & mask;
  const broadcast = network | ~mask;
  const totalHosts = Math.pow(2, 32 - prefixNum);
  const usableHosts = Math.max(0, totalHosts - 2);
  
  const toIp = (n: number) =>
    `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
  
  return {
    network: toIp(network >>> 0),
    prefix: prefixNum,
    totalHosts,
    usableHosts,
    firstHost: toIp((network + 1) >>> 0),
    lastHost: toIp((broadcast - 1) >>> 0),
    broadcast: toIp(broadcast >>> 0),
  };
}

/**
 * Generate subnet CIDRs from a parent CIDR
 */
export function generateSubnetCidrs(
  parentCidr: string,
  count: number,
  newPrefix: number
): string[] {
  const parsed = parseCidr(parentCidr);
  if (!parsed) return [];
  
  const results: string[] = [];
  const [a, b, c, d] = parsed.network.split('.').map(Number);
  const baseIp = (a << 24) | (b << 16) | (c << 8) | d;
  const subnetSize = Math.pow(2, 32 - newPrefix);
  
  for (let i = 0; i < count; i++) {
    const subnetIp = baseIp + i * subnetSize;
    const subnetStr = `${(subnetIp >>> 24) & 255}.${(subnetIp >>> 16) & 255}.${(subnetIp >>> 8) & 255}.${subnetIp & 255}/${newPrefix}`;
    results.push(subnetStr);
  }
  
  return results;
}
