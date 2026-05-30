import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: number;
  changePercent?: number;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, change, changePercent }) => {
  const isPositive = change !== undefined ? change >= 0 : true;

  const formatNumber = (num: number): string => {
    if (Math.abs(num) >= 1e12) return (num / 1e12).toFixed(2) + '万亿';
    if (Math.abs(num) >= 1e8) return (num / 1e8).toFixed(2) + '亿';
    if (Math.abs(num) >= 1e4) return (num / 1e4).toFixed(2) + '万';
    return num.toFixed(2);
  };

  return (
    <div className="relative group">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      <div className="relative backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-5 transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] hover:shadow-2xl hover:shadow-blue-500/10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400 font-medium tracking-wide">{title}</span>
          {change !== undefined && (
            <div className={`flex items-center gap-1 text-sm font-mono ${isPositive ? 'text-up-red' : 'text-down-green'}`}>
              <span className="text-lg">{isPositive ? '↑' : '↓'}</span>
              <span>{isPositive ? '+' : ''}{change.toFixed(2)}</span>
              {changePercent !== undefined && (
                <span>({isPositive ? '+' : ''}{changePercent.toFixed(2)}%)</span>
              )}
            </div>
          )}
        </div>
        <div className="text-2xl font-bold text-white font-mono tracking-tight">
          {typeof value === 'number' ? formatNumber(value) : value}
        </div>
        <div className="mt-3 h-1 bg-white/5 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-1000 ease-out ${isPositive ? 'bg-gradient-to-r from-up-red/60 to-up-red' : 'bg-gradient-to-r from-down-green/60 to-down-green'}`}
            style={{ width: `${Math.min(Math.abs(changePercent || 0) * 10, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default StatsCard;
