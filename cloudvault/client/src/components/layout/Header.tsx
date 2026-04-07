import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Upload, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUIStore } from '../../store';
import UploadModal from '../files/UploadModal';
import NewFolderModal from '../files/NewFolderModal';

export default function Header() {
  const { searchQuery, setSearchQuery } = useUIStore();
  const navigate = useNavigate();
  const [showUpload, setShowUpload] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/ai/search?q=${encodeURIComponent(searchQuery)}`);
  };

  return (
    <>
      <header className="h-16 flex items-center gap-4 px-6 bg-surface/80 backdrop-blur-md border-b border-border sticky top-0 z-30">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="AI-powered search... (e.g. 'red shirt photo')"
              className="input pl-9 pr-4 h-9 text-sm bg-panel"
            />
          </div>
        </form>

        <div className="flex items-center gap-2 ml-auto">
          {/* New button */}
          <div className="relative">
            <button
              onClick={() => setShowActions(!showActions)}
              className="btn-primary flex items-center gap-2 h-9 text-sm"
            >
              <Plus className="w-4 h-4" />
              New
            </button>
            <AnimatePresence>
              {showActions && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowActions(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-11 z-50 w-44 bg-panel border border-border rounded-xl shadow-panel overflow-hidden"
                  >
                    <button
                      onClick={() => { setShowUpload(true); setShowActions(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-text-secondary hover:text-text-primary hover:bg-border/40 transition-colors"
                    >
                      <Upload className="w-4 h-4 text-accent" />
                      Upload Files
                    </button>
                    <button
                      onClick={() => { setShowNewFolder(true); setShowActions(false); }}
                      className="flex items-center gap-3 w-full px-4 py-3 text-sm text-text-secondary hover:text-text-primary hover:bg-border/40 transition-colors border-t border-border"
                    >
                      <Plus className="w-4 h-4 text-neon-purple" />
                      New Folder
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          <button className="relative p-2 rounded-lg hover:bg-border/40 text-text-muted hover:text-text-primary transition-colors">
            <Bell className="w-4 h-4" />
          </button>
        </div>
      </header>

      <UploadModal open={showUpload} onClose={() => setShowUpload(false)} />
      <NewFolderModal open={showNewFolder} onClose={() => setShowNewFolder(false)} />
    </>
  );
}
