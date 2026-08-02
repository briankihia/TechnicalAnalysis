import pandas as pd
import numpy as np
import warnings

warnings.filterwarnings('ignore')
pd.options.mode.chained_assignment = None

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
        """Detects Regular and Hidden RSI Divergence across price swing pivots and RSI values."""
        if 'RSI' not in df.columns or len(pivots) < 4:
            return {"bullish": False, "bearish": False}

        low_pivots = [p for p in pivots if p['type'] == 'LOW'][-4:]
        high_pivots = [p for p in pivots if p['type'] == 'HIGH'][-4:]

        bullish_div = False
        bearish_div = False

        # Evaluate Low Pivots for Bullish Divergence (Regular & Hidden)
        if len(low_pivots) >= 2:
            for i in range(len(low_pivots) - 1):
                p1, p2 = low_pivots[i], low_pivots[-1]
                rsi1 = df['RSI'].iloc[p1['idx']]
                rsi2 = df['RSI'].iloc[p2['idx']]
                if not pd.isna(rsi1) and not pd.isna(rsi2):
                    # Regular Bullish Div: Lower Low in Price, Higher Low in RSI
                    if p2['price'] < p1['price'] and rsi2 > rsi1:
                        bullish_div = True
                        break
                    # Hidden Bullish Div: Higher Low in Price, Lower Low in RSI
                    elif p2['price'] > p1['price'] and rsi2 < rsi1:
                        bullish_div = True
                        break

        # Evaluate High Pivots for Bearish Divergence (Regular & Hidden)
        if len(high_pivots) >= 2:
            for i in range(len(high_pivots) - 1):
                p1, p2 = high_pivots[i], high_pivots[-1]
                rsi1 = df['RSI'].iloc[p1['idx']]
                rsi2 = df['RSI'].iloc[p2['idx']]
                if not pd.isna(rsi1) and not pd.isna(rsi2):
                    # Regular Bearish Div: Higher High in Price, Lower High in RSI
                    if p2['price'] > p1['price'] and rsi2 < rsi1:
                        bearish_div = True
                        break
                    # Hidden Bearish Div: Lower High in Price, Higher High in RSI
                    elif p2['price'] < p1['price'] and rsi2 > rsi1:
                        bearish_div = True
                        break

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

    # =========================================================================
    # SMART MONEY CONCEPTS (SMC) ENGINE
    # =========================================================================

    @staticmethod
    def detect_fair_value_gaps(df: pd.DataFrame, min_gap_pct: float = 0.0005) -> list[dict]:
        """
        Detects Bullish and Bearish Fair Value Gaps (FVGs / Imbalances) across candles.
        A Bullish FVG occurs when Candle(i)'s Low > Candle(i-2)'s High.
        A Bearish FVG occurs when Candle(i)'s High < Candle(i-2)'s Low.
        """
        fvgs = []
        n = len(df)
        if n < 3:
            return fvgs

        for i in range(2, n):
            c1_high = df['High'].iloc[i - 2]
            c1_low = df['Low'].iloc[i - 2]
            c3_high = df['High'].iloc[i]
            c3_low = df['Low'].iloc[i]
            curr_close = df['Close'].iloc[-1]

            # Bullish FVG
            if c3_low > c1_high:
                gap_size = c3_low - c1_high
                gap_pct = gap_size / c1_high
                if gap_pct >= min_gap_pct:
                    # Check mitigation: did any candle after i dip into the gap?
                    mitigated = False
                    if i < n - 1:
                        subsequent_lows = df['Low'].iloc[i + 1:]
                        if (subsequent_lows <= c1_high).any():
                            mitigated = True

                    fvgs.append({
                        "type": "BULLISH_FVG",
                        "idx": i - 1,  # Impulsive middle candle
                        "time": df.index[i - 1],
                        "bottom": c1_high,
                        "top": c3_low,
                        "size": gap_size,
                        "mitigated": mitigated,
                        "active": not mitigated and curr_close >= (c1_high * 0.998)
                    })

            # Bearish FVG
            elif c3_high < c1_low:
                gap_size = c1_low - c3_high
                gap_pct = gap_size / c1_low
                if gap_pct >= min_gap_pct:
                    mitigated = False
                    if i < n - 1:
                        subsequent_highs = df['High'].iloc[i + 1:]
                        if (subsequent_highs >= c1_low).any():
                            mitigated = True

                    fvgs.append({
                        "type": "BEARISH_FVG",
                        "idx": i - 1,
                        "time": df.index[i - 1],
                        "bottom": c3_high,
                        "top": c1_low,
                        "size": gap_size,
                        "mitigated": mitigated,
                        "active": not mitigated and curr_close <= (c1_low * 1.002)
                    })

        return fvgs

    @staticmethod
    def detect_order_blocks(df: pd.DataFrame, pivots: list[dict] = None) -> list[dict]:
        """
        Detects Bullish and Bearish Order Blocks (OB).
        Bullish OB: The last bearish candle before a strong upward expansion that breaks structure.
        Bearish OB: The last bullish candle before a strong downward expansion that breaks structure.
        """
        obs = []
        n = len(df)
        if n < 5:
            return obs

        avg_body = abs(df['Close'] - df['Open']).mean()

        for i in range(2, n - 2):
            open_price = df['Open'].iloc[i]
            close_price = df['Close'].iloc[i]
            high_price = df['High'].iloc[i]
            low_price = df['Low'].iloc[i]
            curr_close = df['Close'].iloc[-1]

            # Next 2 candles momentum check
            next_close_diff = df['Close'].iloc[i + 2] - close_price

            # Bullish Order Block (Red candle before strong green push)
            if close_price < open_price and next_close_diff > (1.8 * avg_body):
                # Check if unmitigated
                subsequent_lows = df['Low'].iloc[i + 1:]
                mitigated = (subsequent_lows < low_price).any()

                obs.append({
                    "type": "BULLISH_OB",
                    "idx": i,
                    "time": df.index[i],
                    "top": max(open_price, close_price),
                    "bottom": low_price,
                    "mitigated": mitigated,
                    "active": not mitigated and curr_close >= (low_price * 0.995)
                })

            # Bearish Order Block (Green candle before strong red drop)
            elif close_price > open_price and next_close_diff < (-1.8 * avg_body):
                subsequent_highs = df['High'].iloc[i + 1:]
                mitigated = (subsequent_highs > high_price).any()

                obs.append({
                    "type": "BEARISH_OB",
                    "idx": i,
                    "time": df.index[i],
                    "top": high_price,
                    "bottom": min(open_price, close_price),
                    "mitigated": mitigated,
                    "active": not mitigated and curr_close <= (high_price * 1.005)
                })

        return obs

    @staticmethod
    def detect_bos_choch(df: pd.DataFrame, pivots: list[dict]) -> dict:
        """
        Identifies Break of Structure (BOS) and Change of Character (CHoCH) events.
        """
        bos_events = []
        choch_events = []

        if len(pivots) < 4:
            return {"bos": bos_events, "choch": choch_events, "last_event": None}

        high_pivots = [p for p in pivots if p['type'] == 'HIGH']
        low_pivots = [p for p in pivots if p['type'] == 'LOW']

        last_close = df['Close'].iloc[-1]

        # Evaluate last high and low pivots
        if high_pivots:
            last_high_p = high_pivots[-1]
            prev_high_p = high_pivots[-2] if len(high_pivots) > 1 else None

            # Bullish BOS: Price broke above previous swing high in uptrend
            if last_close > last_high_p['price']:
                bos_events.append({
                    "type": "BULLISH_BOS",
                    "price": last_high_p['price'],
                    "pivot_idx": last_high_p['idx'],
                    "desc": f"Broke structure high at {last_high_p['price']:.5f}"
                })

        if low_pivots:
            last_low_p = low_pivots[-1]
            prev_low_p = low_pivots[-2] if len(low_pivots) > 1 else None

            # Bearish BOS: Price broke below previous swing low in downtrend
            if last_close < last_low_p['price']:
                bos_events.append({
                    "type": "BEARISH_BOS",
                    "price": last_low_p['price'],
                    "pivot_idx": last_low_p['idx'],
                    "desc": f"Broke structure low at {last_low_p['price']:.5f}"
                })

        # CHoCH (Change of Character): Trend Reversal Signals
        if len(high_pivots) >= 2 and len(low_pivots) >= 2:
            # Bullish CHoCH: Higher High after Lower Low sequence
            if high_pivots[-1]['price'] > high_pivots[-2]['price'] and low_pivots[-2]['price'] < (high_pivots[-2]['price'] * 0.99):
                choch_events.append({
                    "type": "BULLISH_CHOCH",
                    "price": high_pivots[-1]['price'],
                    "desc": "Bullish Change of Character (Structure Reversal)"
                })
            # Bearish CHoCH: Lower Low after Higher High sequence
            if low_pivots[-1]['price'] < low_pivots[-2]['price'] and high_pivots[-2]['price'] > (low_pivots[-2]['price'] * 1.01):
                choch_events.append({
                    "type": "BEARISH_CHOCH",
                    "price": low_pivots[-1]['price'],
                    "desc": "Bearish Change of Character (Structure Reversal)"
                })

        last_evt = None
        if choch_events:
            last_evt = choch_events[-1]
        elif bos_events:
            last_evt = bos_events[-1]

        return {
            "bos": bos_events,
            "choch": choch_events,
            "last_event": last_evt
        }

    @staticmethod
    def detect_liquidity_sweeps(df: pd.DataFrame, pivots: list[dict]) -> dict:
        """
        Detects Buy-Side Liquidity (BSL) and Sell-Side Liquidity (SSL) sweeps.
        A sweep occurs when a wick breaks past a major swing pivot but the candle closes inside.
        """
        sweeps = []
        if len(df) < 5 or not pivots:
            return {"sweeps": sweeps, "recent_sweep": None}

        high_pivots = [p for p in pivots if p['type'] == 'HIGH']
        low_pivots = [p for p in pivots if p['type'] == 'LOW']

        recent_bars = df.iloc[-10:]
        for idx_val, row in recent_bars.iterrows():
            bar_idx = df.index.get_loc(idx_val)

            # BSL Sweep (Wick above High Pivot, Close below)
            for hp in high_pivots:
                if bar_idx > hp['idx'] and row['High'] > hp['price'] and row['Close'] < hp['price']:
                    sweeps.append({
                        "type": "BUY_SIDE_LIQUIDITY_SWEEP",
                        "time": idx_val,
                        "level": hp['price'],
                        "wick_high": row['High'],
                        "desc": f"Buy-Side Liquidity Swept at {hp['price']:.5f}"
                    })

            # SSL Sweep (Wick below Low Pivot, Close above)
            for lp in low_pivots:
                if bar_idx > lp['idx'] and row['Low'] < lp['price'] and row['Close'] > lp['price']:
                    sweeps.append({
                        "type": "SELL_SIDE_LIQUIDITY_SWEEP",
                        "time": idx_val,
                        "level": lp['price'],
                        "wick_low": row['Low'],
                        "desc": f"Sell-Side Liquidity Swept at {lp['price']:.5f}"
                    })

        return {
            "sweeps": sweeps,
            "recent_sweep": sweeps[-1] if sweeps else None
        }

    @staticmethod
    def calculate_premium_discount(df: pd.DataFrame, pivots: list[dict] = None) -> dict:
        """
        Calculates Premium, Discount, and Equilibrium levels based on recent market swing range.
        """
        if len(df) < 20:
            return {"zone": "NEUTRAL", "equilibrium": 0, "range_high": 0, "range_low": 0}

        recent_df = df.iloc[-60:]
        range_high = float(recent_df['High'].max())
        range_low = float(recent_df['Low'].min())
        equilibrium = (range_high + range_low) / 2.0
        curr_price = float(df['Close'].iloc[-1])

        range_span = range_high - range_low
        if range_span <= 0:
            return {"zone": "NEUTRAL", "equilibrium": equilibrium, "range_high": range_high, "range_low": range_low}

        price_percentile = (curr_price - range_low) / range_span

        if price_percentile < 0.45:
            zone = "DISCOUNT"
        elif price_percentile > 0.55:
            zone = "PREMIUM"
        else:
            zone = "EQUILIBRIUM"

        return {
            "zone": zone,
            "equilibrium": equilibrium,
            "range_high": range_high,
            "range_low": range_low,
            "percentile": round(price_percentile * 100, 1)
        }

    @classmethod
    def analyze_smc(cls, df: pd.DataFrame, pivots: list[dict] = None) -> dict:
        """
        Executes complete Smart Money Concepts (SMC) analysis suite for a given timeframe dataframe.
        """
        if pivots is None:
            pivots = cls.detect_pivots(df, window=3)

        fvgs = cls.detect_fair_value_gaps(df)
        active_fvgs = [f for f in fvgs if f['active']]

        obs = cls.detect_order_blocks(df, pivots)
        active_obs = [o for o in obs if o['active']]

        structure = cls.detect_bos_choch(df, pivots)
        liquidity = cls.detect_liquidity_sweeps(df, pivots)
        pools = cls.detect_liquidity_pools(df, pivots)
        prem_disc = cls.calculate_premium_discount(df, pivots)

        recent_swp = liquidity.get('recent_sweep')
        has_ssl_sweep = bool(recent_swp and recent_swp.get('type') == 'SELL_SIDE_LIQUIDITY_SWEEP')
        has_bsl_sweep = bool(recent_swp and recent_swp.get('type') == 'BUY_SIDE_LIQUIDITY_SWEEP')

        return {
            "active_fvgs": active_fvgs,
            "active_obs": active_obs,
            "structure": structure,
            "liquidity": liquidity,
            "pools": pools,
            "premium_discount": prem_disc,
            "summary": {
                "has_bullish_ob": any(o['type'] == 'BULLISH_OB' for o in active_obs),
                "has_bearish_ob": any(o['type'] == 'BEARISH_OB' for o in active_obs),
                "has_bullish_fvg": any(f['type'] == 'BULLISH_FVG' for f in active_fvgs),
                "has_bearish_fvg": any(f['type'] == 'BEARISH_FVG' for f in active_fvgs),
                "has_ssl_sweep": has_ssl_sweep,
                "has_bsl_sweep": has_bsl_sweep,
                "zone": prem_disc.get('zone', 'NEUTRAL'),
                "last_structure_event": structure.get('last_event', {}).get('type') if structure.get('last_event') else None
            }
        }

    @staticmethod
    def detect_liquidity_pools(df: pd.DataFrame, pivots: list[dict]) -> dict:
        """
        Identifies Buy-Side Liquidity (BSL) and Sell-Side Liquidity (SSL) pools.
        BSL: Equal Highs (EQH), Swing Highs, Session Highs.
        SSL: Equal Lows (EQL), Swing Lows, Session Lows.
        """
        bsl_pools = []
        ssl_pools = []

        if len(df) < 10 or not pivots:
            return {"bsl": bsl_pools, "ssl": ssl_pools, "eqh": [], "eql": []}

        high_pivs = [p for p in pivots if p['type'] == 'HIGH']
        low_pivs = [p for p in pivots if p['type'] == 'LOW']

        curr_price = float(df['Close'].iloc[-1])
        pip_unit = 0.01 if curr_price > 50 else 0.0001

        # Detect Equal Highs (EQH) -> Buy-Side Liquidity (BSL)
        eqh_clusters = []
        for i in range(len(high_pivs)):
            for j in range(i + 1, len(high_pivs)):
                p1 = high_pivs[i]['price']
                p2 = high_pivs[j]['price']
                diff = abs(p1 - p2)
                if diff <= (5.0 * pip_unit):
                    eqh_level = max(p1, p2)
                    eqh_clusters.append({
                        "type": "EQH",
                        "price": eqh_level,
                        "pivots": [high_pivs[i], high_pivs[j]],
                        "desc": f"Equal Highs (BSL Pool) at {eqh_level:.5f}"
                    })

        # Detect Equal Lows (EQL) -> Sell-Side Liquidity (SSL)
        eql_clusters = []
        for i in range(len(low_pivs)):
            for j in range(i + 1, len(low_pivs)):
                p1 = low_pivs[i]['price']
                p2 = low_pivs[j]['price']
                diff = abs(p1 - p2)
                if diff <= (5.0 * pip_unit):
                    eql_level = min(p1, p2)
                    eql_clusters.append({
                        "type": "EQL",
                        "price": eql_level,
                        "pivots": [low_pivs[i], low_pivs[j]],
                        "desc": f"Equal Lows (SSL Pool) at {eql_level:.5f}"
                    })

        # BSL: High Pivots & Equal Highs above current price
        for hp in high_pivs[-3:]:
            if hp['price'] > curr_price:
                bsl_pools.append({
                    "type": "SWING_HIGH_BSL",
                    "price": hp['price'],
                    "desc": f"Buy-Side Liquidity at {hp['price']:.5f}"
                })
        for eqh in eqh_clusters:
            if eqh['price'] > curr_price:
                bsl_pools.append({
                    "type": "EQH_BSL",
                    "price": eqh['price'],
                    "desc": eqh['desc']
                })

        # SSL: Low Pivots & Equal Lows below current price
        for lp in low_pivs[-3:]:
            if lp['price'] < curr_price:
                ssl_pools.append({
                    "type": "SWING_LOW_SSL",
                    "price": lp['price'],
                    "desc": f"Sell-Side Liquidity at {lp['price']:.5f}"
                })
        for eql in eql_clusters:
            if eql['price'] < curr_price:
                ssl_pools.append({
                    "type": "EQL_SSL",
                    "price": eql['price'],
                    "desc": eql['desc']
                })

        return {
            "bsl": bsl_pools,
            "ssl": ssl_pools,
            "eqh": eqh_clusters,
            "eql": eql_clusters,
            "has_bsl_above": len(bsl_pools) > 0,
            "has_ssl_below": len(ssl_pools) > 0
        }

