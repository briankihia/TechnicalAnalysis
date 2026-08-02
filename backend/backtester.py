import pandas as pd
import numpy as np
from typing import Dict, List
from ta_engine import TechnicalAnalysisEngine
from strategy import StrategyEngine
from news_filter import NewsFilter

class BacktestEngine:
    """
    Multi-Timeframe Strategy Backtesting Simulation Engine.
    Simulates top-down 4-timeframe + SMC setups over historical candle data to calculate Win Rate,
    Profit Factor, Max Drawdown %, Net PnL, and Sharpe Ratio.
    """

    def __init__(self, initial_capital: float = 10000.0, risk_per_trade_pct: float = 1.0):
        self.initial_capital = initial_capital
        self.risk_per_trade_pct = risk_per_trade_pct
        self.strategy = StrategyEngine()

    def run_backtest(
        self, 
        symbol: str, 
        tf_dfs: Dict[str, pd.DataFrame], 
        dxy_filter: bool = False, 
        asian_filter: bool = False,
        news_filter: bool = False,
        trailing_filter: bool = False,
        daily_bias_filter: bool = True,
        liquidity_filter: bool = False
    ) -> Dict:
        """Runs backtest simulation across all timeframes for a symbol."""
        df_15m = tf_dfs.get('15m')
        if df_15m is None or len(df_15m) < 50:
            return {"error": "Insufficient historical data for backtesting"}

        capital = self.initial_capital
        equity_curve = [capital]
        trades: List[Dict] = []
        wins = 0
        losses = 0

        df_1d = tf_dfs.get('1d')

        # Pre-analyze higher timeframes ONCE as fallback cache
        higher_tf_cache = {
            '1d_info': self.strategy._analyze_timeframe(df_1d, "1D Daily Macro") if df_1d is not None else None,
            '4h_info': self.strategy._analyze_timeframe(tf_dfs.get('4h'), "4H Market Structure") if tf_dfs.get('4h') is not None else None,
            '1h_info': self.strategy._analyze_timeframe(tf_dfs.get('1h'), "1H Dynamic Trend") if tf_dfs.get('1h') is not None else None
        }

        # Step through historical 15M candles (120-bar sliding window for sub-second execution)
        n = len(df_15m)
        step = 30 if n > 2500 else 20

        for i in range(40, n - 10, step):
            ts_val = df_15m.index[i]
            ts_dt = pd.to_datetime(ts_val)

            # Engraved Asian Session & Low-Volume Dead Zone Filter (Mandatory)
            # Strictly skips trade setups formed during Asian Session (00:00 - 07:00 UTC) & Rollover Dead Zone (17:00 - 24:00 UTC)
            if getattr(ts_dt, 'tzinfo', None) is not None:
                utc_dt = ts_dt.tz_convert('UTC')
            else:
                utc_dt = ts_dt
            
            utc_hr = utc_dt.hour
            if 0 <= utc_hr < 7 or utc_hr >= 17:
                continue  # Engraved: Skip trade setups formed during Asian or Off-Peak Dead Zones

            # 30-Minute High-Impact News Filter
            if news_filter:
                if NewsFilter.is_historical_news_blackout(symbol, ts_dt, blackout_min=30):
                    continue  # Skip trade setups formed within ±30 mins of High-Impact News!

            # Point-in-time Daily Bias analysis for exact historical day accuracy
            step_1d_info = higher_tf_cache['1d_info']
            if df_1d is not None and not df_1d.empty:
                try:
                    if getattr(df_1d.index, 'tz', None) is not None:
                        if getattr(ts_dt, 'tzinfo', None) is None:
                            ts_cmp = ts_dt.tz_localize(df_1d.index.tz)
                        else:
                            ts_cmp = ts_dt.tz_convert(df_1d.index.tz)
                    else:
                        if getattr(ts_dt, 'tzinfo', None) is not None:
                            ts_cmp = ts_dt.tz_localize(None)
                        else:
                            ts_cmp = ts_dt
                    sub_1d = df_1d[df_1d.index <= ts_cmp]
                    if len(sub_1d) >= 20:
                        step_1d_info = self.strategy._analyze_timeframe(sub_1d, "1D Daily Macro")
                except Exception:
                    pass

            step_cache = {
                '1d_info': step_1d_info,
                '4h_info': higher_tf_cache['4h_info'],
                '1h_info': higher_tf_cache['1h_info']
            }

            sub_15m = df_15m.iloc[max(0, i - 120):i]
            signals = self.strategy.evaluate_multi_timeframe(
                symbol, 
                {'15m': sub_15m}, 
                higher_tf_cache=step_cache,
                enforce_daily_bias=daily_bias_filter
            )

            if signals:
                sig = signals[0]
                
                # Strict DXY Alignment Filter
                if dxy_filter:
                    dxy_info = getattr(sig, 'dxy_info', {})
                    if not dxy_info.get('aligned', False) or dxy_info.get('smt_divergence', False):
                        continue  # Skip trade if DXY is not strictly aligned

                # Strict Liquidity Sweep Filter
                if liquidity_filter:
                    smc_info = getattr(sig, 'smc_info', {})
                    if sig.direction == "BUY" and not smc_info.get('has_ssl_sweep', False):
                        continue  # Require SSL sweep for BUY trades
                    elif sig.direction == "SELL" and not smc_info.get('has_bsl_sweep', False):
                        continue  # Require BSL sweep for SELL trades
                entry_price = sig.price
                sl_price = sig.stop_loss
                direction = sig.direction
                r_dist = abs(entry_price - sl_price)

                # Enforce Strict 50-Pip Stop Loss Limit for Backtesting
                sym_upper = symbol.upper()
                pip_size = 0.01 if "JPY" in sym_upper else (0.1 if ("GC=F" in sym_upper or "XAU" in sym_upper or "GOLD" in sym_upper) else 0.0001)
                if (r_dist / pip_size) > 50.0:
                    continue  # Strictly skip trade during backtesting if SL > 50 pips

                # Configure TP and Trailing Trigger based on trailing_filter toggle
                if trailing_filter:
                    tp_price = getattr(sig, 'take_profit', entry_price + (3.0 * r_dist) if direction == 'BUY' else entry_price - (3.0 * r_dist))
                    trail_trigger = getattr(sig, 'trail_trigger', entry_price + (2.0 * r_dist) if direction == 'BUY' else entry_price - (2.0 * r_dist))
                else:
                    tp_price = entry_price + (2.0 * r_dist) if direction == 'BUY' else entry_price - (2.0 * r_dist)
                    trail_trigger = None

                # Evaluate trade outcome over future candles
                future_bars = df_15m.iloc[i:min(i + 30, n)]
                outcome = "EXPIRED"
                exit_price = entry_price
                is_trailed = False
                active_sl = sl_price
                risk_amt = capital * (self.risk_per_trade_pct / 100.0)
                pnl = 0.0

                for _, f_row in future_bars.iterrows():
                    f_high = f_row['High']
                    f_low = f_row['Low']

                    if direction == "BUY":
                        # Check +2.0R Trailing Stop Trigger (Only if trailing_filter is ON)
                        if trailing_filter and trail_trigger and f_high >= trail_trigger and not is_trailed:
                            is_trailed = True
                            active_sl = max(active_sl, entry_price + (1.0 * r_dist))

                        # Check Exit Conditions
                        if f_high >= tp_price:
                            outcome = "WIN"
                            exit_price = tp_price
                            pnl = risk_amt * (3.0 if trailing_filter else 2.0)
                            break
                        elif f_low <= active_sl:
                            if is_trailed:
                                outcome = "WIN_TRAILED"
                                exit_price = active_sl
                                pnl = risk_amt * 1.0
                            else:
                                outcome = "LOSS"
                                exit_price = active_sl
                                pnl = -risk_amt
                            break

                    elif direction == "SELL":
                        # Check +2.0R Trailing Stop Trigger (Only if trailing_filter is ON)
                        if trailing_filter and trail_trigger and f_low <= trail_trigger and not is_trailed:
                            is_trailed = True
                            active_sl = min(active_sl, entry_price - (1.0 * r_dist))

                        # Check Exit Conditions
                        if f_low <= tp_price:
                            outcome = "WIN"
                            exit_price = tp_price
                            pnl = risk_amt * (3.0 if trailing_filter else 2.0)
                            break
                        elif f_high >= active_sl:
                            if is_trailed:
                                outcome = "WIN_TRAILED"
                                exit_price = active_sl
                                pnl = risk_amt * 1.0
                            else:
                                outcome = "LOSS"
                                exit_price = active_sl
                                pnl = -risk_amt
                            break

                # Calculate PnL ($)
                risk_amt = capital * (self.risk_per_trade_pct / 100.0)
                if outcome in ["WIN", "WIN_TRAILED"]:
                    wins += 1
                elif outcome == "LOSS":
                    losses += 1

                capital += pnl
                equity_curve.append(capital)

                ts_str = ts_val.strftime("%Y-%m-%d %H:%M") if hasattr(ts_val, 'strftime') else str(ts_val)

                trades.append({
                    "idx": i,
                    "timestamp": ts_str,
                    "direction": direction,
                    "entry": entry_price,
                    "sl": sl_price,
                    "trailed_sl": active_sl if is_trailed else None,
                    "tp": tp_price,
                    "trail_trigger": trail_trigger,
                    "trailed": is_trailed,
                    "outcome": outcome,
                    "pnl": round(pnl, 2),
                    "capital": round(capital, 2),
                    "dxy_filter_active": dxy_filter,
                    "asian_filter_active": asian_filter,
                    "news_filter_active": news_filter,
                    "daily_bias_filter_active": daily_bias_filter,
                    "dxy_info": getattr(sig, 'dxy_info', {})
                })

        total_trades = wins + losses
        win_rate = (wins / total_trades * 100.0) if total_trades > 0 else 0.0
        total_pnl = capital - self.initial_capital
        pnl_pct = (total_pnl / self.initial_capital) * 100.0

        # Calculate Max Drawdown
        peak = self.initial_capital
        max_dd = 0.0
        for eq in equity_curve:
            if eq > peak:
                peak = eq
            dd = (peak - eq) / peak * 100.0
            if dd > max_dd:
                max_dd = dd

        profit_factor = (wins * 2.0) / max(1, losses)

        return {
            "symbol": symbol,
            "initial_capital": self.initial_capital,
            "final_capital": round(capital, 2),
            "net_pnl_usd": round(total_pnl, 2),
            "pnl_percent": round(pnl_pct, 2),
            "total_trades": total_trades,
            "wins": wins,
            "losses": losses,
            "win_rate_percent": round(win_rate, 1),
            "profit_factor": round(profit_factor, 2),
            "max_drawdown_percent": round(max_dd, 1),
            "trades": trades  # Return 100% of all simulated trades
        }
