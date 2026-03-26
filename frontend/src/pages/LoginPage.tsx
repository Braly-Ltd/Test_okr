import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Target } from 'lucide-react';

const demoAccounts = [
  { email: 'ceo@company.com', name: 'Nguyễn Văn A (CEO)', role: 'leadership' },
  { email: 'eng.lead@company.com', name: 'Trần Văn B (Eng Lead)', role: 'team_lead' },
  { email: 'dev1@company.com', name: 'Lê Thị C (Dev)', role: 'employee' },
  { email: 'hr@company.com', name: 'Hoàng Thị E (HR)', role: 'people_ops' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (account: typeof demoAccounts[0]) => {
    setLoading(true);
    setError('');
    try {
      await login(account.email, account.name, account.role);
      navigate('/');
    } catch {
      setError('Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-2xl mb-4">
            <Target className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">OKRs</h1>
          <p className="text-gray-500 mt-2">Goal Management System v1.0</p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Chọn tài khoản demo</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
          )}

          <div className="space-y-3">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                onClick={() => handleLogin(account)}
                disabled={loading}
                className="w-full flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-indigo-300 hover:bg-indigo-50 transition-colors disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold">
                  {account.name.charAt(0)}
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-900">{account.name}</p>
                  <p className="text-xs text-gray-500">{account.email}</p>
                </div>
                <span className="ml-auto text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-md">
                  {account.role}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center">
              Production sẽ sử dụng Google SSO Workspace
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
