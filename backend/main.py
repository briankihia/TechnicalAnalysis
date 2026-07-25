import time
import argparse
from datetime import datetime
import config
from data_fetcher import DataFetcher
from ta_engine import TechnicalAnalysisEngine
from strategy import StrategyEngine
from chart_plotter import ChartPlotter
from notifier import Notifier

def run_scan():
    print(f"\n[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Starting Pattern & Market Structure Technical Analysis Scan...")
    
    fetcher = DataFetcher()
    engine = StrategyEngine()
    total_signals = 0

    for symbol in config.WATCHLIST:
        print(f"[SCAN] Analyzing {symbol} ({config.TIMEFRAME})...")
        
        # 1. Fetch Execution Timeframe Data (e.g. 1h)
        df = fetcher.get_forex_data(symbol=symbol, period="1mo", interval=config.TIMEFRAME)
        
        # 2. Fetch Higher Timeframe Data (e.g. 4h) for Trend Context
        htf_df = fetcher.get_forex_data(symbol=symbol, period="3mo", interval="4h")
        
        if df is not None and not df.empty:
            signals = engine.evaluate_symbol(symbol, df, htf_df=htf_df)
            for signal in signals:
                # Plot and annotate chart image with shape overlay & SL/TP zones
                try:
                    chart_path = ChartPlotter.plot_signal_chart(symbol, df, signal, pattern_info=signal.pattern_info)
                    signal.chart_path = chart_path
                except Exception as e:
                    print(f"[WARN] Failed to plot chart for {symbol}: {e}")
                    chart_path = None

                Notifier.notify(signal, image_path=chart_path)
                total_signals += 1
        else:
            print(f"[SKIP] Could not retrieve data for {symbol}")

    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] Scan finished. Total opportunities found: {total_signals}\n")

def main():
    parser = argparse.ArgumentParser(description="Automated Forex Technical Analysis & Pattern Recognition System")
    parser.add_argument("--once", action="store_true", help="Run a single scan and exit")
    args = parser.parse_args()

    if args.once:
        run_scan()
    else:
        print(f"=== Forex Technical Analysis & Chart Pattern Engine Started ===")
        print(f"Watchlist: {config.WATCHLIST}")
        print(f"Timeframe: {config.TIMEFRAME}")
        print(f"Scan Interval: Every {config.SCAN_INTERVAL_MINUTES} minutes")
        print("Press Ctrl+C to exit.\n")
        
        run_scan()  # Initial run on launch
        
        while True:
            try:
                time.sleep(config.SCAN_INTERVAL_MINUTES * 60)
                run_scan()
            except KeyboardInterrupt:
                print("\n[INFO] Bot stopped by user.")
                break
            except Exception as e:
                print(f"[ERROR] Unexpected error in main loop: {e}")
                time.sleep(60)

if __name__ == "__main__":
    main()
