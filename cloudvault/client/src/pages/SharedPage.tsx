import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, FileText, Image, Video, Music, File, Cloud, ExternalLink, AlertCircle } from 'lucide-react';
import { shareAPI } from '../services/api';
import { formatBytes } from '../utils/helpers';

export default function SharedPage() {
  const { token } = useParams();
  const [file, setFile] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    shareAPI.getShared(token)
      .then((r) => setFile(r.data.data))
      .catch((err) => setError(err.response?.data?.message || 'File not found or link expired'))
      .finally(() => setLoading(false));
  }, [token]);

  const FileIcon = () => {
    if (!file) return <File className="w-16 h-16 text-text-muted" />;
    const icons: Record<string, React.ElementType> = {
      image: Image, video: Video, audio: Music, pdf: FileText, document: FileText,
    };
    const Icon = icons[file.fileType] || File;
    return <Icon className="w-16 h-16 text-accent" />;
  };

  return (
    <div className="min-h-screen bg-void flex flex-col items-center justify-center p-4">
      <div className="absolute inset-0 bg-glow-radial pointer-events-none" />

      {/* Brand */}
      <div className="flex items-center gap-2 mb-8">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center shadow-neon">
          <Cloud className="w-4 h-4 text-white" />
        </div>
        <span className="font-display font-bold text-lg text-gradient">CloudVault</span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-panel border border-border rounded-2xl shadow-panel overflow-hidden"
      >
        {loading && (
          <div className="p-12 flex flex-col items-center">
            <div className="w-10 h-10 border-2 border-accent/30 border-t-accent rounded-full animate-spin mb-4" />
            <p className="text-text-muted text-sm">Loading shared file...</p>
          </div>
        )}

        {error && (
          <div className="p-8 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
              <AlertCircle className="w-7 h-7 text-red-400" />
            </div>
            <h2 className="text-base font-semibold text-text-primary mb-2">Link Unavailable</h2>
            <p className="text-sm text-text-muted">{error}</p>
          </div>
        )}

        {file && !error && (
          <>
            {/* Preview */}
            <div className="bg-void/50 flex items-center justify-center p-8 border-b border-border min-h-[220px]">
              {file.fileType === 'image' ? (
                <img src={file.secureUrl} alt={file.name} className="max-w-full max-h-48 object-contain rounded-lg shadow-panel" />
              ) : file.fileType === 'video' ? (
                <video src={file.secureUrl} controls className="max-w-full max-h-48 rounded-lg" />
              ) : file.fileType === 'audio' ? (
                <div className="w-full"><audio src={file.secureUrl} controls className="w-full" /></div>
              ) : (
                <FileIcon />
              )}
            </div>

            {/* Info */}
            <div className="p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-text-primary mb-1 break-all">{file.name}</h2>
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  <span className="capitalize px-2 py-0.5 bg-surface border border-border rounded-full">{file.fileType}</span>
                  <span>{formatBytes(file.size)}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <a
                  href={file.secureUrl}
                  download
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary flex-1 h-10 flex items-center justify-center gap-2 text-sm"
                >
                  <Download className="w-4 h-4" />
                  Download
                </a>
                <a
                  href={file.secureUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-ghost h-10 px-4 flex items-center gap-2 text-sm border border-border rounded-lg"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open
                </a>
              </div>
            </div>
          </>
        )}
      </motion.div>

      <p className="text-xs text-text-muted mt-6">
        Shared via <a href="/" className="text-accent hover:underline">CloudVault</a>
      </p>
    </div>
  );
}
