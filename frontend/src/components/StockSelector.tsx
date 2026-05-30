import React, { useState, useRef, useEffect } from 'react';
import type { StockInfo } from '../types/stock';

interface StockSelectorProps {
  stocks: StockInfo[];
  value: string;
  onChange: (symbol: string) => void;
}

const StockSelector: React.FC<StockSelectorProps> = ({ stocks, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedStock = stocks.find(s => s.symbol === value);

  const filteredStocks = stocks.filter(stock =>
    stock.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (symbol: string) => {
    onChange(symbol);
    setIsOpen(false);
    setSearchTerm('');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl cursor-pointer transition-all duration-300 hover:bg-white/10 hover:border-white/20 min-w-[280px]"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-white/10">
            <span className="text-lg font-bold text-blue-400">📈</span>
          </div>
          <div>
            <div className="text-white font-semibold">
              {selectedStock ? selectedStock.name : '选择股票'}
            </div>
            <div className="text-sm text-gray-400 font-mono">
              {selectedStock ? selectedStock.symbol : '请搜索或选择'}
            </div>
          </div>
        </div>
        <svg
          className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 backdrop-blur-2xl bg-bg-secondary/95 border border-white/10 rounded-xl shadow-2xl shadow-black/50 overflow-hidden z-50 animate-fadeIn">
          <div className="p-3 border-b border-white/10">
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                className="w-full pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all"
                placeholder="搜索股票代码或名称..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-[320px] overflow-y-auto custom-scrollbar">
            {filteredStocks.length > 0 ? (
              filteredStocks.map((stock) => (
                <div
                  key={stock.symbol}
                  className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-all duration-200 hover:bg-white/10 ${
                    stock.symbol === value ? 'bg-blue-500/10 border-l-2 border-blue-500' : ''
                  }`}
                  onClick={() => handleSelect(stock.symbol)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center border border-white/10">
                      <span className="text-xs font-bold text-blue-400">{stock.symbol.slice(0, 2)}</span>
                    </div>
                    <div>
                      <div className="text-white font-medium">{stock.name}</div>
                      <div className="text-xs text-gray-500">{stock.market}</div>
                    </div>
                  </div>
                  <span className="text-sm text-gray-400 font-mono">{stock.symbol}</span>
                </div>
              ))
            ) : (
              <div className="px-4 py-8 text-center text-gray-500">
                未找到匹配的股票
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StockSelector;
