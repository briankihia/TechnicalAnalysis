import yfinance as yf
import pandas as pd
from typing import Optional

class DataFetcher:
    """Fetches market data for Forex pairs free of charge via yfinance or custom APIs."""

    @staticmethod
    def get_forex_data(symbol: str, period: str = "1mo", interval: str = "1h") -> Optional[pd.DataFrame]:
        """
        Fetch OHLCV candlestick data for a given pair.
        Intervals supported by yfinance: 1m, 2m, 5m, 15m, 30m, 60m, 1h, 1d, 1wk
        """
        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period=period, interval=interval)
            
            if df.empty:
                print(f"[WARN] No data returned for {symbol}")
                return None
            
            # Clean dataframe columns
            df = df[['Open', 'High', 'Low', 'Close', 'Volume']].copy()
            df.index.name = 'Timestamp'
            return df
        except Exception as e:
            print(f"[ERROR] Failed to fetch data for {symbol}: {e}")
            return None

if __name__ == "__main__":
    # Quick sanity check test
    fetcher = DataFetcher()
    data = fetcher.get_forex_data("EURUSD=X", period="5d", interval="1h")
    if data is not None:
        print(f"Successfully fetched EUR/USD data:\n{data.tail()}")
