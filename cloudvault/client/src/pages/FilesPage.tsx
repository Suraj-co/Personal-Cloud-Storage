import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Grid, List, Filter, Trash2, Download, SortAsc, ChevronRight, Home } from 'lucide-react';
import { filesAPI, foldersAPI } from '../services/api';
import { CloudFile, Folder, FileType } from '../types';
import { cn } from '../utils/helpers';
import { useUIStore, useFileStore } from '../store';
import FileCard from '../components/files/FileCard';
import FilePreview from '../components/files/FilePreview';
import toast from 'react-hot-toast';

const FILE_TYPES: { label: string; value: string }[] = [
  { label: 'All', value: 'all' },
  { label: 'Images', value: 'image' },
  { label: 'Videos', value: 'video' },
  { label: 'Audio', value: 'audio' },
  { label: 'PDFs', value: 'pdf' },
  { label: 'Docs', value: 'document' },
];

export default function FilesPage() {
  const { folderId } = useParams();
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [previewFile, setPreviewFile] = useState<CloudFile | null>(null);
  const [breadcrumb, setBreadcrumb] = useState<Array<{ _id: string; name: string }>>([]);

  const { viewMode, setViewMode, selectedFiles, toggleFileSelection, clearSelection, setCurrentFolder } = useUIStore();
  const { files, folders, setFiles, setFolders, removeFile } = useFileStore();
  const qc = useQueryClient();

  useEffect(() => {
    setCurrentFolder(folderId || null);
  }, [folderId, setCurrentFolder]);

  const { isLoading, refetch } = useQuery({
    queryKey: ['folder-contents', folderId, typeFilter, sortBy],
    queryFn: async () => {
      const id = folderId || 'root';
      const res = await foldersAPI.getContents(id);
      setFiles(res.data.data.files);
      setFolders(res.data.data.folders);
      setBreadcrumb(res.data.data.breadcrumb || []);
      return res.data.data;
    },
  });

  const handleBulkDelete = async () => {
    if (!selectedFiles.length) return;
    try {
      await filesAPI.bulkDelete(selectedFiles);
      selectedFiles.forEach((id) => removeFile(id));
      clearSelection();
      toast.success(`${selectedFiles.length} files deleted`);
    } catch { toast.error('Bulk delete failed'); }
  };

  const filteredFiles = typeFilter === 'all' ? files : files.filter((f) => f.fileType === typeFilter);
  const navigate = (useParams as any);

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-text-muted">
        <a href="/files" className="flex items-center gap-1 hover:text-text-primary transition-colors"><Home className="w-3.5 h-3.5" />My Files</a>
        {breadcrumb.map((crumb) => (
          <span key={crumb._id} className="flex items-center gap-2">
            <ChevronRight className="w-3 h-3" />
            <a href={`/files/${crumb._id}`} className="hover:text-text-primary transition-colors">{crumb.name}</a>
          </span>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* File type filter */}
        <div className="flex bg-surface border border-border rounded-lg p-0.5 gap-0.5">
          {FILE_TYPES.map((t) => (
            <button key={t.value} onClick={() => setTypeFilter(t.value)}
              className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-all', typeFilter === t.value ? 'bg-accent text-white shadow-sm' : 'text-text-muted hover:text-text-primary')}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {selectedFiles.length > 0 && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
              <span className="text-xs text-text-muted">{selectedFiles.length} selected</span>
              <button onClick={handleBulkDelete} className="btn-danger text-xs h-8 flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5" />Delete
              </button>
              <button onClick={clearSelection} className="btn-ghost text-xs h-8">Clear</button>
            </motion.div>
          )}

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
            className="input h-8 text-xs w-36 bg-surface">
            <option value="createdAt">Date Added</option>
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="updatedAt">Last Modified</option>
          </select>

          <div className="flex bg-surface border border-border rounded-lg p-0.5">
            <button onClick={() => setViewMode('grid')} className={cn('p-1.5 rounded transition-colors', viewMode === 'grid' ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary')}>
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setViewMode('list')} className={cn('p-1.5 rounded transition-colors', viewMode === 'list' ? 'bg-accent text-white' : 'text-text-muted hover:text-text-primary')}>
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className={cn('gap-4', viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6' : 'space-y-2')}>
          {[...Array(12)].map((_, i) => (
            <div key={i} className={cn('bg-panel border border-border rounded-xl animate-pulse', viewMode === 'grid' ? 'h-48' : 'h-14')} />
          ))}
        </div>
      ) : (folders.length === 0 && filteredFiles.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-2xl bg-surface border border-border flex items-center justify-center mb-4">
            <Filter className="w-8 h-8 text-text-muted" />
          </div>
          <p className="text-text-secondary font-medium mb-1">No files here</p>
          <p className="text-text-muted text-sm">Upload files or create a folder to get started</p>
        </div>
      ) : (
        <>
          {/* Folders */}
          {folders.length > 0 && (
            <div className="mb-6">
              <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">Folders</h3>
              <div className={cn('gap-3', viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6' : 'space-y-2')}>
                {folders.map((folder) => (
                  <FileCard key={folder._id} folder={folder} viewMode={viewMode} onNavigate={(id) => { window.location.href = `/files/${id}`; }} onRefresh={refetch} />
                ))}
              </div>
            </div>
          )}

          {/* Files */}
          {filteredFiles.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">
                Files ({filteredFiles.length})
              </h3>
              <div className={cn('gap-3', viewMode === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6' : 'space-y-2')}>
                <AnimatePresence>
                  {filteredFiles.map((file) => (
                    <FileCard key={file._id} file={file} viewMode={viewMode}
                      selected={selectedFiles.includes(file._id)}
                      onSelect={() => toggleFileSelection(file._id)}
                      onOpen={() => setPreviewFile(file)}
                      onRefresh={refetch} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </>
      )}

      {/* Preview modal */}
      {previewFile && <FilePreview file={previewFile} onClose={() => setPreviewFile(null)} />}
    </div>
  );
}
