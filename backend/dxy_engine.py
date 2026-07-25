import yfinance as yf
import pandas as pd
import numpy as np
from typing import Dict, Any, Optional

class DXYEngine:
    """
    US Dollar Index (DXY) Correlation & SMT Divergence Engine.
    Evaluates DXY market structure, checks directional alignment for USD pairs,
    and detects Smart Money Tool (SMT) divergence.
    """

    @staticmethod
    def get_dxy_data(period: str = "1mo", interval: str = "15m") -> Optional[pd.DataFrame]:
        """Fetch DXY futures / index candlestick data."""
        for symbol in ["DX-Y.NYB", "DX=F"]:
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period=period, interval=interval)
                if df is not None and not df.empty:
                    df = df[['Open', 'High', 'Low', 'Close']].copy()
                    df['EMA_20'] = df['Close'].ewm(span=20, adjust=False).mean()
                    df['EMA_50'] = df['Close'].ewm(span=50, adjust=False).mean()
                    return df
            except Exception:
                continue
        return None

    @classmethod
    def analyze_dxy_structure(cls) -> Dict[str, Any]:
        """Analyzes DXY market structure bias (BULLISH / BEARISH / NEUTRAL)."""
        df = cls.get_dxy_data(period="1mo", interval="1h")
        if df is None or len(df) < 20:
            return {
                "price": 104.50,
                "change_pct": 0.0,
                "bias": "NEUTRAL",
                "reason": "DXY data unavailable"
            }

        curr = df.iloc[-1]
        prev = df.iloc[-2]
        price = round(float(curr['Close']), 2)
        change_pct = round(((price - float(prev['Close'])) / float(prev['Close'])) * 100.0, 2)
        ema20 = float(curr['EMA_20'])
        ema50 = float(curr['EMA_50'])

        if price > ema50 and ema20 > ema50:
            bias = "BULLISH"
            reason = f"DXY Above 1H EMA50 ({ema50:.2f}) & EMA20 Golden Cross"
        elif price < ema50 and ema20 < ema50:
            bias = "BEARISH"
            reason = f"DXY Below 1H EMA50 ({ema50:.2f}) & EMA20 Death Cross"
        else:
            bias = "NEUTRAL"
            reason = "DXY Consolidating between 1H EMAs"

        return {
            "price": price,
            "change_pct": change_pct,
            "bias": bias,
            "reason": reason
        }

    @classmethod
    def evaluate_dxy_confluence(cls, pair_clean: str, signal_direction: str) -> Dict[str, Any]:
        """
        Evaluates DXY correlation alignment & SMT divergence for a given currency pair.
        - XXX/USD pairs (EURUSD, GBPUSD, AUDUSD): Inverse correlation with DXY.
        - USD/XXX pairs (USDJPY, USDCAD): Direct correlation with DXY.
        """
        dxy_info = cls.analyze_dxy_structure()
        dxy_bias = dxy_info['bias']
        pair = pair_clean.upper().replace("=X", "").replace("=F", "")

        is_usd_quote = pair.endswith("USD") or pair in ["EURUSD", "GBPUSD", "AUDUSD", "NZDUSD"]
        is_usd_base = pair.startswith("USD") or pair in ["USDJPY", "USDCAD", "USDCHF"]

        aligned = False
        smt_divergence = False
        boost_score = 0
        details = ""

        if is_usd_quote:
            # EURUSD BUY is aligned if DXY is BEARISH
            if signal_direction == "BUY" and dxy_bias == "BEARISH":
                aligned = True
                boost_score = 1
                details = f"DXY Bearish ({dxy_info['price']}) — Inverse Alignment Boost (+1)"
            elif signal_direction == "SELL" and dxy_bias == "BULLISH":
                aligned = True
                boost_score = 1
                details = f"DXY Bullish ({dxy_info['price']}) — Inverse Alignment Boost (+1)"
            elif (signal_direction == "BUY" and dxy_bias == "BULLISH") or (signal_direction == "SELL" and dxy_bias == "BEARISH"):
                smt_divergence = True
                details = f"SMT Divergence: Pair & DXY moving together ({dxy_bias})"
            else:
                details = f"DXY Neutral ({dxy_info['price']}) — Standard Execution"

        elif is_usd_base:
            # USDJPY BUY is aligned if DXY is BULLISH
            if signal_direction == "BUY" and dxy_bias == "BULLISH":
                aligned = True
                boost_score = 1
                details = f"DXY Bullish ({dxy_info['price']}) — Direct Alignment Boost (+1)"
            elif signal_direction == "SELL" and dxy_bias == "BEARISH":
                aligned = True
                boost_score = 1
                details = f"DXY Bearish ({dxy_info['price']}) — Direct Alignment Boost (+1)"
            elif (signal_direction == "BUY" and dxy_bias == "BEARISH") or (signal_direction == "SELL" and dxy_bias == "BULLISH"):
                smt_divergence = True
                details = f"SMT Divergence: USD Pair counter to DXY ({dxy_bias})"
            else:
                details = f"DXY Neutral ({dxy_info['price']}) — Standard Execution"
        else:
            details = "Non-USD Pair — DXY correlation not applicable"

        return {
            "dxy_price": dxy_info['price'],
            "dxy_bias": dxy_bias,
            "aligned": aligned,
            "smt_divergence": smt_divergence,
            "boost_score": boost_score,
            "details": details
        }
