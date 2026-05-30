export interface KLineDataPoint {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma20?: number;
  upper?: number;
  middle?: number;
  lower?: number;
  dif?: number;
  dea?: number;
  macd?: number;
  anomalyType: string;
  anomalyScore: number;
}

export interface StockMetricsResponse {
  symbol: string;
  name: string;
  data: KLineDataPoint[];
  latestPrice: number;
  change: number;
  changePercent: number;
  volume: number;
  turnover: number;
  high52Week: number;
  low52Week: number;
  marketCap: number;
}

export interface StockInfo {
  symbol: string;
  name: string;
  market: string;
}
