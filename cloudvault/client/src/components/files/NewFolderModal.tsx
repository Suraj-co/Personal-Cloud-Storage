// NewFolderModal.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderPlus, X } from 'lucide-react';
import { foldersAPI } from '../../services/api';
import { useUIStore, useFileStore } from '../../store';
import toast from 'react-hot-toast';

interface NewFolderModalProps { open: boolean; onClose: () => void; }

export default function NewFolderModal({ open, onClose }: NewFolderModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');
  const [loading, setLoading] = useState(false);
  const { currentFolder } = useUIStore();
  const { addFolder } = useFileStore();

  const colors = ['#6366f1', '#3b82f6', '#22d3ee', '#10b981', '#f59e0b', '#f43f5e', '#a855f7', '#06b6d4'];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      const res = await foldersAPI.create({ name: name.trim(), parentId: currentFolder || undefined, color });
      addFolder(res.data.data);
      toast.success('Folder created');
      setName('');
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create folder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 bg-void/80 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            className="relative z-10 w-full max-w-sm bg-panel border border-border rounded-2xl shadow-panel">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-accent" />
                <h2 className="text-sm font-semibold text-text-primary">New Folder</h2>
              </div>
              <button onClick={onClose} className="p-1 hover:bg-border/40 rounded-lg text-text-muted"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-text-secondary block mb-1.5">Folder Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Design Assets" className="input" autoFocus />
              </div>
              <div>
                <label className="text-xs font-medium text-text-secondary block mb-1.5">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {colors.map((c) => (
                    <button key={c} type="button" onClick={() => setColor(c)}
                      className="w-6 h-6 rounded-full transition-all hover:scale-110"
                      style={{ backgroundColor: c, outline: color === c ? `2px solid ${c}` : 'none', outlineOffset: '2px' }} />
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={onClose} className="btn-ghost flex-1 text-sm h-9">Cancel</button>
                <button type="submit" disabled={loading || !name.trim()} className="btn-primary flex-1 text-sm h-9">
                  {loading ? 'Creating...' : 'Create Folder'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
