import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle } from 'lucide-react';
import { useUIStore } from '../../store';

export default function UploadProgress() {
  const { uploadQueue, removeFromQueue } = useUIStore();
  const active = uploadQueue.filter((f) => f.status === 'uploading' || f.status === 'success');
  if (active.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-72 space-y-2">
      <AnimatePresence>
        {active.map((item) => (
          <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
            className="bg-panel border border-border rounded-xl p-3 shadow-panel">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-xs font-medium text-text-primary truncate flex-1">{item.file.name}</p>
              {item.status === 'success' ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" /> : (
                <button onClick={() => removeFromQueue(item.id)} className="p-0.5 hover:text-red-400 text-text-muted transition-colors">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <div className="w-full bg-border rounded-full h-1">
              <motion.div className={`h-1 rounded-full ${item.status === 'success' ? 'bg-emerald-400' : 'bg-accent'}`}
                animate={{ width: `${item.progress}%` }} transition={{ duration: 0.3 }} />
            </div>
            <p className="text-[10px] text-text-muted mt-1">{item.progress}%</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
