import pandas as pd
import numpy as np
from datetime import timedelta
from typing import Tuple


def clean_raw_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    numeric_cols = ['open', 'high', 'low', 'close', 'volume', 'amount']
    for col in numeric_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')

    for col in numeric_cols:
        if col in df.columns:
            df[col] = df[col].replace([np.inf, -np.inf], np.nan)

    for col in ['open', 'high', 'low', 'close']:
        if col in df.columns:
            df[col] = df[col].ffill()

    for col in ['volume', 'amount']:
        if col in df.columns:
            df[col] = df[col].fillna(0)

    if 'high' in df.columns and 'low' in df.columns and 'close' in df.columns:
        df['high'] = np.maximum(df['high'], df['close'])
        df['low'] = np.minimum(df['low'], df['close'])

    df = df.dropna(subset=['open', 'high', 'low', 'close'])

    return df


def ensure_continuous_dates(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return df

    df = df.copy()
    df['date'] = pd.to_datetime(df['date'])
    df = df.sort_values('date').reset_index(drop=True)

    start_date = df['date'].min()
    end_date = df['date'].max()
    all_dates = pd.date_range(start=start_date, end=end_date, freq='D')

    df_full = pd.DataFrame({'date': all_dates})
    df_full = df_full.merge(df, on='date', how='left')

    numeric_cols = ['open', 'high', 'low', 'close', 'volume', 'amount']
    for col in numeric_cols:
        if col in df_full.columns:
            df_full[col] = df_full[col].ffill().bfill()

    df_full['date'] = df_full['date'].dt.strftime('%Y-%m-%d')

    return df_full


def calculate_ma(df: pd.DataFrame, window: int = 20) -> pd.DataFrame:
    df = df.copy()
    df[f'MA{window}'] = df['close'].rolling(window=window, min_periods=1).mean()
    return df


def calculate_bollinger_bands(
    df: pd.DataFrame,
    window: int = 20,
    std_dev: int = 2
) -> pd.DataFrame:
    df = df.copy()
    rolling_mean = df['close'].rolling(window=window, min_periods=1).mean()
    rolling_std = df['close'].rolling(window=window, min_periods=1).std()

    std_for_band = rolling_std.fillna(0)

    df['BOLL_MID'] = rolling_mean
    df['BOLL_UPPER'] = rolling_mean + (std_for_band * std_dev)
    df['BOLL_LOWER'] = rolling_mean - (std_for_band * std_dev)
    return df


def calculate_macd(
    df: pd.DataFrame,
    fast: int = 12,
    slow: int = 26,
    signal: int = 9
) -> pd.DataFrame:
    df = df.copy()

    prices = df['close'].values
    ema_fast = np.zeros_like(prices)
    ema_slow = np.zeros_like(prices)

    ema_fast[0] = prices[0]
    ema_slow[0] = prices[0]

    alpha_fast = 2.0 / (fast + 1)
    alpha_slow = 2.0 / (slow + 1)

    for i in range(1, len(prices)):
        ema_fast[i] = alpha_fast * prices[i] + (1 - alpha_fast) * ema_fast[i - 1]
        ema_slow[i] = alpha_slow * prices[i] + (1 - alpha_slow) * ema_slow[i - 1]

    dif = ema_fast - ema_slow

    dea = np.zeros_like(dif)
    dea[0] = dif[0]
    alpha_signal = 2.0 / (signal + 1)
    for i in range(1, len(dif)):
        dea[i] = alpha_signal * dif[i] + (1 - alpha_signal) * dea[i - 1]

    hist = 2 * (dif - dea)

    df['MACD_DIF'] = dif
    df['MACD_DEA'] = dea
    df['MACD_HIST'] = hist
    return df


def fill_indicator_nans(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    indicator_cols = [
        'MA5', 'MA10', 'MA20', 'MA60',
        'BOLL_UPPER', 'BOLL_MID', 'BOLL_LOWER',
        'MACD_DIF', 'MACD_DEA', 'MACD_HIST'
    ]

    for col in indicator_cols:
        if col in df.columns:
            df[col] = df[col].ffill()
            df[col] = df[col].bfill()

    if 'MA20' in df.columns and 'BOLL_MID' not in df.columns:
        df['BOLL_MID'] = df['MA20']

    if 'BOLL_MID' in df.columns:
        if 'BOLL_UPPER' in df.columns:
            df['BOLL_UPPER'] = df['BOLL_UPPER'].fillna(df['BOLL_MID'] * 1.05)
        if 'BOLL_LOWER' in df.columns:
            df['BOLL_LOWER'] = df['BOLL_LOWER'].fillna(df['BOLL_MID'] * 0.95)

    for col in indicator_cols:
        if col in df.columns and df[col].isna().any():
            if col.startswith('MA') or col.startswith('BOLL'):
                df[col] = df[col].fillna(df['close'])
            else:
                df[col] = df[col].fillna(0)

    return df


def validate_clean_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    indicator_cols = [
        'MA5', 'MA10', 'MA20', 'MA60',
        'BOLL_UPPER', 'BOLL_MID', 'BOLL_LOWER',
        'MACD_DIF', 'MACD_DEA', 'MACD_HIST'
    ]

    price_cols = ['open', 'high', 'low', 'close', 'volume', 'amount']

    all_check_cols = price_cols + indicator_cols

    for col in all_check_cols:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors='coerce')
            df[col] = df[col].replace([np.inf, -np.inf], np.nan)

            if df[col].isna().any():
                if col in price_cols:
                    df[col] = df[col].ffill().bfill()
                elif col == 'volume' or col == 'amount':
                    df[col] = df[col].fillna(0)
                else:
                    df[col] = df[col].ffill().bfill()

                if df[col].isna().any():
                    if col in ['open', 'high', 'low', 'close']:
                        df = df.dropna(subset=[col])
                    else:
                        df[col] = df[col].fillna(df['close'] if col.startswith('MA') or col.startswith('BOLL') else 0)

    for col in all_check_cols:
        if col in df.columns:
            df[col] = df[col].round(4)

    return df


def detect_anomalies(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()

    df['vol_ma20'] = df['volume'].rolling(window=20, min_periods=1).mean()
    df['vol_ratio'] = df['volume'] / df['vol_ma20'].replace(0, np.nan)

    df['price_change'] = (df['close'] - df['close'].shift(1)) / df['close'].shift(1).replace(0, np.nan) * 100

    high_volume_threshold = 3.0
    low_volume_threshold = 0.5
    price_drop_threshold = -5.0
    price_surge_threshold = 5.0

    df['anomaly_type'] = 'normal'
    df['anomaly_score'] = 0.0

    volume_spike_mask = df['vol_ratio'] >= high_volume_threshold
    price_drop_mask = df['price_change'] <= price_drop_threshold
    price_surge_mask = df['price_change'] >= price_surge_threshold

    volume_crash_mask = volume_spike_mask & price_drop_mask
    volume_surge_mask = volume_spike_mask & price_surge_mask

    df.loc[volume_crash_mask, 'anomaly_type'] = 'volume_crash'
    df.loc[volume_surge_mask, 'anomaly_type'] = 'volume_surge'

    only_volume_spike = volume_spike_mask & ~price_drop_mask & ~price_surge_mask
    df.loc[only_volume_spike, 'anomaly_type'] = 'volume_only'

    only_price_drop = price_drop_mask & ~volume_spike_mask
    df.loc[only_price_drop, 'anomaly_type'] = 'price_crash'

    only_price_surge = price_surge_mask & ~volume_spike_mask
    df.loc[only_price_surge, 'anomaly_type'] = 'price_surge'

    df.loc[volume_spike_mask | price_drop_mask, 'anomaly_score'] = np.maximum(
        df['vol_ratio'], 0)
    df.loc[price_surge_mask, 'anomaly_score'] = np.maximum(
        df['anomaly_score'], df['price_change'].abs() / 5)

    df['anomaly_score'] = df['anomaly_score'].round(2)
    df['anomaly_score'] = df['anomaly_score'].fillna(0)

    return df


def calculate_all_indicators(df: pd.DataFrame, pad_periods: int = 60) -> Tuple[pd.DataFrame, int]:
    original_len = len(df)

    df = clean_raw_data(df)
    df = ensure_continuous_dates(df)

    df = calculate_ma(df, window=5)
    df = calculate_ma(df, window=10)
    df = calculate_ma(df, window=20)
    df = calculate_ma(df, window=60)
    df = calculate_bollinger_bands(df, window=20, std_dev=2)
    df = calculate_macd(df, fast=12, slow=26, signal=9)
    df = detect_anomalies(df)

    df = fill_indicator_nans(df)
    df = validate_clean_data(df)

    if len(df) > original_len:
        trim_start = len(df) - original_len
        df = df.iloc[trim_start:].reset_index(drop=True)

    return df, original_len
