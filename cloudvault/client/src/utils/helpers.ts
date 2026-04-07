import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { FileType } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getFileTypeColor(type: FileType): string {
  const colors: Record<FileType, string> = {
    image: 'text-emerald-400',
    video: 'text-purple-400',
    audio: 'text-pink-400',
    pdf: 'text-red-400',
    document: 'text-blue-400',
    other: 'text-slate-400',
  };
  return colors[type] || 'text-slate-400';
}

export function getFileTypeBg(type: FileType): string {
  const bgs: Record<FileType, string> = {
    image: 'bg-emerald-500/10 border-emerald-500/20',
    video: 'bg-purple-500/10 border-purple-500/20',
    audio: 'bg-pink-500/10 border-pink-500/20',
    pdf: 'bg-red-500/10 border-red-500/20',
    document: 'bg-blue-500/10 border-blue-500/20',
    other: 'bg-slate-500/10 border-slate-500/20',
  };
  return bgs[type] || 'bg-slate-500/10 border-slate-500/20';
}

export function truncate(str: string, length = 30): string {
  if (str.length <= length) return str;
  const ext = str.lastIndexOf('.');
  if (ext > 0 && str.length - ext <= 6) {
    const name = str.slice(0, ext);
    const extension = str.slice(ext);
    if (name.length > length - extension.length - 3) {
      return name.slice(0, length - extension.length - 3) + '...' + extension;
    }
  }
  return str.slice(0, length - 3) + '...';
}

export function getMimeIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.startsWith('video/')) return '🎬';
  if (mimeType.startsWith('audio/')) return '🎵';
  if (mimeType === 'application/pdf') return '📄';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return '📊';
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return '📑';
  if (mimeType.includes('document') || mimeType.includes('word')) return '📝';
  return '📁';
}

export function generateId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
