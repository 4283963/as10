## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层 (React + Vite)"
        A["浏览器 /market/analysis"]
        B["React Router 路由"]
        C["StockSelector 股票选择器"]
        D["DateRangePicker 时间选择器"]
        E["KLineChart ECharts组件"]
        F["StatsCard 数据概览卡片"]
    end

    subgraph "后端层 (Python + FastAPI)"
        G["FastAPI 应用服务器"]
        H["CORS 中间件"]
        I["API Router /api/v1/stock"]
        J["StockMetricsService 指标服务"]
        K["DataLoader HDF5数据加载器"]
    end

    subgraph "数据层"
        L["HDF5 数据文件 (.h5)"]
        M["Pandas 数据处理引擎"]
        N["TA-Lib / Pandas 指标计算"]
    end

    A --> B
    B --> C & D & E & F
    C & D -->|HTTP GET| I
    I --> J
    J --> K
    K --> L
    L --> M
    M --> N
    N --> J
    J --> I
    I -->|JSON Response| E & F
```

## 2. 技术描述

### 2.1 前端技术栈
- **框架**: React@18 + TypeScript
- **构建工具**: Vite@5
- **路由**: React Router DOM@6
- **图表库**: ECharts@5 + echarts-for-react
- **样式**: TailwindCSS@3
- **HTTP客户端**: Axios
- **状态管理**: React Hooks (useState, useEffect)

### 2.2 后端技术栈
- **Web框架**: FastAPI@0.109
- **ASGI服务器**: Uvicorn
- **数据处理**: Pandas@2.0, NumPy@1.26
- **数据存储**: HDF5 (PyTables / h5py)
- **量化指标**: Pandas 实现（MACD、布林带、MA）
- **跨域**: FastAPI CORSMiddleware

### 2.3 目录结构
```
as10/
├── backend/                    # Python 后端
│   ├── app/
│   │   ├── main.py            # FastAPI 入口
│   │   ├── api/
│   │   │   └── v1/
│   │   │       └── stock.py   # 股票API路由
│   │   ├── services/
│   │   │   └── metrics.py     # 指标计算服务
│   │   └── data/
│   │       └── loader.py      # HDF5数据加载器
│   ├── data/
│   │   └── stock_data.h5      # HDF5数据文件
│   ├── scripts/
│   │   └── generate_sample_data.py  # 样本数据生成
│   ├── requirements.txt
│   └── .python-version
├── frontend/                   # React 前端
│   ├── src/
│   │   ├── pages/
│   │   │   └── MarketAnalysis.tsx  # /market/analysis 页面
│   │   ├── components/
│   │   │   ├── KLineChart.tsx      # K线图组件
│   │   │   ├── StockSelector.tsx   # 股票选择器
│   │   │   ├── DateRangePicker.tsx # 时间选择器
│   │   │   └── StatsCard.tsx       # 数据概览卡片
│   │   ├── services/
│   │   │   └── api.ts              # API调用封装
│   │   ├── types/
│   │   │   └── stock.ts            # TypeScript类型定义
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── .trae/
    └── documents/
        ├── prd.md
        └── architecture.md
```

## 3. 路由定义

### 3.1 前端路由

| 路由 | 页面组件 | 用途 |
|------|----------|------|
| `/market/analysis` | `MarketAnalysis.tsx` | 大盘走势分析页面，包含K线图和指标 |

### 3.2 后端API路由

| 路由 | 方法 | 用途 |
|------|------|------|
| `/api/v1/stock/metrics` | `GET` | 获取股票K线数据及技术指标 |
| `/api/v1/stock/list` | `GET` | 获取可用股票列表 |
| `/health` | `GET` | 健康检查 |

## 4. API 定义

### 4.1 GET /api/v1/stock/metrics

**请求参数 (Query Parameters):**

```typescript
interface StockMetricsRequest {
  symbol: string;           // 股票代码，如 "600519.SH"
  start_date?: string;      // 开始日期，YYYY-MM-DD，可选
  end_date?: string;        // 结束日期，YYYY-MM-DD，可选
  period?: number;          // 时间周期（天），如 30, 90, 180, 365
}
```

**响应数据结构:**

```typescript
interface StockMetricsResponse {
  symbol: string;
  name: string;
  start_date: string;
  end_date: string;
  latest_price: number;
  change_percent: number;
  total_volume: number;
  total_amount: number;
  data: KLineDataPoint[];
}

interface KLineDataPoint {
  date: string;             // 日期 YYYY-MM-DD
  open: number;             // 开盘价
  high: number;             // 最高价
  low: number;              // 最低价
  close: number;            // 收盘价
  volume: number;           // 成交量
  amount: number;           // 成交额
  ma20: number | null;      // 20日均线
  boll_upper: number | null; // 布林带上轨
  boll_middle: number | null; // 布林带中轨
  boll_lower: number | null;  // 布林带下轨
  macd_dif: number | null;   // MACD DIF值
  macd_dea: number | null;   // MACD DEA值
  macd_hist: number | null;  // MACD 柱状图值
}
```

### 4.2 GET /api/v1/stock/list

**响应数据结构:**

```typescript
interface StockInfo {
  symbol: string;
  name: string;
  market: string;
}

interface StockListResponse {
  stocks: StockInfo[];
}
```

### 4.3 Python Pydantic 模型定义

```python
from pydantic import BaseModel
from datetime import date
from typing import List, Optional

class KLineDataPoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: float
    amount: float
    ma20: Optional[float] = None
    boll_upper: Optional[float] = None
    boll_middle: Optional[float] = None
    boll_lower: Optional[float] = None
    macd_dif: Optional[float] = None
    macd_dea: Optional[float] = None
    macd_hist: Optional[float] = None

class StockMetricsResponse(BaseModel):
    symbol: str
    name: str
    start_date: str
    end_date: str
    latest_price: float
    change_percent: float
    total_volume: float
    total_amount: float
    data: List[KLineDataPoint]
```

## 5. 服务器架构图

```mermaid
graph LR
    subgraph "API Layer"
        A["FastAPI Application"]
        B["CORSMiddleware"]
        C["API Router"]
    end

    subgraph "Service Layer"
        D["StockMetricsService"]
        E["IndicatorCalculator"]
    end

    subgraph "Data Access Layer"
        F["HDF5DataLoader"]
        G["Pandas DataFrame"]
    end

    subgraph "Data Storage"
        H[("HDF5 File\nstock_data.h5")]
    end

    A --> B
    B --> C
    C -->|/api/v1/stock/metrics| D
    D --> E
    E -->|计算MACD/布林带/MA20| E
    D --> F
    F -->|读取股票数据| G
    G --> H

    style A fill:#1e3a5f
    style H fill:#3b82f6
```

## 6. 数据模型

### 6.1 HDF5 数据结构

HDF5 文件使用 PyTables 格式存储，每只股票对应一个 table：

```
stock_data.h5
├── /600519.SH (Table)
│   ├── date        (datetime64)
│   ├── open        (float64)
│   ├── high        (float64)
│   ├── low         (float64)
│   ├── close       (float64)
│   ├── volume      (float64)
│   └── amount      (float64)
├── /000001.SZ (Table)
├── /601318.SH (Table)
└── /stocks_info (Table)  # 股票基本信息表
    ├── symbol
    ├── name
    └── market
```

### 6.2 指标计算算法

**1. 20日均线 (MA20):**
```python
df['ma20'] = df['close'].rolling(window=20, min_periods=1).mean()
```

**2. 布林带 (Bollinger Bands):**
```python
df['boll_middle'] = df['close'].rolling(window=20, min_periods=1).mean()
std = df['close'].rolling(window=20, min_periods=1).std()
df['boll_upper'] = df['boll_middle'] + 2 * std
df['boll_lower'] = df['boll_middle'] - 2 * std
```

**3. MACD (Moving Average Convergence Divergence):**
```python
# EMA12, EMA26
ema12 = df['close'].ewm(span=12, adjust=False).mean()
ema26 = df['close'].ewm(span=26, adjust=False).mean()

# DIF = EMA12 - EMA26
df['macd_dif'] = ema12 - ema26

# DEA = EMA(DIF, 9)
df['macd_dea'] = df['macd_dif'].ewm(span=9, adjust=False).mean()

# MACD Histogram = 2 * (DIF - DEA)
df['macd_hist'] = 2 * (df['macd_dif'] - df['macd_dea'])
```
