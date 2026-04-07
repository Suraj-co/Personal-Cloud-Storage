export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'user' | 'admin';
  storageUsed: number;
  storageLimit: number;
  preferences: { theme: string; defaultView: 'grid' | 'list'; emailNotifications: boolean };
  createdAt: string;
}

export type FileType = 'image' | 'video' | 'audio' | 'document' | 'pdf' | 'other';

export interface CloudFile {
  _id: string;
  name: string;
  originalName: string;
  description?: string;
  owner: string;
  folder?: string | null;
  cloudinaryId: string;
  cloudinaryUrl: string;
  secureUrl: string;
  thumbnailUrl?: string;
  fileType: FileType;
  mimeType: string;
  size: number;
  formattedSize: string;
  dimensions?: { width: number; height: number };
  duration?: number;
  tags: string[];
  aiTags: string[];
  ocrText?: string;
  aiSummary?: string;
  embeddingId?: string;
  fileHash?: string;
  isPublic: boolean;
  shareToken?: string;
  shareExpires?: string;
  isStarred: boolean;
  isTrashed: boolean;
  processingStatus: 'pending' | 'processing' | 'completed' | 'failed';
  downloadCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  _id: string;
  name: string;
  owner: string;
  parent?: string | null;
  color: string;
  icon: string;
  isStarred: boolean;
  isTrashed: boolean;
  path: string;
  createdAt: string;
}

export interface DashboardStats {
  storage: {
    used: number;
    limit: number;
    percent: number;
    byType: Record<string, { count: number; size: number }>;
  };
  files: { total: number; byType: Record<string, { count: number; size: number }> };
  duplicates: number;
  recentFiles: CloudFile[];
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  sources?: Array<{ fileId: string; fileName: string; snippet: string }>;
}

export interface ChatSession {
  _id: string;
  sessionId: string;
  title: string;
  file?: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface SearchResult extends CloudFile {
  relevanceScore?: number;
}

export interface DuplicateGroup {
  fileHash: string;
  files: Array<{ _id: string; name: string; size: number; createdAt: string }>;
  count: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: { page: number; limit: number; total: number; pages: number };
}

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadingFile {
  id: string;
  file: File;
  progress: number;
  status: UploadStatus;
  error?: string;
}
