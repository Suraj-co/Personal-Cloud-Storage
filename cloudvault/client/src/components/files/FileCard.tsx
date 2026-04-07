import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Star, MoreVertical, Trash2, Download, Share2, Eye, Tag,
  FileText, Image, Video, Music, File, Folder, Edit2, Move,
  MessageSquare, Wand2,
} from 'lucide-react';
import { CloudFile, Folder as FolderType } from '../../types';
import { cn, formatBytes, formatDate, truncate } from '../../utils/helpers';
import { filesAPI, foldersAPI } from '../../services/api';
import { useFileStore } from '../../store';
import toast from 'react-hot-toast';

const FileIconMap: Record<string, React.ElementType> = {
  image: Image, video: Video, audio: Music, pdf: FileText, document: FileText, other: File,
};

const fileTypeColor: Record<string, string> = {
  image: 'text-emerald-400', video: 'text-purple-400', audio: 'text-pink-400',
  pdf: 'text-red-400', document: 'text-blue-400', other: 'text-slate-400',
};

const fileTypeBg: Record<string, string> = {
  image: 'from-emerald-500/20 to-emerald-500/5',
  video: 'from-purple-500/20 to-purple-500/5',
  audio: 'from-pink-500/20 to-pink-500/5',
  pdf: 'from-red-500/20 to-red-500/5',
  document: 'from-blue-500/20 to-blue-500/5',
  other: 'from-slate-500/20 to-slate-500/5',
};

interface FileCardProps {
  file?: CloudFile;
  folder?: FolderType;
  viewMode: 'grid' | 'list';
  selected?: boolean;
  onSelect?: () => void;
  onOpen?: () => void;
  onNavigate?: (folderId: string) => void;
  onRefresh?: () => void;
}

export default function FileCard({ file, folder, viewMode, selected, onSelect, onOpen, onNavigate, onRefresh }: FileCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const { updateFile, removeFile, updateFolder, removeFolder } = useFileStore();

  const isFolder = !!folder;
  const name = file?.name || folder?.name || '';
  const date = file?.createdAt || folder?.createdAt || '';

  const handleStar = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (file) {
        await filesAPI.star(file._id);
        updateFile(file._id, { isStarred: !file.isStarred });
      } else if (folder) {
        await foldersAPI.star(folder._id);
        updateFolder(folder._id, { isStarred: !folder.isStarred });
      }
    } catch { toast.error('Failed to update star'); }
  };

  const handleTrash = async () => {
    try {
      if (file) {
        await filesAPI.trash(file._id);
        removeFile(file._id);
        toast.success('Moved to trash');
      } else if (folder) {
        await foldersAPI.trash(folder._id);
        removeFolder(folder._id);
        toast.success('Folder moved to trash');
      }
      onRefresh?.();
    } catch { toast.error('Failed to trash item'); }
    setShowMenu(false);
  };

  const handleShare = async () => {
    if (!file) return;
    try {
      const res = await filesAPI.share(file._id, 24);
      await navigator.clipboard.writeText(res.data.data.shareUrl);
      toast.success('Share link copied to clipboard!');
    } catch { toast.error('Failed to create share link'); }
    setShowMenu(false);
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (file) window.open(file.secureUrl, '_blank');
  };

  const isStarred = file?.isStarred || folder?.isStarred;

  if (viewMode === 'list') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        className={cn(
          'flex items-center gap-4 px-4 py-3 rounded-lg border cursor-pointer transition-all duration-200 group',
          selected ? 'bg-accent/10 border-accent/40' : 'bg-panel border-border hover:border-accent/30 hover:bg-panel/80'
        )}
        onClick={isFolder ? () => onNavigate?.(folder!._id) : onOpen}
      >
        <input type="checkbox" checked={selected} onChange={onSelect} onClick={(e) => e.stopPropagation()} className="rounded accent-accent" />

        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-gradient-to-br', isFolder ? 'from-indigo-500/20 to-indigo-500/5' : fileTypeBg[file!.fileType])}>
          {isFolder ? <Folder className="w-4 h-4 text-indigo-400" /> : (() => { const Icon = FileIconMap[file!.fileType] || File; return <Icon className={cn('w-4 h-4', fileTypeColor[file!.fileType])} />; })()}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">{name}</p>
          {file && <p className="text-xs text-text-muted">{file.fileType} • {formatBytes(file.size)}</p>}
        </div>

        {file?.tags && file.tags.length > 0 && (
          <div className="hidden md:flex gap-1">
            {file.tags.slice(0, 2).map((tag) => <span key={tag} className="tag text-[10px]">{tag}</span>)}
          </div>
        )}

        <p className="text-xs text-text-muted hidden sm:block w-24 text-right flex-shrink-0">{formatDate(date)}</p>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
          <button onClick={handleStar} className={cn('p-1.5 rounded-lg transition-colors', isStarred ? 'text-yellow-400' : 'text-text-muted hover:text-yellow-400 hover:bg-yellow-400/10')}>
            <Star className={cn('w-3.5 h-3.5', isStarred && 'fill-current')} />
          </button>
          {file && <button onClick={handleDownload} className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-accent/10 transition-colors"><Download className="w-3.5 h-3.5" /></button>}
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-border/40 transition-colors"><MoreVertical className="w-3.5 h-3.5" /></button>
            {showMenu && <FileMenu onTrash={handleTrash} onShare={file ? handleShare : undefined} onClose={() => setShowMenu(false)} />}
          </div>
        </div>
      </motion.div>
    );
  }

  // Grid view
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -2 }}
      className={cn(
        'relative rounded-xl border cursor-pointer transition-all duration-200 group overflow-hidden',
        selected ? 'border-accent shadow-neon' : 'border-border hover:border-accent/50 hover:shadow-neon'
      )}
      onClick={isFolder ? () => onNavigate?.(folder!._id) : onOpen}
    >
      {/* Thumbnail / Preview */}
      <div className={cn('h-36 flex items-center justify-center bg-gradient-to-br relative overflow-hidden', isFolder ? 'from-indigo-500/10 to-indigo-500/5' : fileTypeBg[file!.fileType])}>
        {file?.fileType === 'image' && file.secureUrl ? (
          <img src={file.secureUrl} alt={file.name} className="w-full h-full object-cover" loading="lazy" />
        ) : isFolder ? (
          <Folder className="w-12 h-12 text-indigo-400 opacity-70" />
        ) : (
          (() => { const Icon = FileIconMap[file!.fileType] || File; return <Icon className={cn('w-12 h-12 opacity-40', fileTypeColor[file!.fileType])} />; })()
        )}

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-void/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          {file && (
            <>
              <button onClick={(e) => { e.stopPropagation(); onOpen?.(); }} className="p-2 bg-panel rounded-lg border border-border hover:border-accent transition-colors"><Eye className="w-4 h-4 text-text-primary" /></button>
              <button onClick={handleDownload} className="p-2 bg-panel rounded-lg border border-border hover:border-accent transition-colors"><Download className="w-4 h-4 text-text-primary" /></button>
            </>
          )}
        </div>

        {/* Selection checkbox */}
        <div className={cn('absolute top-2 left-2 transition-opacity', selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100')}>
          <input type="checkbox" checked={selected} onChange={onSelect} onClick={(e) => e.stopPropagation()} className="w-4 h-4 rounded accent-accent" />
        </div>

        {/* Star */}
        <button
          onClick={handleStar}
          className={cn('absolute top-2 right-2 p-1 rounded-md transition-all', isStarred ? 'opacity-100 text-yellow-400' : 'opacity-0 group-hover:opacity-100 text-text-muted hover:text-yellow-400')}
        >
          <Star className={cn('w-3.5 h-3.5', isStarred && 'fill-current')} />
        </button>

        {/* Processing badge */}
        {file?.processingStatus === 'processing' && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-accent/20 border border-accent/40 rounded text-[10px] text-accent animate-pulse">AI</div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 bg-panel">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-text-primary truncate flex-1" title={name}>{truncate(name, 22)}</p>
          <div className="relative flex-shrink-0" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowMenu(!showMenu)} className="p-1 rounded hover:bg-border/40 text-text-muted hover:text-text-primary transition-colors">
              <MoreVertical className="w-3.5 h-3.5" />
            </button>
            {showMenu && <FileMenu onTrash={handleTrash} onShare={file ? handleShare : undefined} onClose={() => setShowMenu(false)} />}
          </div>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-xs text-text-muted">{file ? formatBytes(file.size) : formatDate(date)}</p>
          {file && <span className="text-text-muted/50">•</span>}
          {file && <p className="text-xs text-text-muted">{formatDate(date)}</p>}
        </div>
        {file?.aiTags && file.aiTags.length > 0 && (
          <div className="flex gap-1 mt-2 flex-wrap">
            {file.aiTags.slice(0, 2).map((tag) => <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-accent/10 text-accent/80 border border-accent/10">{tag}</span>)}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function FileMenu({ onTrash, onShare, onClose }: { onTrash: () => void; onShare?: () => void; onClose: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 bottom-8 z-50 w-44 bg-panel border border-border rounded-xl shadow-panel overflow-hidden">
        {onShare && (
          <button onClick={onShare} className="flex items-center gap-3 w-full px-3 py-2.5 text-xs text-text-secondary hover:text-text-primary hover:bg-border/40">
            <Share2 className="w-3.5 h-3.5 text-accent" /> Share Link
          </button>
        )}
        <button onClick={onTrash} className="flex items-center gap-3 w-full px-3 py-2.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10">
          <Trash2 className="w-3.5 h-3.5" /> Move to Trash
        </button>
      </div>
    </>
  );
}
