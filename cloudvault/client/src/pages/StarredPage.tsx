// StarredPage.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { filesAPI } from '../services/api';
import { CloudFile } from '../types';
import FileCard from '../components/files/FileCard';
import FilePreview from '../components/files/FilePreview';
import { useFileStore } from '../store';

export function StarredPage() {
  const [preview, setPreview] = useState<CloudFile | null>(null);
  const { files, setFiles } = useFileStore();

  useQuery({
    queryKey: ['starred-files'],
    queryFn: async () => {
      const res = await filesAPI.getAll({ starred: true, limit: 100 });
      setFiles(res.data.data);
      return res.data.data;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Star className="w-6 h-6 text-yellow-400 fill-current" />
        <h1 className="text-2xl font-display font-semibold text-text-primary">Starred</h1>
      </div>
      {files.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Star className="w-12 h-12 text-text-muted mb-3" />
          <p className="text-text-secondary font-medium">No starred files</p>
          <p className="text-text-muted text-sm">Star files to access them quickly</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {files.map((f) => <FileCard key={f._id} file={f} viewMode="grid" onOpen={() => setPreview(f)} />)}
        </div>
      )}
      {preview && <FilePreview file={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

export default StarredPage;
