import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Files, Star, Trash2, Search, MessageSquare,
  Wand2, Settings, LogOut, ChevronLeft, ChevronRight, Cloud,
  HardDrive, Zap,
} from 'lucide-react';
import { useAuthStore, useUIStore } from '../../store';
import { formatBytes } from '../../utils/helpers';
import { cn } from '../../utils/helpers';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/files', icon: Files, label: 'My Files' },
  { to: '/starred', icon: Star, label: 'Starred' },
  { to: '/trash', icon: Trash2, label: 'Trash' },
];

const aiItems = [
  { to: '/ai/search', icon: Search, label: 'AI Search' },
  { to: '/ai/chat', icon: MessageSquare, label: 'AI Chat' },
  { to: '/ai/editor', icon: Wand2, label: 'Image Editor' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const navigate = useNavigate();

  const storagePercent = user ? Math.round((user.storageUsed / user.storageLimit) * 100) : 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 260 : 72 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="fixed left-0 top-0 h-full z-40 flex flex-col bg-surface border-r border-border overflow-hidden"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-border min-h-[64px]">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center flex-shrink-0 shadow-neon">
          <Cloud className="w-4 h-4 text-white" />
        </div>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.1 }}
          >
            <span className="font-display font-700 text-lg text-gradient">CloudVault</span>
          </motion.div>
        )}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="ml-auto p-1 rounded-lg hover:bg-border/40 text-text-muted hover:text-text-primary transition-colors flex-shrink-0"
        >
          {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2 space-y-1">
        <div className="mb-2">
          {sidebarOpen && (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted px-3 mb-2">
              Storage
            </p>
          )}
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('sidebar-item', isActive && 'active', !sidebarOpen && 'justify-center px-2')
              }
              title={!sidebarOpen ? label : undefined}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </NavLink>
          ))}
        </div>

        <div className="pt-2 border-t border-border">
          {sidebarOpen && (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-text-muted px-3 mb-2 mt-2 flex items-center gap-1">
              <Zap className="w-3 h-3 text-accent" /> AI Features
            </p>
          )}
          {aiItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn('sidebar-item', isActive && 'active', !sidebarOpen && 'justify-center px-2')
              }
              title={!sidebarOpen ? label : undefined}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Storage bar */}
      {sidebarOpen && user && (
        <div className="px-3 pb-3 border-t border-border pt-3">
          <div className="bg-panel rounded-lg p-3 border border-border">
            <div className="flex items-center gap-2 mb-2">
              <HardDrive className="w-3.5 h-3.5 text-accent" />
              <span className="text-xs text-text-secondary font-medium">Storage</span>
              <span className="ml-auto text-xs text-text-muted">{storagePercent}%</span>
            </div>
            <div className="w-full bg-border rounded-full h-1.5 mb-1.5">
              <motion.div
                className={cn(
                  'h-1.5 rounded-full',
                  storagePercent > 80 ? 'bg-red-400' : storagePercent > 60 ? 'bg-yellow-400' : 'bg-accent'
                )}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(storagePercent, 100)}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
            <p className="text-xs text-text-muted">
              {formatBytes(user.storageUsed)} / {formatBytes(user.storageLimit)}
            </p>
          </div>
        </div>
      )}

      {/* User + settings */}
      <div className="px-2 pb-4 border-t border-border pt-3 space-y-1">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn('sidebar-item', isActive && 'active', !sidebarOpen && 'justify-center px-2')
          }
          title={!sidebarOpen ? 'Settings' : undefined}
        >
          <Settings className="w-4 h-4 flex-shrink-0" />
          {sidebarOpen && <span>Settings</span>}
        </NavLink>
        <button
          onClick={handleLogout}
          className={cn(
            'sidebar-item w-full text-red-400 hover:text-red-300 hover:bg-red-500/10',
            !sidebarOpen && 'justify-center px-2'
          )}
          title={!sidebarOpen ? 'Logout' : undefined}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {sidebarOpen && <span>Logout</span>}
        </button>

        {sidebarOpen && user && (
          <div className="flex items-center gap-2 px-3 pt-2 mt-1 border-t border-border">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent to-neon-purple flex items-center justify-center flex-shrink-0 text-xs font-bold text-white">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-text-primary truncate">{user.name}</p>
              <p className="text-[10px] text-text-muted truncate">{user.email}</p>
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
