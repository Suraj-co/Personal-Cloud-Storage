import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cv_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('cv_token');
      localStorage.removeItem('cv_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth ────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data: object) => api.put('/auth/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/password', data),
};

// ─── Files ───────────────────────────────────────────────────────────────────
export const filesAPI = {
  upload: (formData: FormData, onProgress?: (p: number) => void) =>
    api.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (e.total && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    }),
  getAll: (params?: object) => api.get('/files', { params }),
  getOne: (id: string) => api.get(`/files/${id}`),
  rename: (id: string, name: string) => api.put(`/files/${id}/rename`, { name }),
  move: (id: string, folderId: string | null) => api.put(`/files/${id}/move`, { folderId }),
  star: (id: string) => api.put(`/files/${id}/star`),
  trash: (id: string) => api.put(`/files/${id}/trash`),
  delete: (id: string) => api.delete(`/files/${id}`),
  bulkDelete: (fileIds: string[]) => api.delete('/files/bulk', { data: { fileIds } }),
  updateTags: (id: string, tags: string[]) => api.put(`/files/${id}/tags`, { tags }),
  share: (id: string, expiresIn?: number) => api.post(`/files/${id}/share`, { expiresIn }),
  revokeShare: (id: string) => api.delete(`/files/${id}/share`),
};

// ─── Folders ─────────────────────────────────────────────────────────────────
export const foldersAPI = {
  create: (data: { name: string; parentId?: string; color?: string }) =>
    api.post('/folders', data),
  getAll: (params?: object) => api.get('/folders', { params }),
  getContents: (id: string) => api.get(`/folders/${id}/contents`),
  update: (id: string, data: object) => api.put(`/folders/${id}`, data),
  star: (id: string) => api.put(`/folders/${id}/star`),
  trash: (id: string) => api.put(`/folders/${id}/trash`),
  delete: (id: string) => api.delete(`/folders/${id}`),
};

// ─── Dashboard ───────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
  getAnalytics: () => api.get('/dashboard/analytics'),
  getSuggestions: () => api.get('/dashboard/suggestions'),
};

// ─── AI ──────────────────────────────────────────────────────────────────────
export const aiAPI = {
  search: (query: string, fileType?: string, limit?: number) =>
    api.post('/ai/search', { query, fileType, limit }),
  chat: (message: string, fileId?: string, sessionId?: string) =>
    api.post('/ai/chat', { message, fileId, sessionId }),
  getChatHistory: () => api.get('/ai/chat/history'),
  getChatSession: (sessionId: string) => api.get(`/ai/chat/${sessionId}`),
  performOCR: (fileId: string) => api.post(`/ai/ocr/${fileId}`),
  autoTag: (fileId: string) => api.post(`/ai/tag/${fileId}`),
  imageEdit: (data: { fileId: string; operation: string; prompt?: string }) =>
    api.post('/ai/image-edit', data),
  summarize: (fileId: string) => api.post(`/ai/summarize/${fileId}`),
  findDuplicates: () => api.get('/ai/duplicates'),
};

// ─── Share ───────────────────────────────────────────────────────────────────
export const shareAPI = {
  getShared: (token: string) => api.get(`/share/${token}`),
};

export default api;
