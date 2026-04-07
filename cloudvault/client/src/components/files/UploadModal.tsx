import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, CheckCircle, AlertCircle, Cloud, FileText } from 'lucide-react';
import { filesAPI } from '../../services/api';
import { useUIStore, useFileStore } from '../../store';
import { cn, formatBytes, generateId } from '../../utils/helpers';
import toast from 'react-hot-toast';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
}

interface FileItem {
  id: string;
  file: File;
  progress: number;
  status: 'idle' | 'uploading' | 'done' | 'error';
  error?: string;
}

export default function UploadModal({ open, onClose }: UploadModalProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const { currentFolder } = useUIStore();
  const { addFile } = useFileStore();

  const onDrop = useCallback((accepted: File[]) => {
    const newFiles = accepted.map((f) => ({ id: generateId(), file: f, progress: 0, status: 'idle' as const }));
    setFiles((prev) => [...prev, ...newFiles]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    maxSize: 100 * 1024 * 1024,
  });

  const removeFile = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);

    const pending = files.filter((f) => f.status === 'idle');
    for (const item of pending) {
      setFiles((prev) => prev.map((f) => f.id === item.id ? { ...f, status: 'uploading' } : f));
      try {
        const fd = new FormData();
        fd.append('files', item.file);
        if (currentFolder) fd.append('folderId', currentFolder);

        const res = await filesAPI.upload(fd, (progress) => {
          setFiles((prev) => prev.map((f) => f.id === item.id ? { ...f, progress } : f));
        });

        res.data.data.forEach((uploaded: any) => addFile(uploaded));
        setFiles((prev) => prev.map((f) => f.id === item.id ? { ...f, status: 'done', progress: 100 } : f));
      } catch (err: any) {
        setFiles((prev) => prev.map((f) => f.id === item.id ? { ...f, status: 'error', error: err.response?.data?.message || 'Upload failed' } : f));
      }
    }

    setUploading(false);
    const done = files.filter((f) => f.status !== 'error').length;
    if (done > 0) {
      toast.success(`${done} file(s) uploaded! AI processing in background...`);
      setTimeout(onClose, 1000);
    }
  };

  const handleClose = () => {
    if (!uploading) { setFiles([]); onClose(); }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-void/80 backdrop-blur-sm" onClick={handleClose} />

          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-lg bg-panel border border-border rounded-2xl shadow-panel overflow-hidden">

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-accent" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Upload Files</h2>
                  <p className="text-xs text-text-muted">AI processing happens automatically</p>
                </div>
              </div>
              <button onClick={handleClose} disabled={uploading} className="p-1.5 rounded-lg hover:bg-border/40 text-text-muted transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drop zone */}
            <div className="p-6">
              <div {...getRootProps()} className={cn(
                'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200',
                isDragActive ? 'border-accent bg-accent/5 shadow-neon' : 'border-border hover:border-accent/50 hover:bg-border/20'
              )}>
                <input {...getInputProps()} />
                <motion.div animate={isDragActive ? { scale: 1.05 } : { scale: 1 }} className="flex flex-col items-center gap-3">
                  <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center transition-all', isDragActive ? 'bg-accent/20 shadow-neon' : 'bg-surface')}>
                    <Cloud className={cn('w-7 h-7 transition-colors', isDragActive ? 'text-accent' : 'text-text-muted')} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary mb-1">
                      {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
                    </p>
                    <p className="text-xs text-text-muted">or <span className="text-accent">browse files</span> • Max 100MB each</p>
                  </div>
                  <p className="text-[10px] text-text-muted">Images, PDFs, Videos, Audio, Documents</p>
                </motion.div>
              </div>

              {/* File list */}
              {files.length > 0 && (
                <div className="mt-4 space-y-2 max-h-52 overflow-y-auto">
                  {files.map((item) => (
                    <motion.div key={item.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border">
                      <FileText className="w-4 h-4 text-text-muted flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-text-primary truncate">{item.file.name}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-[10px] text-text-muted">{formatBytes(item.file.size)}</p>
                          {item.status === 'uploading' && (
                            <div className="flex-1 bg-border rounded-full h-1">
                              <motion.div className="h-1 bg-accent rounded-full" animate={{ width: `${item.progress}%` }} transition={{ duration: 0.3 }} />
                            </div>
                          )}
                        </div>
                      </div>
                      {item.status === 'idle' && (
                        <button onClick={() => removeFile(item.id)} className="p-1 hover:text-red-400 text-text-muted transition-colors">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {item.status === 'done' && <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                      {item.status === 'error' && <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" title={item.error} />}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 flex items-center justify-between">
              <p className="text-xs text-text-muted">{files.length} file(s) selected</p>
              <div className="flex gap-2">
                <button onClick={handleClose} disabled={uploading} className="btn-ghost text-sm h-9 px-4">Cancel</button>
                <button onClick={handleUpload} disabled={uploading || files.filter((f) => f.status === 'idle').length === 0}
                  className="btn-primary text-sm h-9 flex items-center gap-2">
                  {uploading ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Uploading...</> : <><Upload className="w-3.5 h-3.5" />Upload {files.length > 0 ? files.length : ''}</>}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
