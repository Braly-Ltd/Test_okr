interface ProgressBarProps {
  value: number; // 0.0 - 1.0
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export default function ProgressBar({ value, size = 'md', showLabel = true }: ProgressBarProps) {
  const percent = Math.round(value * 100);
  const height = size === 'sm' ? 'h-1.5' : size === 'md' ? 'h-2.5' : 'h-4';

  let color = 'bg-red-500';
  if (percent >= 70) color = 'bg-green-500';
  else if (percent >= 40) color = 'bg-yellow-500';
  else if (percent >= 20) color = 'bg-orange-500';

  return (
    <div className="flex items-center gap-2">
      <div className={`flex-1 bg-gray-200 rounded-full ${height} overflow-hidden`}>
        <div
          className={`${color} ${height} rounded-full transition-all duration-500`}
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm font-medium text-gray-600 w-12 text-right">
          {percent}%
        </span>
      )}
    </div>
  );
}
