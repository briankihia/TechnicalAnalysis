import pandas as pd
import numpy as np

class TechnicalAnalysisEngine:
    """Core calculation engine for technical analysis indicators, swing pivots, and chart patterns."""

    @staticmethod
    def calculate_ema(df: pd.DataFrame, period: int = 50, col_name: str = None) -> pd.Series:
        if col_name is None:
            col_name = f"EMA_{period}"
        df[col_name] = df['Close'].ewm(span=period, adjust=False).mean()
        return df[col_name]

    @staticmethod
    def calculate_sma(df: pd.DataFrame, period: int = 200, col_name: str = None) -> pd.Series:
        if col_name is None:
            col_name = f"SMA_{period}"
        df[col_name] = df['Close'].rolling(window=period).mean()
        return df[col_name]

    @staticmethod
    def calculate_rsi(df: pd.DataFrame, period: int = 14) -> pd.Series:
        delta = df['Close'].diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
        
        rs = gain / (loss + 1e-10)
        df['RSI'] = 100 - (100 / (1 + rs))
        return df['RSI']

    @staticmethod
    def calculate_macd(df: pd.DataFrame, fast: int = 12, slow: int = 26, signal: int = 9) -> pd.DataFrame:
        exp1 = df['Close'].ewm(span=fast, adjust=False).mean()
        exp2 = df['Close'].ewm(span=slow, adjust=False).mean()
        df['MACD'] = exp1 - exp2
        df['MACD_Signal'] = df['MACD'].ewm(span=signal, adjust=False).mean()
        df['MACD_Hist'] = df['MACD'] - df['MACD_Signal']
        return df

    @staticmethod
    def calculate_atr(df: pd.DataFrame, period: int = 14) -> pd.Series:
        high_low = df['High'] - df['Low']
        high_close = (df['High'] - df['Close'].shift()).abs()
        low_close = (df['Low'] - df['Close'].shift()).abs()
        
        ranges = pd.concat([high_low, high_close, low_close], axis=1)
        true_range = ranges.max(axis=1)
        df['ATR'] = true_range.rolling(period).mean()
        return df['ATR']

    @staticmethod
    def detect_pivots(df: pd.DataFrame, window: int = 3) -> list[dict]:
        pivots = []
        n = len(df)
        if n < (2 * window + 1):
            return pivots

        for i in range(window, n - window):
            high_val = df['High'].iloc[i]
            low_val = df['Low'].iloc[i]
            
            is_high = True
            for j in range(i - window, i + window + 1):
                if j != i and df['High'].iloc[j] >= high_val:
                    is_high = False
                    break
            if is_high:
                pivots.append({
                    "type": "HIGH",
                    "idx": i,
                    "time": df.index[i],
                    "price": high_val
                })

            is_low = True
            for j in range(i - window, i + window + 1):
                if j != i and df['Low'].iloc[j] <= low_val:
                    is_low = False
                    break
            if is_low:
                pivots.append({
                    "type": "LOW",
                    "idx": i,
                    "time": df.index[i],
                    "price": low_val
                })

        pivots.sort(key=lambda x: x['idx'])
        return pivots

    @classmethod
    def detect_w_pattern(cls, df: pd.DataFrame, pivots: list[dict], tolerance: float = 0.0030) -> dict | None:
        if len(pivots) < 3:
            return None

        recent_pivots = pivots[-10:]
        for i in range(len(recent_pivots) - 2):
            p1 = recent_pivots[i]      # L1
            p2 = recent_pivots[i+1]    # P1 (Neckline Peak)
            p3 = recent_pivots[i+2]    # L2

            if p1['type'] == 'LOW' and p2['type'] == 'HIGH' and p3['type'] == 'LOW':
                l1_price = p1['price']
                neckline = p2['price']
                l2_price = p3['price']
                
                diff_ratio = abs(l1_price - l2_price) / l1_price
                if diff_ratio <= tolerance:
                    curr_price = df['Close'].iloc[-1]
                    if curr_price >= (neckline * 0.997):
                        pattern_height = neckline - min(l1_price, l2_price)
                        sl = min(l1_price, l2_price) - (pattern_height * 0.1)
                        if sl >= curr_price:
                            sl = curr_price - (0.0020 if curr_price > 10 else 0.20)
                        risk = curr_price - sl
                        tp = curr_price + (2.0 * risk)
                        
                        return {
                            "pattern": "W-Pattern (Double Bottom)",
                            "direction": "BUY",
                            "l1": (p1['idx'], p1['time'], p1['price']),
                            "neckline_pivot": (p2['idx'], p2['time'], p2['price']),
                            "l2": (p3['idx'], p3['time'], p3['price']),
                            "curr": (len(df) - 1, df.index[-1], curr_price),
                            "neckline_price": neckline,
                            "stop_loss": sl,
                            "take_profit": tp,
                            "height": pattern_height
                        }
        return None

    @classmethod
    def detect_m_pattern(cls, df: pd.DataFrame, pivots: list[dict], tolerance: float = 0.0030) -> dict | None:
        if len(pivots) < 3:
            return None

        recent_pivots = pivots[-10:]
        for i in range(len(recent_pivots) - 2):
            p1 = recent_pivots[i]      # H1
            p2 = recent_pivots[i+1]    # T1 (Neckline Trough)
            p3 = recent_pivots[i+2]    # H2

            if p1['type'] == 'HIGH' and p2['type'] == 'LOW' and p3['type'] == 'HIGH':
                h1_price = p1['price']
                neckline = p2['price']
                h2_price = p3['price']
                
                diff_ratio = abs(h1_price - h2_price) / h1_price
                if diff_ratio <= tolerance:
                    curr_price = df['Close'].iloc[-1]
                    if curr_price <= (neckline * 1.003):
                        pattern_height = max(h1_price, h2_price) - neckline
                        sl = max(h1_price, h2_price) + (pattern_height * 0.1)
                        if sl <= curr_price:
                            sl = curr_price + (0.0020 if curr_price > 10 else 0.20)
                        risk = sl - curr_price
                        tp = curr_price - (2.0 * risk)
                        
                        return {
                            "pattern": "M-Pattern (Double Top)",
                            "direction": "SELL",
                            "h1": (p1['idx'], p1['time'], p1['price']),
                            "neckline_pivot": (p2['idx'], p2['time'], p2['price']),
                            "h2": (p3['idx'], p3['time'], p3['price']),
                            "curr": (len(df) - 1, df.index[-1], curr_price),
                            "neckline_price": neckline,
                            "stop_loss": sl,
                            "take_profit": tp,
                            "height": pattern_height
                        }
        return None

    @staticmethod
    def detect_rsi_divergence(df: pd.DataFrame, pivots: list[dict]) -> dict:
        """Detects Bullish or Bearish RSI Divergence between price swing pivots and RSI values."""
        if 'RSI' not in df.columns or len(pivots) < 4:
            return {"bullish": False, "bearish": False}

        low_pivots = [p for p in pivots if p['type'] == 'LOW'][-2:]
        high_pivots = [p for p in pivots if p['type'] == 'HIGH'][-2:]

        bullish_div = False
        bearish_div = False

        if len(low_pivots) == 2:
            p1, p2 = low_pivots[0], low_pivots[1]
            rsi1 = df['RSI'].iloc[p1['idx']]
            rsi2 = df['RSI'].iloc[p2['idx']]
            if p2['price'] < p1['price'] and rsi2 > rsi1:
                bullish_div = True

        if len(high_pivots) == 2:
            p1, p2 = high_pivots[0], high_pivots[1]
            rsi1 = df['RSI'].iloc[p1['idx']]
            rsi2 = df['RSI'].iloc[p2['idx']]
            if p2['price'] > p1['price'] and rsi2 < rsi1:
                bearish_div = True

        return {"bullish": bullish_div, "bearish": bearish_div}

    @staticmethod
    def detect_support_resistance(df: pd.DataFrame, window: int = 5) -> dict:
        supports = []
        resistances = []
        
        for i in range(window, len(df) - window):
            low_window = df['Low'].iloc[i - window : i + window + 1]
            high_window = df['High'].iloc[i - window : i + window + 1]
            
            if df['Low'].iloc[i] == low_window.min():
                supports.append((df.index[i], df['Low'].iloc[i]))
            if df['High'].iloc[i] == high_window.max():
                resistances.append((df.index[i], df['High'].iloc[i]))
                
        return {"supports": supports[-3:], "resistances": resistances[-3:]}

    @staticmethod
    def detect_candlestick_patterns(df: pd.DataFrame) -> dict:
        if len(df) < 2:
            return {}

        curr = df.iloc[-1]
        prev = df.iloc[-2]

        curr_body = abs(curr['Close'] - curr['Open'])
        curr_range = curr['High'] - curr['Low']

        is_bullish_engulfing = (
            prev['Close'] < prev['Open'] and
            curr['Close'] > curr['Open'] and
            curr['Close'] >= prev['Open'] and
            curr['Open'] <= prev['Close']
        )

        is_bearish_engulfing = (
            prev['Close'] > prev['Open'] and
            curr['Close'] < curr['Open'] and
            curr['Close'] <= prev['Open'] and
            curr['Open'] >= prev['Close']
        )

        lower_wick = min(curr['Open'], curr['Close']) - curr['Low']
        upper_wick = curr['High'] - max(curr['Open'], curr['Close'])
        
        is_bullish_pinbar = (lower_wick >= 2 * curr_body) and (curr_range > 0)
        is_bearish_pinbar = (upper_wick >= 2 * curr_body) and (curr_range > 0)

        return {
            "bullish_engulfing": is_bullish_engulfing,
            "bearish_engulfing": is_bearish_engulfing,
            "bullish_pinbar": is_bullish_pinbar,
            "bearish_pinbar": is_bearish_pinbar
        }
