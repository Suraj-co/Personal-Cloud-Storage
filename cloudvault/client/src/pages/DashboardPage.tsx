import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { HardDrive, Files, Image, Video, FileText, Copy, Zap, TrendingUp, AlertTriangle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { dashboardAPI } from '../services/api';
import { DashboardStats } from '../types';
import { formatBytes, formatDate } from '../utils/helpers';
import FileCard from '../components/files/FileCard';
import { useAuthStore } from '../store';

const PIE_COLORS = ['#3b82f6', '#a855f7', '#22d3ee', '#f43f5e', '#f59e0b'];

function StatCard({ icon: Icon, label, value, sub, color }: any) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      className="stat-card flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xs text-text-muted mb-0.5">{label}</p>
        <p className="text-xl font-display font-semibold text-text-primary">{value}</p>
        {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: statsData, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardAPI.getStats().then((r) => r.data.data as DashboardStats),
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['dashboard-analytics'],
    queryFn: () => dashboardAPI.getAnalytics().then((r) => r.data.data),
  });

  const { data: suggestions } = useQuery({
    queryKey: ['dashboard-suggestions'],
    queryFn: () => dashboardAPI.getSuggestions().then((r) => r.data.data),
  });

  const pieData = statsData
    ? Object.entries(statsData.storage.byType).map(([type, val]) => ({
        name: type, value: val.size, count: val.count,
      }))
    : [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-panel rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-panel rounded-xl animate-pulse border border-border" />)}
        </div>
      </div>
    );
  }

  const stats = statsData;

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-display font-semibold text-text-primary">
          Good day, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-text-muted text-sm mt-1">Here's what's happening with your vault</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={HardDrive} label="Storage Used" value={formatBytes(stats?.storage.used || 0)}
          sub={`of ${formatBytes(stats?.storage.limit || 0)} • ${stats?.storage.percent || 0}%`}
          color="bg-accent/10 text-accent" />
        <StatCard icon={Files} label="Total Files" value={stats?.files.total || 0}
          sub="across all folders" color="bg-neon-purple/10 text-neon-purple" />
        <StatCard icon={Copy} label="Duplicates" value={stats?.duplicates || 0}
          sub="potential duplicates" color="bg-yellow-500/10 text-yellow-400" />
        <StatCard icon={Zap} label="AI Processed"
          value={Object.values(stats?.files.byType || {}).reduce((a, b) => a + b.count, 0)}
          sub="files with AI insights" color="bg-neon-green/10 text-neon-green" />
      </div>

      {/* Storage bar */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-text-primary">Storage Overview</h2>
          <span className="text-xs text-text-muted">{stats?.storage.percent || 0}% used</span>
        </div>
        <div className="w-full bg-border rounded-full h-2 mb-4">
          <motion.div className="h-2 rounded-full bg-gradient-to-r from-accent to-neon-purple"
            initial={{ width: 0 }} animate={{ width: `${Math.min(stats?.storage.percent || 0, 100)}%` }}
            transition={{ duration: 1.2, ease: 'easeOut' }} />
        </div>
        <div className="flex gap-4 flex-wrap">
          {Object.entries(stats?.storage.byType || {}).map(([type, val]) => (
            <div key={type} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-accent" />
              <span className="text-xs text-text-muted capitalize">{type}</span>
              <span className="text-xs font-medium text-text-secondary">{formatBytes(val.size)}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Upload trend */}
        <div className="lg:col-span-2 card">
          <h2 className="text-sm font-medium text-text-primary mb-4">Upload Activity (30 days)</h2>
          {analyticsData?.uploadsByDay?.length > 0 ? (
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={analyticsData.uploadsByDay}>
                <defs>
                  <linearGradient id="uploadGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="_id" tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#141c2e', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#uploadGrad)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-text-muted text-sm">No upload data yet</div>
          )}
        </div>

        {/* File type pie */}
        <div className="card">
          <h2 className="text-sm font-medium text-text-primary mb-4">File Types</h2>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={120}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={30} outerRadius={55}
                    dataKey="value" paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#141c2e', border: '1px solid #1e2d45', borderRadius: 8, fontSize: 11 }}
                    formatter={(v: any) => formatBytes(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-xs text-text-muted capitalize flex-1">{item.name}</span>
                    <span className="text-xs text-text-secondary">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-32 flex items-center justify-center text-text-muted text-sm">No files yet</div>
          )}
        </div>
      </div>

      {/* AI Suggestions */}
      {suggestions && (suggestions.duplicates.length > 0 || suggestions.largeFiles.length > 0) && (
        <div className="card border-yellow-500/20">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-yellow-400" />
            <h2 className="text-sm font-medium text-text-primary">AI Suggestions</h2>
          </div>
          <div className="space-y-2">
            {suggestions.duplicates.length > 0 && (
              <div className="flex items-start gap-3 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
                <Copy className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-text-primary">Duplicate Files Detected</p>
                  <p className="text-xs text-text-muted">{suggestions.duplicates.length} duplicate group(s) found. Visit AI Search to review and clean up.</p>
                </div>
              </div>
            )}
            {suggestions.largeFiles.length > 0 && (
              <div className="flex items-start gap-3 p-3 bg-red-500/5 border border-red-500/20 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-medium text-text-primary">Large Files</p>
                  <p className="text-xs text-text-muted">{suggestions.largeFiles.length} file(s) over 50MB taking up significant storage.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Files */}
      {stats?.recentFiles && stats.recentFiles.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-text-primary">Recent Files</h2>
            <a href="/files" className="text-xs text-accent hover:text-accent-glow transition-colors">View all →</a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
            {stats.recentFiles.map((file) => (
              <FileCard key={file._id} file={file} viewMode="grid" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
