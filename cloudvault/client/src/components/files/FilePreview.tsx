import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Share2, Tag, FileText, Star, Trash2, Wand2, MessageSquare, Copy, ExternalLink } from 'lucide-react';
import { CloudFile } from '../../types';
import { cn, formatBytes, formatDate } from '../../utils/helpers';
import { filesAPI, aiAPI } from '../../services/api';
import { useFileStore } from '../../store';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

interface FilePreviewProps { file: CloudFile | null; onClose: () => void; }

export default function FilePreview({ file, onClose }: FilePreviewProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'details' | 'ai'>('preview');
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState('');
  const [tagging, setTagging] = useState(false);
  const { updateFile, removeFile } = useFileStore();
  const navigate = useNavigate();

  if (!file) return null;

  const handleStar = async () => {
    try {
      await filesAPI.star(file._id);
      updateFile(file._id, { isStarred: !file.isStarred });
    } catch { toast.error('Failed'); }
  };

  const handleShare = async () => {
    try {
      const res = await filesAPI.share(file._id, 24);
      await navigator.clipboard.writeText(res.data.data.shareUrl);
      toast.success('Share link copied!');
    } catch { toast.error('Failed to create share link'); }
  };

  const handleTrash = async () => {
    try {
      await filesAPI.trash(file._id);
      removeFile(file._id);
      toast.success('Moved to trash');
      onClose();
    } catch { toast.error('Failed'); }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    try {
      const res = await aiAPI.summarize(file._id);
      setSummary(res.data.data.summary);
      updateFile(file._id, { aiSummary: res.data.data.summary });
    } catch { toast.error('Summarization failed'); }
    finally { setSummarizing(false); }
  };

  const handleAutoTag = async () => {
    setTagging(true);
    try {
      const res = await aiAPI.autoTag(file._id);
      updateFile(file._id, { aiTags: res.data.data.tags });
      toast.success('Tags generated!');
    } catch { toast.error('Auto-tagging failed'); }
    finally { setTagging(false); }
  };

  const handleChatWithFile = () => {
    navigate(`/ai/chat?fileId=${file._id}`);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 bg-void/80 backdrop-blur-sm" onClick={onClose} />

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
          className="relative z-10 w-full max-w-4xl bg-panel border border-border rounded-2xl shadow-panel overflow-hidden flex flex-col max-h-[90vh]">

          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-4 border-b border-border flex-shrink-0">
            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-semibold text-text-primary truncate">{file.name}</h2>
              <p className="text-xs text-text-muted">{formatBytes(file.size)} • {file.mimeType}</p>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={handleStar} className={cn('p-2 rounded-lg transition-colors', file.isStarred ? 'text-yellow-400' : 'text-text-muted hover:text-yellow-400 hover:bg-yellow-400/10')}>
                <Star className={cn('w-4 h-4', file.isStarred && 'fill-current')} />
              </button>
              <button onClick={handleShare} className="p-2 rounded-lg text-text-muted hover:text-accent hover:bg-accent/10 transition-colors"><Share2 className="w-4 h-4" /></button>
              <a href={file.secureUrl} download target="_blank" rel="noreferrer" className="p-2 rounded-lg text-text-muted hover:text-emerald-400 hover:bg-emerald-400/10 transition-colors"><Download className="w-4 h-4" /></a>
              <button onClick={handleTrash} className="p-2 rounded-lg text-text-muted hover:text-red-400 hover:bg-red-400/10 transition-colors"><Trash2 className="w-4 h-4" /></button>
              <button onClick={onClose} className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-border/40 transition-colors ml-1"><X className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            {(['preview', 'details', 'ai'] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={cn('px-5 py-3 text-xs font-medium capitalize transition-colors border-b-2 -mb-px',
                  activeTab === tab ? 'text-accent border-accent' : 'text-text-muted border-transparent hover:text-text-secondary')}>
                {tab === 'ai' ? '✨ AI Insights' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === 'preview' && (
              <div className="flex items-center justify-center min-h-[300px] p-6 bg-void/50">
                {file.fileType === 'image' && (
                  <img src={file.secureUrl} alt={file.name} className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-panel" />
                )}
                {file.fileType === 'video' && (
                  <video src={file.secureUrl} controls className="max-w-full max-h-[60vh] rounded-lg" />
                )}
                {file.fileType === 'audio' && (
                  <div className="w-full max-w-sm"><audio src={file.secureUrl} controls className="w-full" /></div>
                )}
                {(file.fileType === 'pdf' || file.fileType === 'document') && (
                  <div className="text-center space-y-3">
                    <FileText className="w-16 h-16 text-text-muted mx-auto" />
                    <p className="text-text-secondary text-sm">{file.name}</p>
                    <a href={file.secureUrl} target="_blank" rel="noreferrer" className="btn-primary inline-flex items-center gap-2 text-sm">
                      <ExternalLink className="w-4 h-4" /> Open Document
                    </a>
                    {file.ocrText && (
                      <div className="mt-4 text-left bg-surface rounded-lg p-4 border border-border max-h-64 overflow-y-auto">
                        <p className="text-xs text-text-muted mb-2">Extracted Text (OCR)</p>
                        <p className="text-xs text-text-secondary whitespace-pre-wrap font-mono">{file.ocrText.slice(0, 2000)}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'details' && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'File Name', value: file.originalName },
                    { label: 'File Type', value: file.fileType },
                    { label: 'Size', value: formatBytes(file.size) },
                    { label: 'MIME Type', value: file.mimeType },
                    { label: 'Uploaded', value: formatDate(file.createdAt) },
                    { label: 'Modified', value: formatDate(file.updatedAt) },
                    ...(file.dimensions ? [{ label: 'Dimensions', value: `${file.dimensions.width} × ${file.dimensions.height}` }] : []),
                    { label: 'Downloads', value: String(file.downloadCount) },
                    { label: 'Views', value: String(file.viewCount) },
                    { label: 'Processing', value: file.processingStatus },
                  ].map(({ label, value }) => (
                    <div key={label} className="bg-surface rounded-lg p-3 border border-border">
                      <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</p>
                      <p className="text-xs text-text-primary font-medium truncate">{value}</p>
                    </div>
                  ))}
                </div>

                {/* Tags */}
                <div>
                  <p className="text-xs font-medium text-text-secondary mb-2">User Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {file.tags?.map((t) => <span key={t} className="tag">{t}</span>)}
                    {!file.tags?.length && <span className="text-xs text-text-muted">No tags</span>}
                  </div>
                </div>

                {file.aiTags?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-text-secondary mb-2">AI Tags</p>
                    <div className="flex flex-wrap gap-1.5">
                      {file.aiTags.map((t) => <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">{t}</span>)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="p-6 space-y-4">
                {/* AI Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={handleSummarize} disabled={summarizing}
                    className="flex items-center gap-2 p-3 bg-surface border border-border rounded-xl hover:border-accent/40 transition-colors text-left">
                    <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-accent" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-text-primary">{summarizing ? 'Summarizing...' : 'Summarize'}</p>
                      <p className="text-[10px] text-text-muted">AI-generated summary</p>
                    </div>
                  </button>
                  <button onClick={handleAutoTag} disabled={tagging}
                    className="flex items-center gap-2 p-3 bg-surface border border-border rounded-xl hover:border-neon-purple/40 transition-colors text-left">
                    <div className="w-8 h-8 rounded-lg bg-neon-purple/10 flex items-center justify-center flex-shrink-0">
                      <Tag className="w-4 h-4 text-neon-purple" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-text-primary">{tagging ? 'Tagging...' : 'Auto Tag'}</p>
                      <p className="text-[10px] text-text-muted">Generate AI tags</p>
                    </div>
                  </button>
                  <button onClick={handleChatWithFile}
                    className="flex items-center gap-2 p-3 bg-surface border border-border rounded-xl hover:border-neon-green/40 transition-colors text-left">
                    <div className="w-8 h-8 rounded-lg bg-neon-green/10 flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-4 h-4 text-neon-green" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-text-primary">Chat with File</p>
                      <p className="text-[10px] text-text-muted">Ask questions via AI</p>
                    </div>
                  </button>
                  {file.fileType === 'image' && (
                    <button onClick={() => { navigate(`/ai/editor?fileId=${file._id}`); onClose(); }}
                      className="flex items-center gap-2 p-3 bg-surface border border-border rounded-xl hover:border-neon-pink/40 transition-colors text-left">
                      <div className="w-8 h-8 rounded-lg bg-neon-pink/10 flex items-center justify-center flex-shrink-0">
                        <Wand2 className="w-4 h-4 text-neon-pink" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-text-primary">Edit Image</p>
                        <p className="text-[10px] text-text-muted">AI-powered editing</p>
                      </div>
                    </button>
                  )}
                </div>

                {/* Summary */}
                {(summary || file.aiSummary) && (
                  <div className="bg-surface rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-medium text-text-secondary">AI Summary</span>
                      <button onClick={() => navigator.clipboard.writeText(summary || file.aiSummary || '')} className="ml-auto p-1 hover:text-accent text-text-muted transition-colors"><Copy className="w-3 h-3" /></button>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">{summary || file.aiSummary}</p>
                  </div>
                )}

                {/* OCR */}
                {file.ocrText && (
                  <div className="bg-surface rounded-xl border border-border p-4">
                    <p className="text-xs font-medium text-text-secondary mb-2">Extracted Text (OCR)</p>
                    <p className="text-xs text-text-muted font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">{file.ocrText.slice(0, 1000)}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
