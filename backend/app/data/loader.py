import os
from typing import List, Optional
import pandas as pd
import h5py
import numpy as np


class HDF5DataLoader:
    def __init__(self, hdf5_path: Optional[str] = None):
        if hdf5_path is None:
            base_dir = os.path.dirname(
                os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
            )
            self.hdf5_path = os.path.join(base_dir, 'data', 'stock_data.h5')
        else:
            self.hdf5_path = hdf5_path

    def get_stock_data(
        self,
        symbol: str,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None
    ) -> pd.DataFrame:
        if not os.path.exists(self.hdf5_path):
            raise FileNotFoundError(
                f"HDF5 file not found: {self.hdf5_path}")

        try:
            key = symbol.replace('.', '_')
            with h5py.File(self.hdf5_path, mode='r') as f:
                if key not in f:
                    raise KeyError(f"Stock symbol {symbol} not found in HDF5")

                group = f[key]
                data = {}
                for col in group.keys():
                    data[col] = group[col][:]

                df = pd.DataFrame(data)

                for col in df.columns:
                    if df[col].dtype == object or isinstance(df[col].iloc[0], bytes):
                        df[col] = df[col].apply(lambda x: x.decode('utf-8') if isinstance(x, bytes) else x)

                if start_date is not None:
                    df = df[df['date'] >= start_date]
                if end_date is not None:
                    df = df[df['date'] <= end_date]

                df = df.sort_values('date').reset_index(drop=True)
                return df

        except Exception as e:
            raise RuntimeError(
                f"Failed to read stock data: {str(e)}")

    def get_stock_list(self) -> List[str]:
        if not os.path.exists(self.hdf5_path):
            raise FileNotFoundError(
                f"HDF5 file not found: {self.hdf5_path}")

        try:
            with h5py.File(self.hdf5_path, mode='r') as f:
                symbols = []
                for key in f.keys():
                    if isinstance(f[key], h5py.Group):
                        symbol = key.replace('_', '.')
                        symbols.append(symbol)
                return sorted(symbols)
        except Exception as e:
            raise RuntimeError(
                f"Failed to get stock list: {str(e)}")
