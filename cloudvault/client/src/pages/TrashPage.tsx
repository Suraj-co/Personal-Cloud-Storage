import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import { filesAPI } from '../services/api';
import { CloudFile } from '../types';
import { useFileStore } from '../store';
import FileCard from '../components/files/FileCard';
import FilePreview from '../components/files/FilePreview';
import toast from 'react-hot-toast';

export default function TrashPage() {
  const [preview, setPreview] = useState<CloudFile | null>(null);
  const { files, setFiles, removeFile } = useFileStore();

  const { refetch } = useQuery({
    queryKey: ['trash-files'],
    queryFn: async () => {
      const res = await filesAPI.getAll({ trashed: true, limit: 100 });
      setFiles(res.data.data);
      return res.data.data;
    },
  });

  const handleEmptyTrash = async () => {
    if (!window.confirm('Permanently delete all trashed files?')) return;
    try {
      const ids = files.map((f) => f._id);
      if (ids.length) await filesAPI.bulkDelete(ids);
      setFiles([]);
      toast.success('Trash emptied');
    } catch { toast.error('Failed to empty trash'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Trash2 className="w-6 h-6 text-red-400" />
          <h1 className="text-2xl font-display font-semibold text-text-primary">Trash</h1>
        </div>
        {files.length > 0 && (
          <button onClick={handleEmptyTrash} className="btn-danger flex items-center gap-2 text-sm">
            <Trash2 className="w-4 h-4" />Empty Trash
          </button>
        )}
      </div>

      {files.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          <p className="text-xs text-text-secondary">Files in trash will be permanently deleted after 30 days</p>
        </div>
      )}

      {files.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Trash2 className="w-12 h-12 text-text-muted mb-3" />
          <p className="text-text-secondary font-medium">Trash is empty</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {files.map((f) => (
            <FileCard key={f._id} file={f} viewMode="grid" onOpen={() => setPreview(f)} onRefresh={refetch} />
          ))}
        </div>
      )}
      {preview && <FilePreview file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
