import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Sparkles, Copy, AlertCircle, Loader2 } from 'lucide-react';
import { aiAPI, filesAPI } from '../services/api';
import { CloudFile, DuplicateGroup } from '../types';
import { cn, formatBytes } from '../utils/helpers';
import FileCard from '../components/files/FileCard';
import FilePreview from '../components/files/FilePreview';
import { useFileStore } from '../store';
import toast from 'react-hot-toast';

const EXAMPLES = [
  'sunset beach photos', 'invoice PDF', 'team meeting notes',
  'product design mockup', 'screenshots with text', 'red car image',
];

export default function AISearchPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState<CloudFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchType, setSearchType] = useState<'semantic' | 'text' | ''>('');
  const [previewFile, setPreviewFile] = useState<CloudFile | null>(null);
  const [tab, setTab] = useState<'search' | 'duplicates'>('search');
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [loadingDuplicates, setLoadingDuplicates] = useState(false);
  const { removeFile } = useFileStore();

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) { setQuery(q); handleSearch(q); }
  }, []);

  const handleSearch = async (q?: string) => {
    const searchQ = (q || query).trim();
    if (!searchQ) return;
    setLoading(true);
    setResults([]);
    try {
      const res = await aiAPI.search(searchQ);
      setResults(res.data.data);
      setSearchType(res.data.searchType);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Search failed');
    } finally { setLoading(false); }
  };

  const loadDuplicates = async () => {
    setLoadingDuplicates(true);
    try {
      const res = await aiAPI.findDuplicates();
      setDuplicates(res.data.data.duplicateGroups);
    } catch { toast.error('Failed to find duplicates'); }
    finally { setLoadingDuplicates(false); }
  };

  useEffect(() => { if (tab === 'duplicates') loadDuplicates(); }, [tab]);

  const handleDeleteDuplicate = async (fileId: string) => {
    try {
      await filesAPI.delete(fileId);
      removeFile(fileId);
      setDuplicates((prev) => prev.map((g) => ({ ...g, files: g.files.filter((f) => f._id !== fileId) })).filter((g) => g.files.length > 1));
      toast.success('Duplicate deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-semibold text-text-primary flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-accent" />AI Search
        </h1>
        <p className="text-text-muted text-sm mt-1">Search your files using natural language</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-1">
        {(['search', 'duplicates'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn('px-4 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px',
              tab === t ? 'text-accent border-accent' : 'text-text-muted border-transparent hover:text-text-secondary')}>
            {t === 'duplicates' ? '🔍 Duplicates' : '✨ Semantic Search'}
          </button>
        ))}
      </div>

      {tab === 'search' && (
        <>
          {/* Search box */}
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder='Try "sunset beach photo" or "invoice from January"...'
                className="input pl-9 h-11 text-sm" />
            </div>
            <button onClick={() => handleSearch()} disabled={loading || !query.trim()}
              className="btn-primary h-11 px-6 flex items-center gap-2 flex-shrink-0">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Search
            </button>
          </div>

          {/* Example queries */}
          {results.length === 0 && !loading && (
            <div>
              <p className="text-xs text-text-muted mb-3">Try these examples:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <button key={ex} onClick={() => { setQuery(ex); handleSearch(ex); }}
                    className="text-xs px-3 py-1.5 bg-surface border border-border rounded-full hover:border-accent/40 hover:bg-accent/5 transition-all text-text-secondary">
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-12 h-12 border-2 border-accent/30 border-t-accent rounded-full animate-spin mb-4" />
              <p className="text-text-muted text-sm">Searching with AI...</p>
            </div>
          )}

          {!loading && results.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <p className="text-sm text-text-secondary">{results.length} results for <span className="text-text-primary font-medium">"{query}"</span></p>
                <span className={cn('text-xs px-2 py-0.5 rounded-full border font-medium',
                  searchType === 'semantic' ? 'bg-accent/10 text-accent border-accent/20' : 'bg-surface text-text-muted border-border')}>
                  {searchType === 'semantic' ? '✨ Semantic' : '📝 Text'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                <AnimatePresence>
                  {results.map((file) => (
                    <FileCard key={file._id} file={file} viewMode="grid" onOpen={() => setPreviewFile(file)} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {!loading && results.length === 0 && query && (
            <div className="text-center py-12">
              <Search className="w-10 h-10 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary font-medium mb-1">No results found</p>
              <p className="text-text-muted text-sm">Try a different search query</p>
            </div>
          )}
        </>
      )}

      {tab === 'duplicates' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
            <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            <p className="text-xs text-text-secondary">Duplicates are detected by file hash (identical files). Review and delete to free up storage.</p>
          </div>

          {loadingDuplicates ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-accent animate-spin mr-3" />
              <p className="text-text-muted text-sm">Scanning for duplicates...</p>
            </div>
          ) : duplicates.length === 0 ? (
            <div className="text-center py-12">
              <Copy className="w-10 h-10 text-text-muted mx-auto mb-3" />
              <p className="text-text-secondary font-medium">No duplicates found!</p>
              <p className="text-text-muted text-sm mt-1">Your vault is clean 🎉</p>
            </div>
          ) : (
            <div className="space-y-4">
              {duplicates.map((group) => (
                <motion.div key={group.fileHash} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="card border-yellow-500/20">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Copy className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm font-medium text-text-primary">{group.count} duplicates</span>
                    </div>
                    <span className="text-xs text-text-muted">{formatBytes(group.files[0]?.size * group.count)} total</span>
                  </div>
                  <div className="space-y-2">
                    {group.files.map((f, i) => (
                      <div key={f._id} className="flex items-center gap-3 p-2.5 bg-surface rounded-lg border border-border">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-text-primary truncate">{f.name}</p>
                          <p className="text-[10px] text-text-muted">{formatBytes(f.size)}</p>
                        </div>
                        {i === 0 && <span className="text-[10px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">Original</span>}
                        {i > 0 && (
                          <button onClick={() => handleDeleteDuplicate(f._id)}
                            className="text-[10px] px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full hover:bg-red-500/20 transition-colors">
                            Delete
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {previewFile && <FilePreview file={previewFile} onClose={() => setPreviewFile(null)} />}
    </div>
  );
}
