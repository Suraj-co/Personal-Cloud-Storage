import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, CloudFile, Folder, UploadingFile } from '../types';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      setAuth: (user, token) => {
        localStorage.setItem('cv_token', token);
        set({ user, token, isAuthenticated: true });
      },
      logout: () => {
        localStorage.removeItem('cv_token');
        localStorage.removeItem('cv_user');
        set({ user: null, token: null, isAuthenticated: false });
      },
      updateUser: (updates) =>
        set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),
    }),
    {
      name: 'cv_auth',
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);

// ─── UI Store ─────────────────────────────────────────────────────────────────
interface UIState {
  sidebarOpen: boolean;
  viewMode: 'grid' | 'list';
  selectedFiles: string[];
  currentFolder: string | null;
  uploadQueue: UploadingFile[];
  searchQuery: string;
  setSidebarOpen: (open: boolean) => void;
  setViewMode: (mode: 'grid' | 'list') => void;
  toggleFileSelection: (id: string) => void;
  clearSelection: () => void;
  setSelectedFiles: (ids: string[]) => void;
  setCurrentFolder: (id: string | null) => void;
  addToUploadQueue: (file: UploadingFile) => void;
  updateUploadProgress: (id: string, progress: number, status?: UploadingFile['status']) => void;
  removeFromQueue: (id: string) => void;
  clearQueue: () => void;
  setSearchQuery: (q: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  viewMode: 'grid',
  selectedFiles: [],
  currentFolder: null,
  uploadQueue: [],
  searchQuery: '',
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setViewMode: (mode) => set({ viewMode: mode }),
  toggleFileSelection: (id) =>
    set((state) => ({
      selectedFiles: state.selectedFiles.includes(id)
        ? state.selectedFiles.filter((f) => f !== id)
        : [...state.selectedFiles, id],
    })),
  clearSelection: () => set({ selectedFiles: [] }),
  setSelectedFiles: (ids) => set({ selectedFiles: ids }),
  setCurrentFolder: (id) => set({ currentFolder: id }),
  addToUploadQueue: (file) =>
    set((state) => ({ uploadQueue: [...state.uploadQueue, file] })),
  updateUploadProgress: (id, progress, status) =>
    set((state) => ({
      uploadQueue: state.uploadQueue.map((f) =>
        f.id === id ? { ...f, progress, ...(status && { status }) } : f
      ),
    })),
  removeFromQueue: (id) =>
    set((state) => ({ uploadQueue: state.uploadQueue.filter((f) => f.id !== id) })),
  clearQueue: () => set({ uploadQueue: [] }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

// ─── File Store ───────────────────────────────────────────────────────────────
interface FileState {
  files: CloudFile[];
  folders: Folder[];
  setFiles: (files: CloudFile[]) => void;
  setFolders: (folders: Folder[]) => void;
  addFile: (file: CloudFile) => void;
  updateFile: (id: string, updates: Partial<CloudFile>) => void;
  removeFile: (id: string) => void;
  addFolder: (folder: Folder) => void;
  updateFolder: (id: string, updates: Partial<Folder>) => void;
  removeFolder: (id: string) => void;
}

export const useFileStore = create<FileState>((set) => ({
  files: [],
  folders: [],
  setFiles: (files) => set({ files }),
  setFolders: (folders) => set({ folders }),
  addFile: (file) => set((state) => ({ files: [file, ...state.files] })),
  updateFile: (id, updates) =>
    set((state) => ({ files: state.files.map((f) => (f._id === id ? { ...f, ...updates } : f)) })),
  removeFile: (id) => set((state) => ({ files: state.files.filter((f) => f._id !== id) })),
  addFolder: (folder) => set((state) => ({ folders: [folder, ...state.folders] })),
  updateFolder: (id, updates) =>
    set((state) => ({ folders: state.folders.map((f) => (f._id === id ? { ...f, ...updates } : f)) })),
  removeFolder: (id) => set((state) => ({ folders: state.folders.filter((f) => f._id !== id) })),
}));
