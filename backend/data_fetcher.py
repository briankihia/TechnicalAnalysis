import yfinance as yf
import pandas as pd
from typing import Optional, Dict

class DataFetcher:
    """Fetches market data for Forex pairs free of charge via yfinance across multiple timeframes."""

    @staticmethod
    def get_forex_data(symbol: str, period: str = "1mo", interval: str = "15m") -> Optional[pd.DataFrame]:
        """
        Fetch OHLCV candlestick data for a given pair.
        Intervals supported by yfinance: 1m, 2m, 5m, 15m, 30m, 60m, 1h, 1d, 1wk
        """
        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period=period, interval=interval)
            
            if (df is None or df.empty) and period != "1mo":
                print(f"[WARN] No data returned for {symbol} ({interval}, period={period}). Retrying fallback period='1mo'...")
                df = ticker.history(period="1mo", interval=interval)

            if df is None or df.empty:
                print(f"[WARN] No data returned for {symbol} ({interval})")
                return None
            
            # Clean dataframe columns
            df = df[['Open', 'High', 'Low', 'Close', 'Volume']].copy()
            df.index.name = 'Timestamp'
            return df
        except Exception as e:
            print(f"[ERROR] Failed to fetch data for {symbol} ({interval}): {e}")
            return None

    def fetch_all_timeframes(self, symbol: str, period: str = "1mo") -> Dict[str, pd.DataFrame]:
        """
        Fetches 4 key timeframes required for Day Trading analysis:
        1D (Daily), 4H (Resampled from 1H), 1H (1-Hour), and 15M (15-Minute Execution).
        Returns a dict: {'1d': df, '4h': df, '1h': df, '15m': df}
        """
        tf_data = {}

        # 1. Fetch 15M Execution Data (Dynamic period)
        df_15m = self.get_forex_data(symbol, period=period, interval="15m")
        if df_15m is not None and not df_15m.empty:
            tf_data['15m'] = df_15m

        # 2. Fetch 1H Intermediate Data (Last 3 months)
        df_1h = self.get_forex_data(symbol, period="3mo", interval="1h")
        if df_1h is not None and not df_1h.empty:
            tf_data['1h'] = df_1h
            
            # Resample 1H to 4H
            try:
                df_4h = df_1h.resample('4h').agg({
                    'Open': 'first',
                    'High': 'max',
                    'Low': 'min',
                    'Close': 'last',
                    'Volume': 'sum'
                }).dropna()
                if len(df_4h) >= 20:
                    tf_data['4h'] = df_4h
            except Exception as e:
                print(f"[WARN] Could not resample 1H to 4H for {symbol}: {e}")

        # 3. Fetch 1D Macro Trend Data (Last 1 year)
        df_1d = self.get_forex_data(symbol, period="1y", interval="1d")
        if df_1d is not None and not df_1d.empty:
            tf_data['1d'] = df_1d

        return tf_data

if __name__ == "__main__":
    fetcher = DataFetcher()
    data = fetcher.fetch_all_timeframes("EURUSD=X")
    for tf, df in data.items():
        print(f"TF: {tf} -> {len(df)} candles | Last Close: {df['Close'].iloc[-1]:.5f}")
