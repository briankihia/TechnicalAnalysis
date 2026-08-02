import os
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend for server generation
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
import pandas as pd
import numpy as np
from typing import Dict, Optional
from ta_engine import TechnicalAnalysisEngine

class ChartPlotter:
    """Renders highly specific, annotated candlestick diagrams showing the exact reasons for a trade across 4 timeframes."""

    @staticmethod
    def _draw_candlesticks_on_ax(
        ax, 
        plot_df: pd.DataFrame, 
        symbol: str, 
        tf_key: str, 
        signal=None, 
        pattern_info: dict = None,
        reason_text: str = ""
    ):
        """Helper to draw candlesticks, EMAs, structural pivots, and specific technical reason annotations."""
        ax.set_facecolor('#131722')
        x_indices = np.arange(len(plot_df))
        clean_symbol = symbol.replace("=X", "").replace("=F", "")

        prices_up = plot_df[plot_df['Close'] >= plot_df['Open']]
        prices_down = plot_df[plot_df['Close'] < plot_df['Open']]

        idx_up = x_indices[plot_df['Close'] >= plot_df['Open']]
        idx_down = x_indices[plot_df['Close'] < plot_df['Open']]

        # Wicks & Bodies
        ax.vlines(x_indices, plot_df['Low'], plot_df['High'], color='#787b86', linewidth=1)
        ax.vlines(idx_up, prices_up['Open'], prices_up['Close'], color='#26a69a', linewidth=4 if tf_key=='15m' else 3)
        ax.vlines(idx_down, prices_down['Open'], prices_down['Close'], color='#ef5350', linewidth=4 if tf_key=='15m' else 3)

        # Plot EMAs if present
        if 'EMA_20' in plot_df.columns:
            ax.plot(x_indices, plot_df['EMA_20'], color='#2962ff', label='20 EMA', linewidth=1.2)
        if 'EMA_50' in plot_df.columns:
            ax.plot(x_indices, plot_df['EMA_50'], color='#ff6d00', label='50 EMA', linewidth=1.2)
        if 'EMA_200' in plot_df.columns:
            ax.plot(x_indices, plot_df['EMA_200'], color='#e91e63', label='200 EMA', linewidth=1.2)

        # -------------------------------------------------------------
        # SMART MONEY CONCEPTS (SMC) OVERLAYS (OB, FVG, BOS/CHoCH, EQ)
        # -------------------------------------------------------------
        try:
            pivots = TechnicalAnalysisEngine.detect_pivots(plot_df, window=3)
            smc = TechnicalAnalysisEngine.analyze_smc(plot_df, pivots)

            # 1. Plot Order Blocks (OB)
            active_obs = smc.get('active_obs', [])
            for ob in active_obs[-2:]:  # Recent 2 active OBs
                color = '#00e676' if ob['type'] == 'BULLISH_OB' else '#ff1744'
                label_txt = 'Bullish OB' if ob['type'] == 'BULLISH_OB' else 'Bearish OB'
                ax.axhspan(ob['bottom'], ob['top'], color=color, alpha=0.22, label=label_txt)

            # 2. Plot Fair Value Gaps (FVG)
            active_fvgs = smc.get('active_fvgs', [])
            for fvg in active_fvgs[-2:]:
                color = '#00bcd4' if fvg['type'] == 'BULLISH_FVG' else '#ffb300'
                label_txt = 'Bullish FVG' if fvg['type'] == 'BULLISH_FVG' else 'Bearish FVG'
                ax.axhspan(fvg['bottom'], fvg['top'], color=color, alpha=0.18, linestyle=':', label=label_txt)

            # 3. Plot Structure (BOS / CHoCH)
            struct = smc.get('structure', {})
            last_evt = struct.get('last_event')
            if last_evt:
                line_color = '#ab47bc' if 'CHOCH' in last_evt.get('type', '') else '#26c6da'
                ax.axhline(y=last_evt['price'], color=line_color, linestyle='--', linewidth=1.2, label=f"SMC: {last_evt['type']}")

            # 4. Plot Premium / Discount Equilibrium
            prem_disc = smc.get('premium_discount', {})
            eq = prem_disc.get('equilibrium')
            if eq and eq > 0:
                ax.axhline(y=eq, color='#ffd54f', linestyle='-.', linewidth=0.9, alpha=0.6, label=f"50% Eq ({prem_disc.get('zone', '')})")

            # 5. Plot Liquidity Pools (BSL / SSL)
            pools = smc.get('pools', {})
            bsl_list = pools.get('bsl', [])
            ssl_list = pools.get('ssl', [])
            for bsl in bsl_list[:2]:
                ax.axhline(y=bsl['price'], color='#00e5ff', linestyle='--', linewidth=1.1, alpha=0.85, label=f"BSL Pool ({bsl['price']:.5f})")
            for ssl in ssl_list[:2]:
                ax.axhline(y=ssl['price'], color='#e040fb', linestyle='--', linewidth=1.1, alpha=0.85, label=f"SSL Pool ({ssl['price']:.5f})")

        except Exception as smc_err:
            print(f"[WARN] SMC Overlay error on {tf_key}: {smc_err}")

        curr_price = float(plot_df['Close'].iloc[-1])

        # -------------------------------------------------------------
        # TIMEFRAME SPECIFIC VISUAL ANNOTATIONS & REASON HIGHLIGHTS
        # -------------------------------------------------------------

        # 1D MACRO TIMEFRAME ANNOTATIONS
        if tf_key == '1d':
            # Draw S/R levels
            min_p = float(plot_df['Low'].min())
            max_p = float(plot_df['High'].max())
            ax.axhline(y=min_p, color='#00e676', linestyle=':', linewidth=1.2, label=f'Macro Support: {min_p:.5f}')
            ax.axhline(y=max_p, color='#ff1744', linestyle=':', linewidth=1.2, label=f'Macro Resistance: {max_p:.5f}')

        # 4H MARKET STRUCTURE ANNOTATIONS (Pivots & Structure)
        elif tf_key == '4h':
            # Detect recent pivots for structure tag
            highs = plot_df['High'].values
            lows = plot_df['Low'].values
            if len(highs) > 10:
                recent_high_idx = np.argmax(highs[-20:]) + len(highs) - 20
                recent_low_idx = np.argmin(lows[-20:]) + len(lows) - 20
                
                ax.annotate(f'4H Peak\n{highs[recent_high_idx]:.5f}', 
                            xy=(recent_high_idx, highs[recent_high_idx]),
                            xytext=(recent_high_idx, highs[recent_high_idx] * 1.002),
                            arrowprops=dict(arrowstyle="->", color="#ffeb3b", lw=1),
                            color="#ffeb3b", fontsize=7, weight='bold', ha='center')

                ax.annotate(f'4H Trough\n{lows[recent_low_idx]:.5f}', 
                            xy=(recent_low_idx, lows[recent_low_idx]),
                            xytext=(recent_low_idx, lows[recent_low_idx] * 0.998),
                            arrowprops=dict(arrowstyle="->", color="#00e676", lw=1),
                            color="#00e676", fontsize=7, weight='bold', ha='center')

        # 1H DYNAMIC TREND ANNOTATIONS (EMA Crossovers & RSI)
        elif tf_key == '1h':
            if 'RSI' in plot_df.columns:
                curr_rsi = float(plot_df['RSI'].iloc[-1]) if not pd.isna(plot_df['RSI'].iloc[-1]) else 50.0
                ax.text(0.98, 0.92, f"1H RSI: {curr_rsi:.1f}", transform=ax.transAxes,
                        color="#00bcd4", fontsize=8, weight='bold', ha='right',
                        bbox=dict(boxstyle="round,pad=0.3", facecolor="#1e222d", edgecolor="#00bcd4", alpha=0.8))

        # 15M EXECUTION TRIGGER ANNOTATIONS (W/M Shapes, Entry, SL/TP Zones)
        elif tf_key == '15m' and signal:
            entry_p = signal.price
            sl_p = signal.stop_loss
            tp_p = signal.take_profit
            trail_p = getattr(signal, 'trail_trigger', entry_p + 2.0 * abs(entry_p - sl_p) if getattr(signal, 'direction', 'BUY') == 'BUY' else entry_p - 2.0 * abs(entry_p - sl_p))

            ax.axhline(y=entry_p, color='#00bcd4', linestyle='--', linewidth=1.5, label=f'Entry: {entry_p:.5f}')

            if getattr(signal, 'direction', 'BUY') == 'BUY':
                ax.axhspan(entry_p, tp_p, color='#26a69a', alpha=0.18)
                ax.axhline(y=tp_p, color='#26a69a', linestyle='-', linewidth=1.5, label=f'TP (1:3.0R): {tp_p:.5f}')
                ax.axhline(y=trail_p, color='#f59e0b', linestyle=':', linewidth=1.5, label=f'Trail (+2.0R): {trail_p:.5f}')
                ax.axhspan(sl_p, entry_p, color='#ef5350', alpha=0.18)
                ax.axhline(y=sl_p, color='#ef5350', linestyle='-', linewidth=1.5, label=f'SL: {sl_p:.5f}')
            else:
                ax.axhspan(entry_p, sl_p, color='#ef5350', alpha=0.18)
                ax.axhline(y=sl_p, color='#ef5350', linestyle='-', linewidth=1.5, label=f'SL: {sl_p:.5f}')
                ax.axhline(y=trail_p, color='#f59e0b', linestyle=':', linewidth=1.5, label=f'Trail (+2.0R): {trail_p:.5f}')
                ax.axhspan(tp_p, entry_p, color='#26a69a', alpha=0.18)
                ax.axhline(y=tp_p, color='#26a69a', linestyle='-', linewidth=1.5, label=f'TP (1:3.0R): {tp_p:.5f}')

            # Draw Pattern Shape Overlay ("W" or "M") if provided
            if pattern_info:
                p_name = pattern_info.get("pattern", "")
                neckline = pattern_info.get("neckline_price", None)
                
                if "W-Pattern" in p_name:
                    l1_locs = plot_df.index.get_indexer([pattern_info['l1'][1]])
                    p1_locs = plot_df.index.get_indexer([pattern_info['neckline_pivot'][1]])
                    l2_locs = plot_df.index.get_indexer([pattern_info['l2'][1]])
                    
                    l1_idx = l1_locs[0] if len(l1_locs) > 0 else -1
                    p1_idx = p1_locs[0] if len(p1_locs) > 0 else -1
                    l2_idx = l2_locs[0] if len(l2_locs) > 0 else -1
                    curr_idx = len(plot_df) - 1

                    if l1_idx != -1 and p1_idx != -1 and l2_idx != -1:
                        px = [l1_idx, p1_idx, l2_idx, curr_idx]
                        py = [pattern_info['l1'][2], pattern_info['neckline_pivot'][2], pattern_info['l2'][2], pattern_info['curr'][2]]
                        ax.plot(px, py, color='#ffeb3b', linewidth=2.5, linestyle='-', marker='o', markersize=5, label=f'Pattern: {p_name}')

                elif "M-Pattern" in p_name:
                    h1_locs = plot_df.index.get_indexer([pattern_info['h1'][1]])
                    t1_locs = plot_df.index.get_indexer([pattern_info['neckline_pivot'][1]])
                    h2_locs = plot_df.index.get_indexer([pattern_info['h2'][1]])

                    h1_idx = h1_locs[0] if len(h1_locs) > 0 else -1
                    t1_idx = t1_locs[0] if len(t1_locs) > 0 else -1
                    h2_idx = h2_locs[0] if len(h2_locs) > 0 else -1
                    curr_idx = len(plot_df) - 1

                    if h1_idx != -1 and t1_idx != -1 and h2_idx != -1:
                        px = [h1_idx, t1_idx, h2_idx, curr_idx]
                        py = [pattern_info['h1'][2], pattern_info['neckline_pivot'][2], pattern_info['h2'][2], pattern_info['curr'][2]]
                        ax.plot(px, py, color='#e91e63', linewidth=2.5, linestyle='-', marker='o', markersize=5, label=f'Pattern: {p_name}')

                if neckline:
                    ax.axhline(y=neckline, color='#ffeb3b', linestyle=':', linewidth=1.2, label=f'Neckline: {neckline:.5f}')

        # -------------------------------------------------------------
        # SPECIFIC TECHNICAL REASON BANNER OVERLAY (Clean & Non-overlapping)
        # -------------------------------------------------------------
        banner_title = f"{clean_symbol} — {tf_key.upper()} TECHNICAL DIAGRAM"
        ax.set_title(banner_title, color='white', fontsize=10, pad=10, weight='bold')

        if reason_text:
            # Shorten/wrap reason text if needed so it stays cleanly in a top corner badge without obscuring candles
            short_reason = reason_text.split(";")[0] if ";" in reason_text else reason_text
            if len(short_reason) > 55:
                short_reason = short_reason[:52] + "..."

            ax.text(0.015, 0.94, f"FOCUS: {short_reason}", transform=ax.transAxes,
                    color="white", fontsize=7, weight='bold',
                    bbox=dict(boxstyle="round,pad=0.3", facecolor="#1e222d", edgecolor="#2962ff" if "BULLISH" in reason_text.upper() else "#e91e63" if "BEARISH" in reason_text.upper() else "#787b86", alpha=0.9))

        ax.tick_params(colors='#787b86', labelsize=8)
        ax.grid(True, color='#2a2e39', linestyle='--', linewidth=0.5, alpha=0.6)

        # X-axis Labels
        tick_locations = np.linspace(0, len(plot_df) - 1, num=5, dtype=int)
        tick_labels = [plot_df.index[i].strftime('%m-%d %H:%M') if tf_key in ['15m', '1h'] else plot_df.index[i].strftime('%Y-%m-%d') for i in tick_locations]
        ax.set_xticks(tick_locations)
        ax.set_xticklabels(tick_labels, color='#787b86', fontsize=7)

        ax.legend(facecolor='#1e222d', edgecolor='#2a2e39', labelcolor='white', loc='lower left', fontsize=7)

        # -------------------------------------------------------------
        # DYNAMIC Y-AXIS LIMITS & FORMATTING (Prevents Flat Candles)
        # -------------------------------------------------------------
        p_high = float(plot_df['High'].max())
        p_low = float(plot_df['Low'].min())
        p_diff = p_high - p_low
        if p_diff <= 0:
            p_diff = p_high * 0.001 if p_high > 0 else 0.01

        y_min = p_low - (0.18 * p_diff)
        y_max = p_high + (0.18 * p_diff)

        # Include SL/TP in Y-limits ONLY if there is an active BUY/SELL signal and levels are close
        if signal and getattr(signal, 'direction', 'NEUTRAL') in ['BUY', 'SELL']:
            sl_val = getattr(signal, 'stop_loss', None)
            tp_val = getattr(signal, 'take_profit', None)
            if sl_val and abs(sl_val - p_low) / p_low < 0.015:
                y_min = min(y_min, sl_val - (0.05 * p_diff))
            if tp_val and abs(tp_val - p_high) / p_high < 0.015:
                y_max = max(y_max, tp_val + (0.05 * p_diff))

        ax.set_ylim(y_min, y_max)
        
        # Format Y-axis ticks cleanly to 5 decimal places
        from matplotlib.ticker import FormatStrFormatter
        ax.yaxis.set_major_formatter(FormatStrFormatter('%.5f'))

    @classmethod
    def plot_single_tf_chart(cls, symbol: str, df: pd.DataFrame, tf_label: str, signal=None, pattern_info: dict = None, output_dir: str = "charts") -> str:
        """Plots a single timeframe chart diagram with specific annotations for that timeframe."""
        os.makedirs(output_dir, exist_ok=True)
        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        
        # Tailored zoom window per timeframe (55 bars for 15M gives optimal candle detail)
        zoom = 55 if tf_label.lower() == '15m' else (50 if tf_label.lower() in ['1h', '4h'] else 60)
        plot_df = df.tail(zoom).copy()

        # Extract timeframe reason from signal if present
        tf_reasons = getattr(signal, 'timeframe_reasons', {}) if signal else {}
        reason_text = tf_reasons.get(tf_label.upper()) or getattr(signal, 'reason', '')

        fig, ax = plt.subplots(figsize=(14, 7.5), facecolor='#131722')
        cls._draw_candlesticks_on_ax(
            ax, plot_df, symbol, tf_label.lower(), 
            signal=signal, pattern_info=pattern_info, reason_text=reason_text
        )
        plt.tight_layout(pad=1.2)

        filename = f"{clean_symbol}_{tf_label.lower()}.png"
        filepath = os.path.join(output_dir, filename)
        fig.savefig(filepath, dpi=140, facecolor=fig.get_facecolor(), edgecolor='none')
        plt.close(fig)
        return os.path.abspath(filepath)

    @classmethod
    def plot_signal_chart(cls, symbol: str, df: pd.DataFrame, signal, pattern_info: dict = None, output_dir: str = "charts") -> str:
        """Backwards compatibility wrapper for single signal plotting."""
        return cls.plot_single_tf_chart(symbol, df, "15m", signal, pattern_info=pattern_info, output_dir=output_dir)

    @classmethod
    def plot_4tf_composite_grid(cls, symbol: str, tf_dfs: Dict[str, pd.DataFrame], signal=None, output_dir: str = "charts") -> str:
        """Generates a 2x2 grid composite diagram displaying 1D, 4H, 1H, and 15M charts side-by-side with specific timeframe reasons."""
        os.makedirs(output_dir, exist_ok=True)
        clean_symbol = symbol.replace("=X", "").replace("=F", "")

        fig, axes = plt.subplots(2, 2, figsize=(18, 11), facecolor='#131722')
        verdict_str = getattr(signal, 'verdict', '4-TIMEFRAME DAY TRADE CONFLUENCE') if signal else '4-TIMEFRAME ANALYSIS'
        clean_verdict = ''.join([c for c in verdict_str if ord(c) < 128]).strip()
        fig.suptitle(f"{clean_symbol} — {clean_verdict}", color='white', fontsize=13, weight='bold', y=0.985)

        tfs = [("1d", "1D Macro Trend", axes[0, 0]), 
               ("4h", "4H Market Structure", axes[0, 1]), 
               ("1h", "1H Dynamic Trend", axes[1, 0]), 
               ("15m", "15M Execution Trigger", axes[1, 1])]

        pattern_info = getattr(signal, 'pattern_info', None) if signal else None
        tf_reasons = getattr(signal, 'timeframe_reasons', {}) if signal else {}

        for tf_key, title, ax in tfs:
            df = tf_dfs.get(tf_key)
            if df is not None and not df.empty:
                zoom = 55 if tf_key == '15m' else (50 if tf_key in ['1h', '4h'] else 60)
                plot_df = df.tail(zoom).copy()
                reason_text = tf_reasons.get(tf_key.upper(), '')
                cls._draw_candlesticks_on_ax(
                    ax, plot_df, symbol, tf_key, 
                    signal=signal, pattern_info=pattern_info, reason_text=reason_text
                )
            else:
                ax.set_facecolor('#131722')
                ax.text(0.5, 0.5, f"No Data for {tf_key.upper()}", color='white', ha='center', va='center')

        plt.tight_layout(rect=[0, 0, 1, 0.96], pad=1.5)
        filename = f"{clean_symbol}_4TF_GRID.png"
        filepath = os.path.join(output_dir, filename)
        fig.savefig(filepath, dpi=140, facecolor=fig.get_facecolor(), edgecolor='none')
        plt.close(fig)
        return os.path.abspath(filepath)

    @classmethod
    def generate_all_diagrams_for_symbol(cls, symbol: str, tf_dfs: Dict[str, pd.DataFrame], signal=None, output_dir: str = "charts") -> Dict[str, str]:
        """
        Generates all 4 timeframe diagrams + 1 composite 2x2 grid image for a Forex pair.
        Returns a dict of relative image URLs: {'grid': url, '1d': url, '4h': url, '1h': url, '15m': url}
        """
        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        diagram_urls = {}

        # 1. 2x2 Composite Grid Diagram
        try:
            grid_path = cls.plot_4tf_composite_grid(symbol, tf_dfs, signal, output_dir=output_dir)
            diagram_urls['grid'] = f"/charts/{os.path.basename(grid_path)}"
        except Exception as e:
            print(f"[WARN] Failed to plot 4TF grid for {symbol}: {e}")

        # 2. Individual Timeframe Diagrams (1D, 4H, 1H, 15M)
        pattern_info = getattr(signal, 'pattern_info', None) if signal else None
        for tf_key in ['1d', '4h', '1h', '15m']:
            df = tf_dfs.get(tf_key)
            if df is not None and not df.empty:
                try:
                    tf_path = cls.plot_single_tf_chart(symbol, df, tf_key, signal, pattern_info=pattern_info, output_dir=output_dir)
                    diagram_urls[tf_key] = f"/charts/{os.path.basename(tf_path)}"
                except Exception as e:
                    print(f"[WARN] Failed to plot {tf_key} chart for {symbol}: {e}")

        return diagram_urls
