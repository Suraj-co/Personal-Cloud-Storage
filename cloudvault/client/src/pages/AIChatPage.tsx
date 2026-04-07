import { useState, useRef, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, Plus, MessageSquare, File, Sparkles, Copy } from 'lucide-react';
import { aiAPI } from '../services/api';
import { ChatMessage, ChatSession } from '../types';
import { cn, formatDate, generateId } from '../utils/helpers';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';

const SUGGESTED = [
  'Summarize the documents I uploaded recently',
  'What images do I have with text?',
  'Find files related to invoices or receipts',
  'What topics appear most in my uploaded PDFs?',
];

export default function AIChatPage() {
  const { sessionId: urlSession } = useParams();
  const [searchParams] = useSearchParams();
  const fileId = searchParams.get('fileId');

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(urlSession || generateId());
  const [history, setHistory] = useState<ChatSession[]>([]);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    aiAPI.getChatHistory().then((r) => setHistory(r.data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (urlSession) {
      aiAPI.getChatSession(urlSession).then((r) => {
        setMessages(r.data.data.messages || []);
        setSessionId(urlSession);
      }).catch(() => {});
    }
  }, [urlSession]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput('');

    const userMsg: ChatMessage = { role: 'user', content: msg, timestamp: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await aiAPI.chat(msg, fileId || undefined, sessionId);
      const { message, sources } = res.data.data;
      const aiMsg: ChatMessage = { role: 'assistant', content: message, timestamp: new Date().toISOString(), sources };
      setMessages((prev) => [...prev, aiMsg]);

      // Refresh history
      aiAPI.getChatHistory().then((r) => setHistory(r.data.data)).catch(() => {});
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Chat failed');
      setMessages((prev) => prev.filter((m) => m !== userMsg));
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const startNewChat = () => {
    setSessionId(generateId());
    setMessages([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="flex h-[calc(100vh-88px)] gap-4">
      {/* Chat history sidebar */}
      {sidebarVisible && (
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="w-64 flex-shrink-0 bg-panel border border-border rounded-xl flex flex-col overflow-hidden">
          <div className="p-3 border-b border-border">
            <button onClick={startNewChat} className="btn-primary w-full h-9 text-sm flex items-center justify-center gap-2">
              <Plus className="w-4 h-4" />New Chat
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {history.map((chat) => (
              <a key={chat._id} href={`/ai/chat/${chat.sessionId}`}
                className={cn('block p-2.5 rounded-lg text-xs transition-colors cursor-pointer hover:bg-border/40',
                  chat.sessionId === sessionId ? 'bg-accent/10 text-accent border border-accent/20' : 'text-text-secondary')}>
                <p className="font-medium truncate">{chat.title || 'New Chat'}</p>
                <p className="text-text-muted mt-0.5">{formatDate(chat.updatedAt)}</p>
              </a>
            ))}
            {history.length === 0 && <p className="text-xs text-text-muted text-center py-4">No chat history</p>}
          </div>
        </motion.div>
      )}

      {/* Main chat area */}
      <div className="flex-1 flex flex-col bg-panel border border-border rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="text-sm font-medium text-text-primary">CloudVault AI</h2>
            <p className="text-xs text-text-muted">{fileId ? 'Chatting about a specific file' : 'Ask me anything about your files'}</p>
          </div>
          <button onClick={() => setSidebarVisible(!sidebarVisible)} className="btn-ghost text-xs h-8 px-3">
            <MessageSquare className="w-3.5 h-3.5 mr-1" />{sidebarVisible ? 'Hide' : 'History'}
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent/20 to-neon-purple/20 border border-accent/20 flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-accent" />
              </div>
              <h3 className="text-base font-medium text-text-primary mb-2">AI Chat with Your Files</h3>
              <p className="text-sm text-text-muted max-w-xs mb-6">Ask questions about your documents, images, and files. I'll search through them to answer.</p>
              <div className="grid grid-cols-1 gap-2 w-full max-w-sm">
                {SUGGESTED.map((s) => (
                  <button key={s} onClick={() => sendMessage(s)}
                    className="text-left text-xs p-3 bg-surface border border-border rounded-lg hover:border-accent/40 hover:bg-accent/5 transition-all text-text-secondary">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={cn('flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5 text-white" />
                  </div>
                )}
                <div className={cn('max-w-[75%] group', msg.role === 'user' ? 'items-end' : 'items-start', 'flex flex-col gap-1')}>
                  <div className={cn('rounded-2xl px-4 py-3 text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-accent text-white rounded-br-sm'
                      : 'bg-surface border border-border text-text-primary rounded-bl-sm')}>
                    {msg.role === 'assistant' ? (
                      <ReactMarkdown className="prose prose-invert prose-sm max-w-none prose-p:my-1 prose-pre:bg-void prose-pre:border prose-pre:border-border">
                        {msg.content}
                      </ReactMarkdown>
                    ) : (
                      <p>{msg.content}</p>
                    )}
                  </div>

                  {/* Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {msg.sources.map((src, j) => (
                        <span key={j} className="flex items-center gap-1 text-[10px] px-2 py-0.5 bg-accent/10 border border-accent/20 rounded-full text-accent">
                          <File className="w-2.5 h-2.5" />{src.fileName}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] text-text-muted">{msg.timestamp ? formatDate(msg.timestamp) : ''}</span>
                    {msg.role === 'assistant' && (
                      <button onClick={() => { navigator.clipboard.writeText(msg.content); toast.success('Copied!'); }}
                        className="text-text-muted hover:text-text-secondary transition-colors">
                        <Copy className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {msg.role === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-surface border border-border flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5 text-text-muted" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center flex-shrink-0">
                <Bot className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="bg-surface border border-border rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((i) => <div key={i} className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                </div>
              </div>
            </motion.div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-border flex-shrink-0">
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your files... (Enter to send, Shift+Enter for new line)"
                rows={1}
                className="input resize-none py-2.5 pr-10 leading-relaxed"
                style={{ minHeight: '42px', maxHeight: '120px' }}
                onInput={(e) => {
                  const t = e.target as HTMLTextAreaElement;
                  t.style.height = 'auto';
                  t.style.height = Math.min(t.scrollHeight, 120) + 'px';
                }}
              />
            </div>
            <button onClick={() => sendMessage()} disabled={loading || !input.trim()}
              className="btn-primary w-10 h-10 flex-shrink-0 flex items-center justify-center p-0">
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-text-muted mt-2 text-center">AI may make mistakes. Always verify important information.</p>
        </div>
      </div>
    </div>
  );
}
