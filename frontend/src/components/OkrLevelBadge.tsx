const levelConfig = {
  company: { label: 'Company', bg: 'bg-purple-100', text: 'text-purple-700' },
  team: { label: 'Team', bg: 'bg-blue-100', text: 'text-blue-700' },
  individual: { label: 'Cá nhân', bg: 'bg-green-100', text: 'text-green-700' },
};

export default function OkrLevelBadge({ level }: { level: string }) {
  const config = levelConfig[level as keyof typeof levelConfig] || levelConfig.individual;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
