import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Cycle } from '../types';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Plus, X } from 'lucide-react';

export default function CyclesPage() {
  const { user } = useAuth();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    year: new Date().getFullYear(),
    quarter: 1,
    start_date: '',
    end_date: '',
    status: 'planning',
  });

  const canManage = user?.role === 'leadership' || user?.role === 'people_ops';

  useEffect(() => {
    loadCycles();
  }, []);

  const loadCycles = async () => {
    try {
      const { data } = await api.get<Cycle[]>('/cycles/');
      setCycles(data);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/cycles/', form);
      setShowCreate(false);
      loadCycles();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Lỗi tạo chu kỳ');
    }
  };

  const updateStatus = async (cycleId: number, status: string) => {
    await api.put(`/cycles/${cycleId}`, { status });
    loadCycles();
  };

  const autoFillDates = (year: number, quarter: number) => {
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = startMonth + 2;
    const endDay = new Date(year, endMonth, 0).getDate();
    setForm((f) => ({
      ...f,
      year,
      quarter,
      name: `Q${quarter} ${year}`,
      start_date: `${year}-${String(startMonth).padStart(2, '0')}-01`,
      end_date: `${year}-${String(endMonth).padStart(2, '0')}-${endDay}`,
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Chu kỳ OKR</h1>
        {canManage && (
          <button
            onClick={() => {
              autoFillDates(new Date().getFullYear(), 1);
              setShowCreate(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-4 h-4" /> Tạo chu kỳ
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="divide-y divide-gray-200">
          {cycles.length === 0 ? (
            <div className="p-12 text-center text-gray-500">Chưa có chu kỳ nào</div>
          ) : (
            cycles.map((cycle) => (
              <div key={cycle.id} className="p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{cycle.name}</h3>
                    <StatusBadge status={cycle.status} />
                  </div>
                  <p className="text-sm text-gray-500">
                    {cycle.start_date} — {cycle.end_date}
                  </p>
                </div>
                {canManage && (
                  <div className="flex gap-2">
                    {cycle.status === 'planning' && (
                      <button
                        onClick={() => updateStatus(cycle.id, 'active')}
                        className="px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100"
                      >
                        Kích hoạt
                      </button>
                    )}
                    {cycle.status === 'active' && (
                      <button
                        onClick={() => updateStatus(cycle.id, 'closed')}
                        className="px-3 py-1.5 text-sm bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100"
                      >
                        Đóng chu kỳ
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Tạo chu kỳ mới</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Năm</label>
                  <input
                    type="number"
                    value={form.year}
                    onChange={(e) => autoFillDates(Number(e.target.value), form.quarter)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quý</label>
                  <select
                    value={form.quarter}
                    onChange={(e) => autoFillDates(form.year, Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value={1}>Q1 (T1–T3)</option>
                    <option value={2}>Q2 (T4–T6)</option>
                    <option value={3}>Q3 (T7–T9)</option>
                    <option value={4}>Q4 (T10–T12)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-gray-600">
                  Hủy
                </button>
                <button type="submit" className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
                  Tạo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
