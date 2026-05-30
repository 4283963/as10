from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
import pandas as pd
import numpy as np
import math

from app.data.loader import HDF5DataLoader
from app.services.metrics import calculate_all_indicators, validate_clean_data

router = APIRouter()
loader = HDF5DataLoader()


class StockInfo(BaseModel):
    symbol: str
    name: Optional[str] = None
    market: Optional[str] = None


class KLineDataPoint(BaseModel):
    timestamp: str
    open: float
    high: float
    low: float
    close: float
    volume: float
    ma20: float
    upper: float
    middle: float
    lower: float
    dif: float
    dea: float
    macd: float
    anomalyType: str
    anomalyScore: float


class StockMetricsResponse(BaseModel):
    symbol: str
    name: str
    data: List[KLineDataPoint]
    latestPrice: float
    change: float
    changePercent: float
    volume: float
    turnover: float
    high52Week: float
    low52Week: float
    marketCap: float


STOCK_NAMES: Dict[str, str] = {
    '600519.SH': '贵州茅台',
    '000001.SZ': '平安银行',
    '601318.SH': '中国平安',
}

STOCK_MARKETS: Dict[str, str] = {
    '600519.SH': 'SH',
    '000001.SZ': 'SZ',
    '601318.SH': 'SH',
}


def period_to_days(period: str) -> int:
    mapping = {
        '1m': 30,
        '3m': 90,
        '6m': 180,
        '1y': 365,
        'all': 730,
    }
    return mapping.get(period, 90)


def calculate_date_range(period_days: int, end_date: Optional[str] = None) -> tuple[str, str]:
    if end_date:
        end_dt = datetime.strptime(end_date, '%Y-%m-%d')
    else:
        end_dt = datetime.now()

    start_dt = end_dt - timedelta(days=period_days)
    return start_dt.strftime('%Y-%m-%d'), end_dt.strftime('%Y-%m-%d')


def get_max_date_in_data(df: pd.DataFrame) -> str:
    return df['date'].max()


def safe_float(value: Any, fallback: float = 0.0) -> float:
    try:
        if value is None:
            return fallback
        f = float(value)
        if math.isnan(f) or math.isinf(f):
            return fallback
        return round(f, 4)
    except (ValueError, TypeError):
        return fallback


def calculate_extended_date_range(
    start_date: str,
    end_date: str,
    extend_days: int = 90
) -> tuple[str, str]:
    start_dt = datetime.strptime(start_date, '%Y-%m-%d')
    end_dt = datetime.strptime(end_date, '%Y-%m-%d')
    extended_start = start_dt - timedelta(days=extend_days)
    return extended_start.strftime('%Y-%m-%d'), end_date


def filter_by_date_range(df: pd.DataFrame, start_date: str, end_date: str) -> pd.DataFrame:
    df = df.copy()
    df['date_dt'] = pd.to_datetime(df['date'])
    start_dt = pd.to_datetime(start_date)
    end_dt = pd.to_datetime(end_date)
    df = df[(df['date_dt'] >= start_dt) & (df['date_dt'] <= end_dt)]
    df = df.drop(columns=['date_dt'])
    df = df.sort_values('date').reset_index(drop=True)
    return df


@router.get('/stocks')
async def get_stock_list():
    try:
        symbols = loader.get_stock_list()
        stocks = [
            StockInfo(
                symbol=symbol,
                name=STOCK_NAMES.get(symbol, symbol),
                market=STOCK_MARKETS.get(symbol, '')
            )
            for symbol in symbols
        ]
        return stocks
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get('/stock/metrics')
async def get_stock_metrics(
    symbol: str = Query(..., description='股票代码'),
    startDate: Optional[str] = Query(None, description='开始日期 YYYY-MM-DD'),
    endDate: Optional[str] = Query(None, description='结束日期 YYYY-MM-DD'),
    period: str = Query('3m', description='时间周期 1m/3m/6m/1y/all')
):
    try:
        period_days = period_to_days(period)

        df_full = loader.get_stock_data(symbol)
        if df_full.empty:
            raise HTTPException(
                status_code=404,
                detail=f'No data found for {symbol}'
            )

        max_date = get_max_date_in_data(df_full)

        if not startDate or not endDate:
            startDate, endDate = calculate_date_range(period_days, endDate or max_date)

        extended_start, extended_end = calculate_extended_date_range(
            startDate, endDate, extend_days=90
        )

        df_extended = loader.get_stock_data(symbol, extended_start, extended_end)
        if df_extended.empty:
            df_extended = loader.get_stock_data(symbol, startDate, endDate)

        if df_extended.empty:
            raise HTTPException(
                status_code=404,
                detail=f'No data found for {symbol} in date range'
            )

        df_with_indicators, _ = calculate_all_indicators(df_extended)

        df = filter_by_date_range(df_with_indicators, startDate, endDate)

        if df.empty:
            raise HTTPException(
                status_code=404,
                detail=f'No data found for {symbol} in date range'
            )

        df = validate_clean_data(df)

        data_points = []
        for _, row in df.iterrows():
            close_price = safe_float(row['close'], 0.0)

            anomaly_type = str(row.get('anomaly_type', 'normal'))
            anomaly_score = safe_float(row.get('anomaly_score', 0.0), 0.0)

            dp = KLineDataPoint(
                timestamp=str(row['date']),
                open=safe_float(row['open'], close_price),
                high=safe_float(row['high'], close_price),
                low=safe_float(row['low'], close_price),
                close=close_price,
                volume=safe_float(row['volume'], 0.0),
                ma20=safe_float(row['MA20'], close_price),
                upper=safe_float(row['BOLL_UPPER'], close_price * 1.05),
                middle=safe_float(row['BOLL_MID'], close_price),
                lower=safe_float(row['BOLL_LOWER'], close_price * 0.95),
                dif=safe_float(row['MACD_DIF'], 0.0),
                dea=safe_float(row['MACD_DEA'], 0.0),
                macd=safe_float(row['MACD_HIST'], 0.0),
                anomalyType=anomaly_type,
                anomalyScore=anomaly_score,
            )
            data_points.append(dp)

        last_row = df.iloc[-1]
        first_row = df.iloc[0]
        latest_price = safe_float(last_row['close'], 0.0)
        first_price = safe_float(first_row['close'], latest_price)
        change = latest_price - first_price
        change_percent = (change / first_price) * 100 if first_price != 0 else 0
        total_volume = safe_float(df['volume'].sum(), 0.0)
        total_turnover = safe_float((df['volume'] * df['close']).sum(), 0.0)
        high_52w = safe_float(df['high'].max(), latest_price) * 1.05
        low_52w = safe_float(df['low'].min(), latest_price) * 0.95
        market_cap = latest_price * 1000000000

        response = StockMetricsResponse(
            symbol=symbol,
            name=STOCK_NAMES.get(symbol, symbol),
            data=data_points,
            latestPrice=safe_float(latest_price, 0.0),
            change=safe_float(round(change, 2), 0.0),
            changePercent=safe_float(round(change_percent, 2), 0.0),
            volume=safe_float(total_volume, 0.0),
            turnover=safe_float(total_turnover, 0.0),
            high52Week=safe_float(round(high_52w, 2), latest_price),
            low52Week=safe_float(round(low_52w, 2), latest_price),
            marketCap=safe_float(market_cap, 0.0)
        )

        return response

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
