import os
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend for server generation
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
import pandas as pd
import numpy as np

class ChartPlotter:
    """Renders financial candlestick charts with pattern shape overlays, necklines, and risk/reward zones."""

    @staticmethod
    def plot_signal_chart(symbol: str, df: pd.DataFrame, signal, pattern_info: dict = None, output_dir: str = "charts") -> str:
        """
        Plots candlestick chart with EMAs, shape overlay (W or M pattern), SL/TP shaded zones, and saves as PNG.
        Returns the absolute filepath to the generated chart image.
        """
        os.makedirs(output_dir, exist_ok=True)
        
        # Focus plot on recent candles (default 80 candles)
        tail_count = 80
        if pattern_info:
            p1_time = pattern_info.get('l1', [None, None])[1] or pattern_info.get('h1', [None, None])[1]
            if p1_time and p1_time in df.index:
                p1_pos = df.index.get_loc(p1_time)
                candles_since_p1 = len(df) - p1_pos
                tail_count = max(tail_count, candles_since_p1 + 10)

        plot_df = df.tail(tail_count).copy()
        
        fig, ax = plt.subplots(figsize=(12, 7), facecolor='#131722')
        ax.set_facecolor('#131722')

        # Convert index for plotting
        x_indices = np.arange(len(plot_df))

        prices_up = plot_df[plot_df['Close'] >= plot_df['Open']]
        prices_down = plot_df[plot_df['Close'] < plot_df['Open']]

        idx_up = x_indices[plot_df['Close'] >= plot_df['Open']]
        idx_down = x_indices[plot_df['Close'] < plot_df['Open']]

        # Wicks & Bodies
        ax.vlines(x_indices, plot_df['Low'], plot_df['High'], color='#787b86', linewidth=1)
        ax.vlines(idx_up, prices_up['Open'], prices_up['Close'], color='#26a69a', linewidth=6)
        ax.vlines(idx_down, prices_down['Open'], prices_down['Close'], color='#ef5350', linewidth=6)

        # Plot EMAs if present
        if 'EMA_20' in plot_df.columns:
            ax.plot(x_indices, plot_df['EMA_20'], color='#2962ff', label='20 EMA', linewidth=1.5)
        if 'EMA_50' in plot_df.columns:
            ax.plot(x_indices, plot_df['EMA_50'], color='#ff6d00', label='50 EMA', linewidth=1.5)

        # Draw Risk/Reward Zones
        entry_p = signal.price
        sl_p = signal.stop_loss
        tp_p = signal.take_profit

        # Entry Line
        ax.axhline(y=entry_p, color='#00bcd4', linestyle='--', linewidth=1.5, label=f'Entry: {entry_p:.5f}')

        # SL and TP lines & shaded boxes
        if getattr(signal, 'direction', 'BUY') == 'BUY':
            ax.axhspan(entry_p, tp_p, color='#26a69a', alpha=0.18)
            ax.axhline(y=tp_p, color='#26a69a', linestyle='-', linewidth=2, label=f'TP: {tp_p:.5f}')
            ax.axhspan(sl_p, entry_p, color='#ef5350', alpha=0.18)
            ax.axhline(y=sl_p, color='#ef5350', linestyle='-', linewidth=2, label=f'SL: {sl_p:.5f}')
        else:
            ax.axhspan(entry_p, sl_p, color='#ef5350', alpha=0.18)
            ax.axhline(y=sl_p, color='#ef5350', linestyle='-', linewidth=2, label=f'SL: {sl_p:.5f}')
            ax.axhspan(tp_p, entry_p, color='#26a69a', alpha=0.18)
            ax.axhline(y=tp_p, color='#26a69a', linestyle='-', linewidth=2, label=f'TP: {tp_p:.5f}')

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
                    ax.plot(px, py, color='#ffeb3b', linewidth=3.5, linestyle='-', marker='o', markersize=6, label=f'Pattern: {p_name}')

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
                    ax.plot(px, py, color='#e91e63', linewidth=3.5, linestyle='-', marker='o', markersize=6, label=f'Pattern: {p_name}')

            if neckline:
                ax.axhline(y=neckline, color='#ffeb3b', linestyle=':', linewidth=1.5, label=f'Neckline: {neckline:.5f}')

        # Styling
        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        reason_str = getattr(signal, 'reason', '4-Timeframe Analysis')
        dir_str = getattr(signal, 'direction', 'NEUTRAL')
        title_text = f"{clean_symbol} | Signal: {dir_str} | Reason: {reason_str}"
        ax.set_title(title_text, color='white', fontsize=11, pad=15, weight='bold')
        
        ax.tick_params(colors='#787b86', labelsize=9)
        ax.grid(True, color='#2a2e39', linestyle='--', linewidth=0.5, alpha=0.7)

        # X-axis Labels
        tick_locations = np.linspace(0, len(plot_df) - 1, num=6, dtype=int)
        tick_labels = [plot_df.index[i].strftime('%m-%d %H:%M') for i in tick_locations]
        ax.set_xticks(tick_locations)
        ax.set_xticklabels(tick_labels, color='#787b86', fontsize=8)

        ax.legend(facecolor='#1e222d', edgecolor='#2a2e39', labelcolor='white', loc='upper left', fontsize=9)
        plt.tight_layout()

        # Save image with stable clean symbol filename
        timestamp_str = pd.Timestamp.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{clean_symbol}_{dir_str}_{timestamp_str}.png"
        filepath = os.path.join(output_dir, filename)
        fig.savefig(filepath, dpi=120, facecolor=fig.get_facecolor(), edgecolor='none')
        plt.close(fig)

        return os.path.abspath(filepath)
