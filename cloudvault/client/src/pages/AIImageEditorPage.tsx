import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wand2, ImageIcon, Download, Loader2, ChevronDown, Sparkles } from 'lucide-react';
import { aiAPI, filesAPI } from '../services/api';
import { CloudFile } from '../types';
import { cn } from '../utils/helpers';
import toast from 'react-hot-toast';

const OPERATIONS = [
  { id: 'remove-background', label: 'Remove Background', desc: 'Cleanly remove image background', icon: '✂️', needsPrompt: false },
  { id: 'upscale', label: 'Upscale 4x', desc: 'Enhance resolution with AI', icon: '🔍', needsPrompt: false },
  { id: 'style-transfer', label: 'Style Transfer', desc: 'Transform to artistic style', icon: '🎨', needsPrompt: true },
  { id: 'object-remove', label: 'Object Removal', desc: 'Remove specific objects', icon: '🗑️', needsPrompt: true },
  { id: 'generate', label: 'AI Generate', desc: 'Generate from text prompt', icon: '✨', needsPrompt: true },
];

export default function AIImageEditorPage() {
  const [searchParams] = useSearchParams();
  const [selectedFile, setSelectedFile] = useState<CloudFile | null>(null);
  const [images, setImages] = useState<CloudFile[]>([]);
  const [operation, setOperation] = useState(OPERATIONS[0]);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    filesAPI.getAll({ fileType: 'image', limit: 20 }).then((r) => {
      setImages(r.data.data);
      const fileId = searchParams.get('fileId');
      if (fileId) {
        const found = r.data.data.find((f: CloudFile) => f._id === fileId);
        if (found) setSelectedFile(found);
      }
    }).catch(() => {});
  }, []);

  const handleEdit = async () => {
    if (!selectedFile && operation.id !== 'generate') {
      toast.error('Please select an image first');
      return;
    }
    if (operation.needsPrompt && !prompt.trim()) {
      toast.error('Please enter a prompt');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await aiAPI.imageEdit({
        fileId: selectedFile?._id || '',
        operation: operation.id,
        prompt: prompt.trim() || undefined,
      });
      setResult(res.data.data.editedUrl);
      toast.success('Image edited successfully!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Image editing failed. Check Replicate API key.');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-display font-semibold text-text-primary flex items-center gap-2">
          <Wand2 className="w-6 h-6 text-neon-pink" />AI Image Editor
        </h1>
        <p className="text-text-muted text-sm mt-1">Powered by Replicate AI models</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controls */}
        <div className="space-y-4">
          {/* Image picker */}
          <div className="card">
            <h3 className="text-sm font-medium text-text-primary mb-3">Source Image</h3>
            <div className="relative">
              <button onClick={() => setShowPicker(!showPicker)}
                className="w-full flex items-center gap-3 p-3 bg-surface border border-border rounded-lg hover:border-accent/40 transition-colors text-left">
                {selectedFile ? (
                  <>
                    <img src={selectedFile.secureUrl} alt={selectedFile.name} className="w-8 h-8 rounded object-cover" />
                    <span className="text-sm text-text-primary truncate flex-1">{selectedFile.name}</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-8 h-8 text-text-muted" />
                    <span className="text-sm text-text-muted">Select an image...</span>
                  </>
                )}
                <ChevronDown className="w-4 h-4 text-text-muted flex-shrink-0" />
              </button>

              {showPicker && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowPicker(false)} />
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-panel border border-border rounded-xl shadow-panel max-h-64 overflow-y-auto">
                    {images.map((img) => (
                      <button key={img._id} onClick={() => { setSelectedFile(img); setShowPicker(false); }}
                        className="flex items-center gap-3 w-full p-3 hover:bg-border/40 transition-colors text-left border-b border-border/50 last:border-0">
                        <img src={img.secureUrl} alt={img.name} className="w-8 h-8 rounded object-cover flex-shrink-0" />
                        <span className="text-sm text-text-secondary truncate">{img.name}</span>
                      </button>
                    ))}
                    {images.length === 0 && <p className="p-4 text-sm text-text-muted text-center">No images found</p>}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Operations */}
          <div className="card">
            <h3 className="text-sm font-medium text-text-primary mb-3">Operation</h3>
            <div className="grid grid-cols-1 gap-2">
              {OPERATIONS.map((op) => (
                <button key={op.id} onClick={() => setOperation(op)}
                  className={cn('flex items-center gap-3 p-3 rounded-lg border transition-all text-left',
                    operation.id === op.id ? 'bg-accent/10 border-accent/40 text-text-primary' : 'bg-surface border-border text-text-secondary hover:border-border/80 hover:text-text-primary')}>
                  <span className="text-xl flex-shrink-0">{op.icon}</span>
                  <div>
                    <p className="text-xs font-medium">{op.label}</p>
                    <p className="text-[10px] text-text-muted">{op.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt */}
          {operation.needsPrompt && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card">
              <h3 className="text-sm font-medium text-text-primary mb-2">Prompt</h3>
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  operation.id === 'generate' ? 'A futuristic city at sunset...' :
                  operation.id === 'style-transfer' ? 'Oil painting, impressionist style...' :
                  'Describe what to remove...'
                }
                className="input resize-none" rows={3} />
            </motion.div>
          )}

          <button onClick={handleEdit} disabled={loading}
            className="btn-primary w-full h-11 flex items-center justify-center gap-2">
            {loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Processing with AI...</>
            ) : (
              <><Sparkles className="w-4 h-4" />Apply {operation.label}</>
            )}
          </button>
          {loading && <p className="text-xs text-text-muted text-center">This may take 30-60 seconds...</p>}
        </div>

        {/* Preview */}
        <div className="space-y-4">
          {selectedFile && (
            <div className="card">
              <h3 className="text-sm font-medium text-text-primary mb-3">Original</h3>
              <div className="bg-void rounded-lg overflow-hidden">
                <img src={selectedFile.secureUrl} alt="Original" className="w-full h-48 object-contain" />
              </div>
            </div>
          )}

          {loading && (
            <div className="card flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 rounded-full border-2 border-neon-pink/30 border-t-neon-pink animate-spin mb-4" />
              <p className="text-text-muted text-sm">AI is working its magic...</p>
              <p className="text-text-muted text-xs mt-1">Replicate model is running</p>
            </div>
          )}

          {result && (
            <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-text-primary">Result ✨</h3>
                <a href={result} download target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-accent hover:text-accent-glow transition-colors">
                  <Download className="w-3.5 h-3.5" />Download
                </a>
              </div>
              <div className="bg-void rounded-lg overflow-hidden">
                <img src={result} alt="Edited" className="w-full h-auto object-contain" />
              </div>
            </motion.div>
          )}

          {!selectedFile && !result && !loading && (
            <div className="card flex flex-col items-center justify-center py-16 text-center">
              <Wand2 className="w-12 h-12 text-text-muted mb-4" />
              <p className="text-text-secondary font-medium mb-1">Select an image to edit</p>
              <p className="text-text-muted text-sm">Choose an operation and let AI do the work</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
