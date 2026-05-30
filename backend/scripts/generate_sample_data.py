import os
import sys
import numpy as np
import pandas as pd
import h5py
from datetime import datetime, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

STOCKS_CONFIG = [
    {'symbol': '600519.SH', 'name': '贵州茅台', 'initial_price': 1700.0, 'mu': 0.08, 'sigma': 0.25},
    {'symbol': '000001.SZ', 'name': '平安银行', 'initial_price': 11.0, 'mu': 0.05, 'sigma': 0.30},
    {'symbol': '601318.SH', 'name': '中国平安', 'initial_price': 45.0, 'mu': 0.06, 'sigma': 0.28},
]

TRADING_DAYS = 500
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_PATH = os.path.join(BASE_DIR, 'data', 'stock_data.h5')


def generate_trading_days(start_date: datetime, num_days: int) -> list[datetime]:
    days = []
    current = start_date
    while len(days) < num_days:
        if current.weekday() < 5:
            days.append(current)
        current += timedelta(days=1)
    return days


def geometric_brownian_motion(
    S0: float,
    mu: float,
    sigma: float,
    T: float,
    N: int,
    seed: int = None
) -> np.ndarray:
    if seed is not None:
        np.random.seed(seed)

    dt = T / N
    t = np.linspace(0, T, N)
    W = np.random.standard_normal(size=N)
    W = np.cumsum(W) * np.sqrt(dt)

    drift = (mu - 0.5 * sigma ** 2) * t
    diffusion = sigma * W
    S = S0 * np.exp(drift + diffusion)
    return S


def generate_stock_data(config: dict, start_date: datetime, seed: int) -> pd.DataFrame:
    symbol = config['symbol']
    S0 = config['initial_price']
    mu = config['mu']
    sigma = config['sigma']

    trading_days = generate_trading_days(start_date, TRADING_DAYS)
    N = len(trading_days)

    close_prices = geometric_brownian_motion(S0, mu, sigma, 2.0, N, seed)

    data = []
    prev_close = S0
    for i, day in enumerate(trading_days):
        close = close_prices[i]

        daily_range = np.abs(np.random.normal(0, sigma * prev_close / np.sqrt(252))) * 2
        open_price = prev_close + np.random.normal(0, daily_range * 0.2)
        high = max(open_price, close) + np.random.uniform(0, daily_range * 0.3)
        low = min(open_price, close) - np.random.uniform(0, daily_range * 0.3)

        volume = np.random.randint(100000, 5000000)
        amount = volume * (open_price + close) / 2

        data.append({
            'date': day.strftime('%Y-%m-%d'),
            'open': round(open_price, 2),
            'high': round(high, 2),
            'low': round(low, 2),
            'close': round(close, 2),
            'volume': float(volume),
            'amount': round(amount, 2),
        })

        prev_close = close

    df = pd.DataFrame(data)
    return df


def save_df_to_hdf5(df: pd.DataFrame, h5file: h5py.File, key: str) -> None:
    group = h5file.create_group(key)
    for col in df.columns:
        if df[col].dtype == object:
            dt = h5py.string_dtype(encoding='utf-8')
            group.create_dataset(col, data=df[col].values.astype('S'), dtype=dt)
        else:
            group.create_dataset(col, data=df[col].values)


def read_df_from_hdf5(h5file: h5py.File, key: str) -> pd.DataFrame:
    group = h5file[key]
    data = {}
    for col in group.keys():
        data[col] = group[col][:]
    df = pd.DataFrame(data)
    for col in df.columns:
        if df[col].dtype == object or isinstance(df[col].iloc[0], bytes):
            df[col] = df[col].apply(
                lambda x: x.decode('utf-8') if isinstance(x, bytes) else x
            )
    return df


def main():
    end_date = datetime.now()
    start_date = end_date - timedelta(days=TRADING_DAYS * 2)

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)

    if os.path.exists(OUTPUT_PATH):
        os.remove(OUTPUT_PATH)

    with h5py.File(OUTPUT_PATH, mode='w') as f:
        for idx, config in enumerate(STOCKS_CONFIG):
            print(f"Generating data for {config['symbol']} ({config['name']})...")
            df = generate_stock_data(config, start_date, seed=idx + 42)
            key = config['symbol'].replace('.', '_')
            save_df_to_hdf5(df, f, key)
            print(f"  Saved {len(df)} records to {key}")

    print(f"\nHDF5 file created at: {OUTPUT_PATH}")

    with h5py.File(OUTPUT_PATH, mode='r') as f:
        print("\nContents of HDF5 file:")
        for key in f.keys():
            df = read_df_from_hdf5(f, key)
            print(f"  {key}: {len(df)} rows")
            print(f"    Date range: {df['date'].iloc[0]} to {df['date'].iloc[-1]}")
            print(f"    Close range: {df['close'].min():.2f} to {df['close'].max():.2f}")


if __name__ == '__main__':
    main()
