import React from 'react';

type PeriodType = '1m' | '3m' | '6m' | '1y' | 'all' | 'custom';

interface DateRangePickerProps {
  period: PeriodType;
  onPeriodChange: (period: PeriodType) => void;
  customStart?: string;
  customEnd?: string;
  onCustomChange?: (start: string, end: string) => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({
  period,
  onPeriodChange,
  customStart,
  customEnd,
  onCustomChange,
}) => {
  const periods: { key: PeriodType; label: string }[] = [
    { key: '1m', label: '1月' },
    { key: '3m', label: '3月' },
    { key: '6m', label: '6月' },
    { key: '1y', label: '1年' },
    { key: 'all', label: '全部' },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 p-1.5 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl">
        {periods.map((p) => (
          <button
            key={p.key}
            className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              period === p.key
                ? 'text-white bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg shadow-blue-500/25'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
            onClick={() => onPeriodChange(p.key)}
          >
            {p.label}
            {period === p.key && (
              <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/20 to-purple-500/20 animate-pulse" />
            )}
          </button>
        ))}
        <button
          className={`relative px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
            period === 'custom'
              ? 'text-white bg-gradient-to-r from-blue-600 to-purple-600 shadow-lg shadow-blue-500/25'
              : 'text-gray-400 hover:text-white hover:bg-white/5'
          }`}
          onClick={() => onPeriodChange('custom')}
        >
          自定义
        </button>
      </div>

      {period === 'custom' && (
        <div className="flex items-center gap-3 p-4 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl animate-fadeIn">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">开始日期:</label>
            <input
              type="date"
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all"
              value={customStart || ''}
              onChange={(e) => onCustomChange?.(e.target.value, customEnd || '')}
            />
          </div>
          <div className="text-gray-500">至</div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">结束日期:</label>
            <input
              type="date"
              className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all"
              value={customEnd || ''}
              onChange={(e) => onCustomChange?.(customStart || '', e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;
