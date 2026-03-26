import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Objective } from '../types';
import api from '../services/api';
import ProgressBar from '../components/ProgressBar';
import { CheckCircle2, MessageSquare } from 'lucide-react';

export default function CheckInPage() {
  const { user } = useAuth();
  const [objectives, setObjectives] = useState<Objective[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkInData, setCheckInData] = useState<Record<number, { value: string; note: string }>>({});
  const [submitting, setSubmitting] = useState<number | null>(null);
  const [success, setSuccess] = useState<number | null>(null);

  useEffect(() => {
    loadMyObjectives();
  }, []);

  const loadMyObjectives = async () => {
    try {
      const { data } = await api.get<Objective[]>('/objectives/', {
        params: { owner_id: user?.id },
      });
      setObjectives(data);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (krId: number) => {
    const data = checkInData[krId];
    if (!data?.value) return;

    setSubmitting(krId);
    try {
      await api.post(`/check-ins/key-results/${krId}`, {
        value: parseFloat(data.value),
        note: data.note || null,
      });
      setSuccess(krId);
      setTimeout(() => setSuccess(null), 2000);
      setCheckInData((prev) => ({ ...prev, [krId]: { value: '', note: '' } }));
      loadMyObjectives();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Lỗi check-in');
    } finally {
      setSubmitting(null);
    }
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Check-in hàng tuần</h1>
        <p className="text-gray-500 mt-1">Cập nhật tiến độ Key Results của bạn (0-100%)</p>
      </div>

      {objectives.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
          Bạn chưa có OKR nào. Hãy tạo OKR trước khi check-in.
        </div>
      ) : (
        <div className="space-y-6">
          {objectives.map((obj) => (
            <div key={obj.id} className="bg-white rounded-xl border border-gray-200">
              <div className="p-5 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">{obj.title}</h2>
                <div className="mt-2">
                  <ProgressBar value={obj.progress} size="sm" />
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {obj.key_results.map((kr) => (
                  <div key={kr.id} className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-800">{kr.title}</h3>
                        <p className="text-xs text-gray-500 mt-1">
                          Hiện tại: {kr.current_value} / {kr.target_value} {kr.unit}
                        </p>
                      </div>
                      <ProgressBar value={kr.progress} size="sm" />
                    </div>

                    <div className="flex gap-2 mt-3">
                      <input
                        type="number"
                        step="any"
                        placeholder={`Giá trị mới (${kr.unit})`}
                        value={checkInData[kr.id]?.value || ''}
                        onChange={(e) =>
                          setCheckInData((prev) => ({
                            ...prev,
                            [kr.id]: { ...prev[kr.id], value: e.target.value, note: prev[kr.id]?.note || '' },
                          }))
                        }
                        className="w-32 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                      <div className="flex-1 relative">
                        <MessageSquare className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Ghi chú (không bắt buộc)"
                          value={checkInData[kr.id]?.note || ''}
                          onChange={(e) =>
                            setCheckInData((prev) => ({
                              ...prev,
                              [kr.id]: { ...prev[kr.id], value: prev[kr.id]?.value || '', note: e.target.value },
                            }))
                          }
                          className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                        />
                      </div>
                      <button
                        onClick={() => handleCheckIn(kr.id)}
                        disabled={submitting === kr.id || !checkInData[kr.id]?.value}
                        className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm transition-colors"
                      >
                        {success === kr.id ? (
                          <CheckCircle2 className="w-4 h-4 text-green-300" />
                        ) : submitting === kr.id ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                        ) : null}
                        Check-in
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
