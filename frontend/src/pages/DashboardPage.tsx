import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardStats, Objective, Cycle } from '../types';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import OkrLevelBadge from '../components/OkrLevelBadge';
import { Target, TrendingUp, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [activeCycle, setActiveCycle] = useState<Cycle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [cycleRes] = await Promise.all([
        api.get<Cycle>('/cycles/active'),
      ]);
      setActiveCycle(cycleRes.data);

      const cycleId = cycleRes.data?.id;
      const [statsRes, objRes] = await Promise.all([
        api.get<DashboardStats>('/objectives/stats/dashboard', { params: { cycle_id: cycleId } }),
        api.get<Objective[]>('/objectives/', { params: { cycle_id: cycleId } }),
      ]);
      setStats(statsRes.data);
      setObjectives(objRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Tổng Objectives',
      value: stats?.total_objectives || 0,
      icon: Target,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      label: 'Đang tiến triển',
      value: stats?.on_track || 0,
      icon: TrendingUp,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      label: 'Có rủi ro',
      value: stats?.at_risk || 0,
      icon: AlertTriangle,
      color: 'text-yellow-600',
      bg: 'bg-yellow-50',
    },
    {
      label: 'Chậm tiến độ',
      value: stats?.behind || 0,
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
    {
      label: 'Hoàn thành',
      value: stats?.completed || 0,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Xin chào, {user?.name?.split('(')[0]?.trim()}
        </h1>
        <p className="text-gray-500 mt-1">
          {activeCycle ? `${activeCycle.name} (${activeCycle.start_date} — ${activeCycle.end_date})` : 'Chưa có chu kỳ active'}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="bg-white rounded-xl p-5 border border-gray-200">
            <div className={`inline-flex items-center justify-center w-10 h-10 ${bg} rounded-lg mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Overall Progress */}
      {stats && (
        <div className="bg-white rounded-xl p-6 border border-gray-200 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Tiến độ tổng thể</h2>
          <ProgressBar value={stats.avg_progress} size="lg" />
          <p className="text-sm text-gray-500 mt-2">
            OKR Score trung bình: {(stats.avg_progress).toFixed(2)} / 1.0
          </p>
        </div>
      )}

      {/* Objectives List */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Danh sách OKRs</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {objectives.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Chưa có OKR nào trong chu kỳ này</div>
          ) : (
            objectives.map((obj) => (
              <div key={obj.id} className="p-5 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <OkrLevelBadge level={obj.level} />
                    <h3 className="font-medium text-gray-900">{obj.title}</h3>
                  </div>
                  <span className="text-sm text-gray-500">
                    {obj.owner?.name?.split('(')[0]?.trim()}
                  </span>
                </div>
                <ProgressBar value={obj.progress} size="sm" />
                <div className="mt-2 space-y-1">
                  {obj.key_results.map((kr) => (
                    <div key={kr.id} className="flex items-center gap-2 text-sm text-gray-600">
                      <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                      <span className="flex-1">{kr.title}</span>
                      <span className="text-xs text-gray-400">
                        {kr.current_value}/{kr.target_value} {kr.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
