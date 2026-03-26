const statusConfig: Record<string, { label: string; bg: string; text: string }> = {
  draft: { label: 'Nháp', bg: 'bg-gray-100', text: 'text-gray-600' },
  active: { label: 'Đang thực hiện', bg: 'bg-blue-100', text: 'text-blue-700' },
  completed: { label: 'Hoàn thành', bg: 'bg-green-100', text: 'text-green-700' },
  cancelled: { label: 'Đã hủy', bg: 'bg-red-100', text: 'text-red-700' },
  planning: { label: 'Lên kế hoạch', bg: 'bg-yellow-100', text: 'text-yellow-700' },
  closed: { label: 'Đã đóng', bg: 'bg-gray-100', text: 'text-gray-600' },
};

export default function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || statusConfig.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
