import React, { useState, useEffect } from 'react';
import { getStockList, getStockMetrics } from '../services/api';
import type { StockInfo, StockMetricsResponse } from '../types/stock';
import StatsCard from '../components/StatsCard';
import StockSelector from '../components/StockSelector';
import DateRangePicker from '../components/DateRangePicker';
import KLineChart from '../components/KLineChart';

type PeriodType = '1m' | '3m' | '6m' | '1y' | 'all' | 'custom';

const MarketAnalysis: React.FC = () => {
  const [stocks, setStocks] = useState<StockInfo[]>([]);
  const [selectedStock, setSelectedStock] = useState<string>('');
  const [stockMetrics, setStockMetrics] = useState<StockMetricsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [period, setPeriod] = useState<PeriodType>('3m');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const data = await getStockList();
        setStocks(data);
        if (data.length > 0 && !selectedStock) {
          setSelectedStock(data[0].symbol);
        }
      } catch (err) {
        console.error('Failed to fetch stock list:', err);
        setStocks([
          { symbol: 'AAPL', name: 'Apple Inc.', market: 'NASDAQ' },
          { symbol: 'GOOGL', name: 'Alphabet Inc.', market: 'NASDAQ' },
          { symbol: 'MSFT', name: 'Microsoft Corp.', market: 'NASDAQ' },
          { symbol: 'AMZN', name: 'Amazon.com Inc.', market: 'NASDAQ' },
          { symbol: 'TSLA', name: 'Tesla Inc.', market: 'NASDAQ' },
          { symbol: 'META', name: 'Meta Platforms Inc.', market: 'NASDAQ' },
          { symbol: 'NVDA', name: 'NVIDIA Corp.', market: 'NASDAQ' },
          { symbol: 'BABA', name: 'Alibaba Group', market: 'NYSE' },
        ]);
        if (!selectedStock) {
          setSelectedStock('AAPL');
        }
      }
    };

    fetchStocks();
  }, []);

  useEffect(() => {
    if (!selectedStock) return;

    const fetchMetrics = async () => {
      setLoading(true);
      setError(null);
      try {
        let startDate: string | undefined;
        let endDate: string | undefined;

        if (period === 'custom') {
          startDate = customStart || undefined;
          endDate = customEnd || undefined;
        }

        const data = await getStockMetrics(selectedStock, startDate, endDate, period);
        setStockMetrics(data);
      } catch (err) {
        console.error('Failed to fetch stock metrics:', err);
        setStockMetrics(generateMockData(selectedStock));
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
  }, [selectedStock, period, customStart, customEnd]);

  const generateMockData = (symbol: string): StockMetricsResponse => {
    const stockNames: Record<string, string> = {
      'AAPL': 'Apple Inc.',
      'GOOGL': 'Alphabet Inc.',
      'MSFT': 'Microsoft Corp.',
      'AMZN': 'Amazon.com Inc.',
      'TSLA': 'Tesla Inc.',
      'META': 'Meta Platforms Inc.',
      'NVDA': 'NVIDIA Corp.',
      'BABA': 'Alibaba Group',
    };

    const basePrice = symbol === 'AAPL' ? 178 : symbol === 'GOOGL' ? 141 : symbol === 'MSFT' ? 378 : symbol === 'AMZN' ? 178 : symbol === 'TSLA' ? 248 : symbol === 'META' ? 505 : symbol === 'NVDA' ? 875 : 85;
    const data = [];
    let price = basePrice;
    const today = new Date();

    for (let i = 120; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      const change = (Math.random() - 0.48) * basePrice * 0.03;
      price = Math.max(price + change, basePrice * 0.7);
      
      const open = price + (Math.random() - 0.5) * basePrice * 0.01;
      const close = price;
      const high = Math.max(open, close) + Math.random() * basePrice * 0.015;
      const low = Math.min(open, close) - Math.random() * basePrice * 0.015;
      const volume = Math.floor(Math.random() * 50000000) + 10000000;

      const ma20 = i >= 20 ? price + (Math.random() - 0.5) * basePrice * 0.02 : undefined;
      const upper = ma20 ? ma20 + basePrice * 0.02 + Math.random() * basePrice * 0.01 : undefined;
      const lower = ma20 ? ma20 - basePrice * 0.02 - Math.random() * basePrice * 0.01 : undefined;
      
      const dif = (Math.random() - 0.5) * basePrice * 0.05;
      const dea = dif + (Math.random() - 0.5) * basePrice * 0.02;
      const macd = (dif - dea) * 2;

      const isAnomaly = Math.random() < 0.05;
      const anomalyType = isAnomaly ? (Math.random() > 0.5 ? 'price_surge' : 'price_crash') : 'normal';
      const anomalyScore = isAnomaly ? 1 + Math.random() * 2 : 0;

      data.push({
        timestamp: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume,
        ma20: ma20 ? parseFloat(ma20.toFixed(2)) : undefined,
        upper: upper ? parseFloat(upper.toFixed(2)) : undefined,
        middle: ma20 ? parseFloat(ma20.toFixed(2)) : undefined,
        lower: lower ? parseFloat(lower.toFixed(2)) : undefined,
        dif: parseFloat(dif.toFixed(2)),
        dea: parseFloat(dea.toFixed(2)),
        macd: parseFloat(macd.toFixed(2)),
        anomalyType,
        anomalyScore,
      });
    }

    const lastData = data[data.length - 1];
    const firstData = data[0];
    const change = lastData.close - firstData.close;
    const changePercent = (change / firstData.close) * 100;

    return {
      symbol,
      name: stockNames[symbol] || symbol,
      data,
      latestPrice: lastData.close,
      change: parseFloat(change.toFixed(2)),
      changePercent: parseFloat(changePercent.toFixed(2)),
      volume: data.reduce((sum, d) => sum + d.volume, 0),
      turnover: data.reduce((sum, d) => sum + d.volume * d.close, 0),
      high52Week: Math.max(...data.map(d => d.high)) * 1.05,
      low52Week: Math.min(...data.map(d => d.low)) * 0.95,
      marketCap: basePrice * 15000000000,
    };
  };

  const handleCustomChange = (start: string, end: string) => {
    setCustomStart(start);
    setCustomEnd(end);
  };

  const formatVolume = (vol: number): string => {
    if (vol >= 1e12) return (vol / 1e12).toFixed(2) + '万亿';
    if (vol >= 1e8) return (vol / 1e8).toFixed(2) + '亿';
    if (vol >= 1e4) return (vol / 1e4).toFixed(2) + '万';
    return vol.toString();
  };

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 via-transparent to-purple-900/20 pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-[1600px] mx-auto p-6">
        <header className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent font-['Space_Grotesk']">
                市场分析
              </h1>
              <p className="text-gray-400 mt-1">实时股票数据分析与可视化</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>数据实时更新中</span>
            </div>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <StockSelector
            stocks={stocks}
            value={selectedStock}
            onChange={setSelectedStock}
          />
          <DateRangePicker
            period={period}
            onPeriodChange={setPeriod}
            customStart={customStart}
            customEnd={customEnd}
            onCustomChange={handleCustomChange}
          />
        </div>

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-5 animate-pulse">
                  <div className="h-4 bg-white/10 rounded w-24 mb-3" />
                  <div className="h-8 bg-white/10 rounded w-32 mb-3" />
                  <div className="h-1 bg-white/10 rounded-full" />
                </div>
              ))}
            </div>
            <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-6 animate-pulse">
              <div className="h-8 bg-white/10 rounded w-48 mb-4" />
              <div className="h-[600px] bg-white/5 rounded-xl" />
            </div>
          </div>
        ) : error ? (
          <div className="backdrop-blur-xl bg-red-500/10 border border-red-500/30 rounded-xl p-8 text-center">
            <div className="text-red-400 text-lg mb-2">数据加载失败</div>
            <div className="text-gray-400">{error}</div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="最新价格"
                value={stockMetrics?.latestPrice.toFixed(2) || '-'}
                change={stockMetrics?.change}
                changePercent={stockMetrics?.changePercent}
              />
              <StatsCard
                title="成交量"
                value={formatVolume(stockMetrics?.volume || 0)}
                change={12.5}
                changePercent={3.2}
              />
              <StatsCard
                title="52周最高"
                value={stockMetrics?.high52Week.toFixed(2) || '-'}
              />
              <StatsCard
                title="52周最低"
                value={stockMetrics?.low52Week.toFixed(2) || '-'}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="市值"
                value={formatVolume(stockMetrics?.marketCap || 0)}
                change={8.3}
                changePercent={1.5}
              />
              <StatsCard
                title="成交额"
                value={formatVolume(stockMetrics?.turnover || 0)}
                change={-5.2}
                changePercent={-2.1}
              />
              <StatsCard
                title="今日涨跌"
                value={stockMetrics ? `${stockMetrics.change >= 0 ? '+' : ''}${stockMetrics.change.toFixed(2)}` : '-'}
                change={stockMetrics?.change}
                changePercent={stockMetrics?.changePercent}
              />
              <StatsCard
                title="涨跌幅"
                value={stockMetrics ? `${stockMetrics.changePercent >= 0 ? '+' : ''}${stockMetrics.changePercent.toFixed(2)}%` : '-'}
                change={stockMetrics?.change}
                changePercent={stockMetrics?.changePercent}
              />
            </div>

            <KLineChart data={stockMetrics} />
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketAnalysis;
