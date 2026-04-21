import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getMagnitudeColor(magnitude: number): string {
  if (magnitude >= 7.0) return "text-red-400";
  if (magnitude >= 6.0) return "text-orange-400";
  if (magnitude >= 5.0) return "text-amber-400";
  if (magnitude >= 4.0) return "text-yellow-400";
  return "text-green-400";
}

export function getMagnitudeBg(magnitude: number): string {
  if (magnitude >= 7.0) return "bg-red-500/20 border-red-500/40";
  if (magnitude >= 6.0) return "bg-orange-500/20 border-orange-500/40";
  if (magnitude >= 5.0) return "bg-amber-500/20 border-amber-500/40";
  if (magnitude >= 4.0) return "bg-yellow-500/20 border-yellow-500/40";
  return "bg-green-500/10 border-green-500/30";
}

export function getMagnitudeLabel(magnitude: number): string {
  if (magnitude >= 8.0) return "Great";
  if (magnitude >= 7.0) return "Major";
  if (magnitude >= 6.0) return "Strong";
  if (magnitude >= 5.0) return "Moderate";
  if (magnitude >= 4.0) return "Light";
  if (magnitude >= 3.0) return "Minor";
  return "Micro";
}

export function getAlertColor(level: string): string {
  switch (level) {
    case "red": return "text-red-400";
    case "orange": return "text-orange-400";
    case "yellow": return "text-yellow-400";
    default: return "text-green-400";
  }
}

export function getAlertBg(level: string): string {
  switch (level) {
    case "red": return "bg-red-500/20 border-red-500/40";
    case "orange": return "bg-orange-500/20 border-orange-500/40";
    case "yellow": return "bg-yellow-500/20 border-yellow-500/40";
    default: return "bg-green-500/10 border-green-500/30";
  }
}

export function getRiskLevelColor(level: string): string {
  switch (level) {
    case "critical": return "text-red-400";
    case "high": return "text-orange-400";
    case "moderate": return "text-yellow-400";
    default: return "text-green-400";
  }
}

export function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

export function isRecent(timestamp: number): boolean {
  return Date.now() - timestamp < 24 * 60 * 60 * 1000;
}

export function formatDepth(depth: number): string {
  return `${depth.toFixed(1)} km`;
}
