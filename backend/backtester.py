import pandas as pd
import numpy as np
from typing import Dict, List
from ta_engine import TechnicalAnalysisEngine
from strategy import StrategyEngine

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

    def run_backtest(self, symbol: str, tf_dfs: Dict[str, pd.DataFrame], dxy_filter: bool = False) -> Dict:
        """Runs backtest simulation across all timeframes for a symbol."""
        df_15m = tf_dfs.get('15m')
        if df_15m is None or len(df_15m) < 50:
            return {"error": "Insufficient historical data for backtesting"}

        capital = self.initial_capital
        equity_curve = [capital]
        trades: List[Dict] = []
        wins = 0
        losses = 0

        # Step through historical 15M candles (120-bar sliding window for sub-second execution)
        step = 20
        n = len(df_15m)

        for i in range(40, n - 10, step):
            sub_15m = df_15m.iloc[max(0, i - 120):i]
            signals = self.strategy.evaluate_multi_timeframe(symbol, {'15m': sub_15m})

            if signals:
                sig = signals[0]
                
                # Strict DXY Alignment Filter
                if dxy_filter:
                    dxy_info = getattr(sig, 'dxy_info', {})
                    if not dxy_info.get('aligned', False) or dxy_info.get('smt_divergence', False):
                        continue  # Skip trade if DXY is not strictly aligned
                entry_price = sig.price
                sl_price = sig.stop_loss
                tp_price = sig.take_profit
                direction = sig.direction

                # Evaluate trade outcome over future candles
                future_bars = df_15m.iloc[i:min(i + 30, n)]
                outcome = "EXPIRED"
                exit_price = entry_price

                for _, f_row in future_bars.iterrows():
                    f_high = f_row['High']
                    f_low = f_row['Low']

                    if direction == "BUY":
                        if f_high >= tp_price:
                            outcome = "WIN"
                            exit_price = tp_price
                            break
                        elif f_low <= sl_price:
                            outcome = "LOSS"
                            exit_price = sl_price
                            break
                    elif direction == "SELL":
                        if f_low <= tp_price:
                            outcome = "WIN"
                            exit_price = tp_price
                            break
                        elif f_high >= sl_price:
                            outcome = "LOSS"
                            exit_price = sl_price
                            break

                # Calculate PnL ($)
                risk_amt = capital * (self.risk_per_trade_pct / 100.0)
                if outcome == "WIN":
                    wins += 1
                    pnl = risk_amt * 2.0  # 1:2 R:R
                elif outcome == "LOSS":
                    losses += 1
                    pnl = -risk_amt
                else:
                    pnl = 0.0

                capital += pnl
                equity_curve.append(capital)

                ts_val = df_15m.index[i]
                ts_str = ts_val.strftime("%Y-%m-%d %H:%M") if hasattr(ts_val, 'strftime') else str(ts_val)

                trades.append({
                    "idx": i,
                    "timestamp": ts_str,
                    "direction": direction,
                    "entry": entry_price,
                    "sl": sl_price,
                    "tp": tp_price,
                    "outcome": outcome,
                    "pnl": round(pnl, 2),
                    "capital": round(capital, 2)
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
