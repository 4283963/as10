import axios from 'axios';
import type { StockInfo, StockMetricsResponse } from '../types/stock';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getStockList = async (): Promise<StockInfo[]> => {
  const response = await api.get<StockInfo[]>('/stocks');
  return response.data;
};

export const getStockMetrics = async (
  symbol: string,
  startDate?: string,
  endDate?: string,
  period?: string
): Promise<StockMetricsResponse> => {
  const params: Record<string, string> = { symbol };
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  if (period) params.period = period;

  const response = await api.get<StockMetricsResponse>('/stock/metrics', { params });
  return response.data;
};

export default api;
