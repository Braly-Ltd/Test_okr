import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Objective, Cycle } from '../types';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import OkrLevelBadge from '../components/OkrLevelBadge';
import StatusBadge from '../components/StatusBadge';
import { Plus, ChevronDown, ChevronRight, X } from 'lucide-react';

interface CreateForm {
  title: string;
  description: string;
  level: string;
  cycle_id: number;
  parent_objective_id: number | null;
  key_results: { title: string; unit: string; start_value: number; target_value: number }[];
}

export default function ObjectivesPage() {
  const { user } = useAuth();
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [selectedCycle, setSelectedCycle] = useState<number | null>(null);
  const [filterLevel, setFilterLevel] = useState<string>('');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<CreateForm>({
    title: '',
    description: '',
    level: 'individual',
    cycle_id: 0,
    parent_objective_id: null,
    key_results: [{ title: '', unit: '%', start_value: 0, target_value: 100 }],
  });

  useEffect(() => {
    loadCycles();
  }, []);

  useEffect(() => {
    if (selectedCycle) loadObjectives();
  }, [selectedCycle, filterLevel]);

  const loadCycles = async () => {
    const { data } = await api.get<Cycle[]>('/cycles/');
    setCycles(data);
    const active = data.find((c) => c.status === 'active');
    if (active) {
      setSelectedCycle(active.id);
      setForm((f) => ({ ...f, cycle_id: active.id }));
    } else if (data.length > 0) {
      setSelectedCycle(data[0].id);
      setForm((f) => ({ ...f, cycle_id: data[0].id }));
    }
  };

  const loadObjectives = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { cycle_id: selectedCycle };
      if (filterLevel) params.level = filterLevel;
      const { data } = await api.get<Objective[]>('/objectives/', { params });
      setObjectives(data);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const addKR = () => {
    setForm((f) => ({
      ...f,
      key_results: [...f.key_results, { title: '', unit: '%', start_value: 0, target_value: 100 }],
    }));
  };

  const removeKR = (index: number) => {
    setForm((f) => ({
      ...f,
      key_results: f.key_results.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/objectives/', form);
      setShowCreate(false);
      setForm({
        title: '',
        description: '',
        level: 'individual',
        cycle_id: selectedCycle || 0,
        parent_objective_id: null,
        key_results: [{ title: '', unit: '%', start_value: 0, target_value: 100 }],
      });
      loadObjectives();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Lỗi tạo Objective');
    }
  };

  const companyObjs = objectives.filter((o) => o.level === 'company');
  const teamObjs = objectives.filter((o) => o.level === 'team');
  const individualObjs = objectives.filter((o) => o.level === 'individual');

  const renderObjective = (obj: Objective) => {
    const isExpanded = expanded.has(obj.id);
    const children = objectives.filter((o) => o.parent_objective_id === obj.id);

    return (
      <div key={obj.id} className="border border-gray-200 rounded-lg mb-3">
        <div
          className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
          onClick={() => toggleExpand(obj.id)}
        >
          <div className="flex items-start gap-3">
            {children.length > 0 ? (
              isExpanded ? (
                <ChevronDown className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
              ) : (
                <ChevronRight className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
              )
            ) : (
              <div className="w-5" />
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <OkrLevelBadge level={obj.level} />
                <StatusBadge status={obj.status} />
              </div>
              <h3 className="font-medium text-gray-900">{obj.title}</h3>
              {obj.description && (
                <p className="text-sm text-gray-500 mt-1">{obj.description}</p>
              )}
              <div className="mt-2">
                <ProgressBar value={obj.progress} size="sm" />
              </div>
            </div>
            <span className="text-sm text-gray-500 shrink-0">
              {obj.owner?.name?.split('(')[0]?.trim()}
            </span>
          </div>
        </div>

        {isExpanded && (
          <div className="border-t border-gray-200 px-4 py-3 bg-gray-50">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Key Results</h4>
            {obj.key_results.map((kr) => (
              <div key={kr.id} className="flex items-center gap-3 py-2">
                <div className="flex-1">
                  <p className="text-sm text-gray-800">{kr.title}</p>
                  <div className="mt-1">
                    <ProgressBar value={kr.progress} size="sm" />
                  </div>
                </div>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {kr.current_value} / {kr.target_value} {kr.unit}
                </span>
              </div>
            ))}

            {/* Child objectives */}
            {children.length > 0 && (
              <div className="mt-3 ml-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">OKRs liên kết</h4>
                {children.map(renderObjective)}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">OKRs</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" /> Tạo OKR
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6">
        <select
          value={selectedCycle || ''}
          onChange={(e) => setSelectedCycle(Number(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        >
          {cycles.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        >
          <option value="">Tất cả cấp</option>
          <option value="company">Company</option>
          <option value="team">Team</option>
          <option value="individual">Cá nhân</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      ) : (
        <div>
          {/* Show by hierarchy if not filtering */}
          {!filterLevel && companyObjs.length > 0 && (
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Company OKRs
              </h2>
              {companyObjs.map(renderObjective)}
            </div>
          )}
          {!filterLevel && teamObjs.length > 0 && (
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Team OKRs
              </h2>
              {teamObjs.map(renderObjective)}
            </div>
          )}
          {!filterLevel && individualObjs.length > 0 && (
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                OKRs Cá nhân
              </h2>
              {individualObjs.map(renderObjective)}
            </div>
          )}
          {filterLevel && objectives.map(renderObjective)}
          {objectives.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              Chưa có OKR nào. Hãy tạo OKR đầu tiên!
            </div>
          )}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold">Tạo Objective mới</h2>
              <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="VD: Nâng cao trải nghiệm người dùng"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cấp</label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    {user?.role === 'leadership' && <option value="company">Company</option>}
                    {(user?.role === 'leadership' || user?.role === 'team_lead') && (
                      <option value="team">Team</option>
                    )}
                    <option value="individual">Cá nhân</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Liên kết với Objective (Cascade)
                  </label>
                  <select
                    value={form.parent_objective_id || ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        parent_objective_id: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Không liên kết</option>
                    {objectives
                      .filter((o) => o.level !== 'individual')
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          [{o.level}] {o.title}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">Key Results</label>
                  <button
                    type="button"
                    onClick={addKR}
                    className="text-sm text-indigo-600 hover:text-indigo-800"
                  >
                    + Thêm KR
                  </button>
                </div>
                {form.key_results.map((kr, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      required
                      value={kr.title}
                      onChange={(e) => {
                        const krs = [...form.key_results];
                        krs[i].title = e.target.value;
                        setForm((f) => ({ ...f, key_results: krs }));
                      }}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="VD: Tăng rating từ 3.8 lên 4.5"
                    />
                    <input
                      type="number"
                      required
                      value={kr.target_value}
                      onChange={(e) => {
                        const krs = [...form.key_results];
                        krs[i].target_value = Number(e.target.value);
                        setForm((f) => ({ ...f, key_results: krs }));
                      }}
                      className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="Target"
                    />
                    <input
                      type="text"
                      value={kr.unit}
                      onChange={(e) => {
                        const krs = [...form.key_results];
                        krs[i].unit = e.target.value;
                        setForm((f) => ({ ...f, key_results: krs }));
                      }}
                      className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="Đơn vị"
                    />
                    {form.key_results.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeKR(i)}
                        className="text-red-400 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Tạo Objective
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
