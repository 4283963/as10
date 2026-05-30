import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { StockMetricsResponse } from '../types/stock';

interface KLineChartProps {
  data: StockMetricsResponse | null;
}

const KLineChart: React.FC<KLineChartProps> = ({ data }) => {
  const option = useMemo(() => {
    if (!data || !data.data || data.data.length === 0) {
      return {
        backgroundColor: 'transparent',
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: {
            color: '#6b7280',
            fontSize: 16,
          },
        },
      };
    }

    const dates = data.data.map(item => item.timestamp);
    const klineData = data.data.map(item => [item.open, item.close, item.low, item.high]);
    const volumeData = data.data.map(item => item.volume);
    const ma20Data = data.data.map(item => item.ma20 ?? null);
    const upperData = data.data.map(item => item.upper ?? null);
    const lowerData = data.data.map(item => item.lower ?? null);
    const difData = data.data.map(item => item.dif ?? null);
    const deaData = data.data.map(item => item.dea ?? null);
    const macdData = data.data.map(item => (item.macd ?? null) as number | null);

    const upColor = '#ef4444';
    const downColor = '#22c55e';

    const anomalyPoints = data.data
      .filter(item => item.anomalyType !== 'normal')
      .map((item) => {
        const isBearish = ['volume_crash', 'price_crash'].includes(item.anomalyType);
        const isBullish = ['volume_surge', 'price_surge'].includes(item.anomalyType);
        
        let symbol = 'pin';
        let color = '#f59e0b';
        let label = '异常';

        if (isBearish) {
          symbol = 'arrow';
          color = '#22c55e';
          label = '放量下跌';
        } else if (isBullish) {
          symbol = 'path://M0 0 L12 0 L12 8 L16 8 L6 16 L-4 8 L0 8 Z';
          color = '#ef4444';
          label = '放量上涨';
        } else if (item.anomalyType === 'volume_only') {
          symbol = 'circle';
          color = '#8b5cf6';
          label = '放量';
        }

        return {
          name: label,
          coord: [item.timestamp, isBearish ? item.high : item.low],
          value: label,
          itemStyle: {
            color: color,
          },
          symbol: symbol,
          symbolSize: 12,
          symbolRotate: isBearish ? 180 : 0,
          label: {
            show: true,
            color: color,
            fontSize: 10,
            fontWeight: 'bold',
            formatter: label,
            position: isBearish ? 'top' : 'bottom',
          },
        };
      });

    return {
      backgroundColor: 'transparent',
      animation: true,
      animationDuration: 1000,
      animationEasingUpdate: 'quinticInOut',
      color: ['#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#22c55e'],
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          crossStyle: {
            color: '#4b5563',
          },
          lineStyle: {
            color: '#4b5563',
            type: 'dashed',
          },
        },
        backgroundColor: 'rgba(17, 24, 39, 0.95)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        textStyle: {
          color: '#e5e7eb',
          fontFamily: 'JetBrains Mono, monospace',
        },
        formatter: (params: any) => {
          const date = params[0]?.axisValue || '';
          const dataIndex = dates.indexOf(date);
          const currentPoint = dataIndex >= 0 ? data.data[dataIndex] : null;
          
          let result = `<div style="font-family: 'JetBrains Mono', monospace; min-width: 220px;">`;
          result += `<div style="color: #9ca3af; font-size: 12px; margin-bottom: 8px;">${date}</div>`;
          
          if (currentPoint && currentPoint.anomalyType !== 'normal') {
            const anomalyLabels: Record<string, { label: string; color: string }> = {
              'volume_crash': { label: '⚠️ 放量下跌', color: '#22c55e' },
              'volume_surge': { label: '⚠️ 放量上涨', color: '#ef4444' },
              'price_crash': { label: '⚠️ 价格暴跌', color: '#22c55e' },
              'price_surge': { label: '⚠️ 价格暴涨', color: '#ef4444' },
              'volume_only': { label: '⚠️ 异常放量', color: '#8b5cf6' },
            };
            const anomalyInfo = anomalyLabels[currentPoint.anomalyType] || { label: '异常', color: '#f59e0b' };
            result += `<div style="background: rgba(0,0,0,0.3); padding: 4px 8px; border-radius: 4px; margin-bottom: 8px; border-left: 3px solid ${anomalyInfo.color};">`;
            result += `<span style="color: ${anomalyInfo.color}; font-weight: bold;">${anomalyInfo.label}</span>`;
            result += `<span style="color: #9ca3af; margin-left: 8px; font-size: 11px;">强度: ${currentPoint.anomalyScore.toFixed(2)}</span>`;
            result += `</div>`;
          }
          
          params.forEach((param: any) => {
            if (param.seriesName === 'K线') {
              const [open, close, low, high] = param.data;
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: #9ca3af;">开盘:</span><span style="color: #e5e7eb;">${open?.toFixed(2) || '-'}</span>`;
              result += `</div>`;
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: #9ca3af;">收盘:</span><span style="color: ${close >= open ? upColor : downColor};">${close?.toFixed(2) || '-'}</span>`;
              result += `</div>`;
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: #9ca3af;">最高:</span><span style="color: #e5e7eb;">${high?.toFixed(2) || '-'}</span>`;
              result += `</div>`;
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: #9ca3af;">最低:</span><span style="color: #e5e7eb;">${low?.toFixed(2) || '-'}</span>`;
              result += `</div>`;
            } else if (param.seriesName === '成交量') {
              const vol = param.data;
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: #9ca3af;">成交量:</span><span style="color: #e5e7eb;">${(vol / 10000).toFixed(2)}万</span>`;
              result += `</div>`;
            } else if (param.value !== null && param.value !== undefined && param.seriesName !== 'BOLL上轨' && param.seriesName !== 'BOLL下轨') {
              result += `<div style="display: flex; justify-content: space-between; gap: 20px; margin: 4px 0;">`;
              result += `<span style="color: ${param.color};">${param.marker} ${param.seriesName}:</span><span style="color: #e5e7eb;">${param.value?.toFixed(2) || '-'}</span>`;
              result += `</div>`;
            }
          });
          
          result += `</div>`;
          return result;
        },
      },
      legend: {
        data: ['K线', 'MA20', 'BOLL', 'MACD', '成交量'],
        top: 10,
        textStyle: {
          color: '#9ca3af',
          fontFamily: 'Space Grotesk, sans-serif',
        },
        itemGap: 20,
      },
      grid: [
        {
          left: '60',
          right: '30',
          top: '60',
          height: '45%',
        },
        {
          left: '60',
          right: '30',
          top: '58%',
          height: '20%',
        },
        {
          left: '60',
          right: '30',
          top: '82%',
          height: '12%',
        },
      ],
      xAxis: [
        {
          type: 'category',
          data: dates,
          boundaryGap: true,
          axisLine: {
            lineStyle: {
              color: '#374151',
            },
          },
          axisLabel: {
            color: '#6b7280',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
          },
          splitLine: {
            show: false,
          },
          gridIndex: 0,
        },
        {
          type: 'category',
          data: dates,
          boundaryGap: true,
          axisLine: {
            lineStyle: {
              color: '#374151',
            },
          },
          axisLabel: {
            show: false,
          },
          splitLine: {
            show: false,
          },
          gridIndex: 1,
        },
        {
          type: 'category',
          data: dates,
          boundaryGap: true,
          axisLine: {
            lineStyle: {
              color: '#374151',
            },
          },
          axisLabel: {
            color: '#6b7280',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
          },
          splitLine: {
            show: false,
          },
          gridIndex: 2,
        },
      ],
      yAxis: [
        {
          type: 'value',
          scale: true,
          axisLine: {
            show: true,
            lineStyle: {
              color: '#374151',
            },
          },
          axisTick: {
            show: true,
          },
          axisLabel: {
            color: '#6b7280',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
            formatter: '{value}',
          },
          splitLine: {
            lineStyle: {
              color: '#1f2937',
              type: 'dashed',
            },
          },
          gridIndex: 0,
        },
        {
          type: 'value',
          scale: true,
          axisLine: {
            show: true,
            lineStyle: {
              color: '#374151',
            },
          },
          axisTick: {
            show: true,
          },
          axisLabel: {
            color: '#6b7280',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
            formatter: (value: number) => {
              if (Math.abs(value) >= 10000) {
                return (value / 10000).toFixed(0) + '万';
              }
              return value;
            },
          },
          splitLine: {
            lineStyle: {
              color: '#1f2937',
              type: 'dashed',
            },
          },
          gridIndex: 1,
        },
        {
          type: 'value',
          scale: true,
          axisLine: {
            show: true,
            lineStyle: {
              color: '#374151',
            },
          },
          axisTick: {
            show: true,
          },
          axisLabel: {
            color: '#6b7280',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 11,
          },
          splitLine: {
            lineStyle: {
              color: '#1f2937',
              type: 'dashed',
            },
          },
          gridIndex: 2,
        },
      ],
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: [0, 1, 2],
          start: Math.max(0, 100 - (100 * 60 / Math.max(dates.length, 1))),
          end: 100,
        },
        {
          show: true,
          xAxisIndex: [0, 1, 2],
          type: 'slider',
          bottom: 5,
          height: 24,
          borderColor: '#374151',
          backgroundColor: '#111827',
          fillerColor: 'rgba(59, 130, 246, 0.2)',
          handleStyle: {
            color: '#3b82f6',
          },
          textStyle: {
            color: '#6b7280',
          },
          start: Math.max(0, 100 - (100 * 60 / Math.max(dates.length, 1))),
          end: 100,
          brushSelect: true,
        },
      ],
      series: [
        {
          name: 'K线',
          type: 'candlestick',
          data: klineData,
          xAxisIndex: 0,
          yAxisIndex: 0,
          itemStyle: {
            color: upColor,
            color0: downColor,
            borderColor: upColor,
            borderColor0: downColor,
          },
          markPoint: {
            symbol: 'circle',
            symbolSize: 20,
            symbolOffset: [0, -10],
            data: anomalyPoints,
            animation: true,
            animationDuration: 1000,
            emphasis: {
              itemStyle: {
                shadowBlur: 10,
              },
            },
          },
        },
        {
          name: 'MA20',
          type: 'line',
          data: ma20Data,
          xAxisIndex: 0,
          yAxisIndex: 0,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 2,
            color: '#f59e0b',
          },
        },
        {
          name: 'BOLL上轨',
          type: 'line',
          data: upperData,
          xAxisIndex: 0,
          yAxisIndex: 0,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 1,
            color: '#8b5cf6',
            type: 'dashed',
            opacity: 0.6,
          },
        },
        {
          name: 'BOLL',
          type: 'line',
          data: lowerData,
          xAxisIndex: 0,
          yAxisIndex: 0,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 1,
            color: '#8b5cf6',
            type: 'dashed',
            opacity: 0.6,
          },
        },
        {
          name: '成交量',
          type: 'bar',
          data: volumeData.map((vol, index) => {
            const kline = klineData[index];
            const isUp = kline && kline[1] >= kline[0];
            return {
              value: vol,
              itemStyle: {
                color: isUp ? 'rgba(239, 68, 68, 0.6)' : 'rgba(34, 197, 94, 0.6)',
              },
            };
          }),
          xAxisIndex: 1,
          yAxisIndex: 1,
        },
        {
          name: 'DIF',
          type: 'line',
          data: difData,
          xAxisIndex: 2,
          yAxisIndex: 2,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 1.5,
            color: '#3b82f6',
          },
        },
        {
          name: 'DEA',
          type: 'line',
          data: deaData,
          xAxisIndex: 2,
          yAxisIndex: 2,
          smooth: true,
          symbol: 'none',
          lineStyle: {
            width: 1.5,
            color: '#f59e0b',
          },
        },
        {
          name: 'MACD',
          type: 'bar',
          data: macdData.map((val) => ({
            value: val,
            itemStyle: {
              color: val && val >= 0 ? 'rgba(239, 68, 68, 0.7)' : 'rgba(34, 197, 94, 0.7)',
            },
          })),
          xAxisIndex: 2,
          yAxisIndex: 2,
          barWidth: '60%',
        },
      ],
    };
  }, [data]);

  return (
    <div className="relative backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-6">
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent" />
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white font-['Space_Grotesk']">
          {data?.name || 'K线走势'}
          <span className="ml-2 text-sm text-gray-400 font-mono">{data?.symbol || ''}</span>
        </h3>
        {data && (
          <div className="flex items-center gap-4">
            <div className="text-2xl font-bold text-white font-mono">
              {data.latestPrice.toFixed(2)}
            </div>
            <div className={`text-lg font-mono ${data.change >= 0 ? 'text-up-red' : 'text-down-green'}`}>
              {data.change >= 0 ? '+' : ''}{data.change.toFixed(2)}
              <span className="text-sm ml-1">
                ({data.change >= 0 ? '+' : ''}{data.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        )}
      </div>
      <div className="h-[600px]">
        <ReactECharts
          option={option}
          style={{ height: '100%', width: '100%' }}
          opts={{ renderer: 'canvas' }}
          notMerge={true}
          lazyUpdate={true}
        />
      </div>
    </div>
  );
};

export default KLineChart;
