import React from 'react';
import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  titulo: string;
  valor: React.ReactNode;
  icon: LucideIcon;
  colorVariant?: 'emerald' | 'blue' | 'purple' | 'amber';
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  titulo,
  valor,
  icon: Icon,
  colorVariant = 'emerald',
  className = ''
}) => {
  const colorMap = {
    emerald: {
      borderHover: 'hover:border-emerald-500/30',
      glow: 'bg-emerald-500/5 group-hover:bg-emerald-500/10',
      iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
    },
    blue: {
      borderHover: 'hover:border-blue-500/30',
      glow: 'bg-blue-500/5 group-hover:bg-blue-500/10',
      iconBg: 'bg-blue-500/10 border-blue-500/20 text-blue-400'
    },
    purple: {
      borderHover: 'hover:border-purple-500/30',
      glow: 'bg-purple-500/5 group-hover:bg-purple-500/10',
      iconBg: 'bg-purple-500/10 border-purple-500/20 text-purple-400'
    },
    amber: {
      borderHover: 'hover:border-amber-500/30',
      glow: 'bg-amber-500/5 group-hover:bg-amber-500/10',
      iconBg: 'bg-amber-500/10 border-amber-500/20 text-amber-400'
    }
  };

  const currentVariant = colorMap[colorVariant];

  return (
    <div className={`bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 sm:p-6 relative overflow-hidden group ${currentVariant.borderHover} transition-all ${className}`}>
      <div className={`absolute top-0 right-0 w-24 h-24 rounded-full blur-2xl ${currentVariant.glow} transition-all`} />
      <div className="flex items-center justify-between text-slate-400 mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{titulo}</span>
        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${currentVariant.iconBg}`}>
          <Icon size={16} />
        </div>
      </div>
      <div className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight">
        {valor}
      </div>
    </div>
  );
};
