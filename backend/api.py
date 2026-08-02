import os
import asyncio
import pandas as pd
from datetime import datetime
from typing import Optional, List, Dict, Any
from contextlib import asynccontextmanager

from fastapi import FastAPI, BackgroundTasks, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import numpy as np
import config
from data_fetcher import DataFetcher
from ta_engine import TechnicalAnalysisEngine
from strategy import StrategyEngine
from chart_plotter import ChartPlotter
from notifier import Notifier
from news_filter import NewsFilter
from session_filter import SessionFilter
from risk_calculator import PositionSizeCalculator
from backtester import BacktestEngine
from trade_journal import TradeJournal
from dxy_engine import DXYEngine
from trade_knowledge_graph import TradeKnowledgeGraph
from database import Database

def sanitize_for_json(obj: Any) -> Any:
    """Recursively converts numpy data types (numpy.bool_, float64, int64) into native Python types for Pydantic serialization."""
    if isinstance(obj, dict):
        return {k: sanitize_for_json(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [sanitize_for_json(v) for v in obj]
    elif isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    elif isinstance(obj, (np.integer, int)):
        return int(obj)
    elif isinstance(obj, (np.floating, float)):
        return float(obj)
    elif pd.isna(obj):
        return None
    return obj

# Ensure charts output directory exists
os.makedirs("charts", exist_ok=True)

# Shared In-Memory Application State
STATE = {
    "last_scan": None,
    "is_scanning": False,
    "signals": [],
    "watchlist_cache": {},
    "pair_diagrams": {},
    "scan_counter": 0
}

# --- Pydantic Data Models ---
class SystemStatusModel(BaseModel):
    status: str = Field(..., json_schema_extra={"example": "online"})
    is_scanning: bool
    last_scan: Optional[str]
    total_active_signals: int
    watchlist: List[str]
    timeframe: str
    scan_interval_minutes: int

class WatchlistItemModel(BaseModel):
    symbol: str
    clean_symbol: str
    price: float
    change_pct: float
    rsi: float
    htf_bias: str
    diagram_url: Optional[str]
    last_updated: str

class ScenarioModel(BaseModel):
    name: str
    trigger: str
    action: str

class SignalModel(BaseModel):
    symbol: str
    clean_symbol: str
    direction: str
    price: float
    stop_loss: float
    take_profit: float
    risk_reward: str
    confluence_score: str
    verdict: str
    reason: str
    timeframe_reasons: Dict[str, str]
    early_exit_scenarios: List[ScenarioModel]
    pattern: Optional[str]
    timeframe: str
    chart_url: Optional[str]
    smc_info: Optional[Dict[str, Any]] = None
    timestamp: str

class ScanResponseModel(BaseModel):
    status: str
    timestamp: str
    total_signals: int
    signals: List[SignalModel]


# --- Core Business Logic ---
def execute_market_scan() -> List[dict]:
    """Executes 4-timeframe market data retrieval, pattern recognition, 4-TF diagram plotting, and signal generation."""
    STATE["is_scanning"] = True
    fetcher = DataFetcher()
    engine = StrategyEngine()
    ta = TechnicalAnalysisEngine()

    new_signals = []
    watchlist_data = {}
    pair_diagrams = {}

    for symbol in config.WATCHLIST:
        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        
        # 1. Fetch 4-Timeframe Data (1D, 4H, 1H, 15M)
        tf_dfs = fetcher.fetch_all_timeframes(symbol)
        df_15m = tf_dfs.get('15m')
        
        if df_15m is not None and not df_15m.empty:
            # Summary Indicator Stats for 15M Execution
            ta.calculate_ema(df_15m, period=20, col_name="EMA_20")
            ta.calculate_ema(df_15m, period=50, col_name="EMA_50")
            ta.calculate_rsi(df_15m, period=14)
            
            curr_row = df_15m.iloc[-1]
            prev_row = df_15m.iloc[-2]
            price = float(curr_row['Close'])
            change_pct = float(((price - prev_row['Close']) / prev_row['Close']) * 100)
            rsi_val = float(curr_row['RSI']) if not pd.isna(curr_row['RSI']) else 50.0

            # HTF Bias Context (from 4H or 1D)
            df_4h = tf_dfs.get('4h')
            htf_bias = "NEUTRAL"
            if df_4h is not None and len(df_4h) >= 20:
                ta.calculate_ema(df_4h, period=20, col_name="EMA_20")
                ta.calculate_ema(df_4h, period=50, col_name="EMA_50")
                htf_curr = df_4h.iloc[-1]
                if htf_curr['Close'] > htf_curr['EMA_50']:
                    htf_bias = "BULLISH"
                elif htf_curr['Close'] < htf_curr['EMA_50']:
                    htf_bias = "BEARISH"

            # 2. Evaluate Strategy Signals across all 4 timeframes
            signals = engine.evaluate_multi_timeframe(symbol, tf_dfs)

            # 3. Generate 4-Timeframe Diagrams + Composite 2x2 Grid Diagram
            try:
                dummy_signal = signals[0] if signals else type('Signal', (), {
                    'symbol': symbol,
                    'direction': 'NEUTRAL',
                    'price': price,
                    'stop_loss': price * 0.995,
                    'take_profit': price * 1.01,
                    'reason': f"4-Timeframe Analysis | 4H Bias: {htf_bias} | 15M RSI: {round(rsi_val, 1)}",
                    'pattern_info': None
                })()

                tf_urls = ChartPlotter.generate_all_diagrams_for_symbol(symbol, tf_dfs, dummy_signal)
                pair_diagrams[clean_symbol] = tf_urls
                pair_chart_url = tf_urls.get('grid') or tf_urls.get('15m')
            except Exception as e:
                print(f"[WARN] Failed to plot 4-timeframe diagrams for {symbol}: {e}")
                pair_chart_url = None

            watchlist_data[clean_symbol] = {
                "symbol": symbol,
                "clean_symbol": clean_symbol,
                "price": price,
                "change_pct": round(change_pct, 2),
                "rsi": round(rsi_val, 1),
                "htf_bias": htf_bias,
                "diagram_url": pair_chart_url,
                "last_updated": datetime.now().isoformat()
            }

            for signal in signals:
                signal.chart_path = pair_chart_url
                Notifier.notify(signal, image_path=signal.chart_path)

                pip_size = getattr(signal, 'pip_size', 0.01 if "JPY" in symbol.upper() else (0.1 if ("GC=F" in symbol.upper() or "XAU" in symbol.upper() or "GOLD" in symbol.upper()) else 0.0001))
                sl_pips = getattr(signal, 'stop_loss_pips', round(abs(signal.price - signal.stop_loss) / pip_size, 1))
                tp_pips = round(abs(signal.take_profit - signal.price) / pip_size, 1)

                risk = abs(signal.price - signal.stop_loss)
                reward = abs(signal.take_profit - signal.price)
                rr_ratio = round(reward / (risk + 1e-10), 2)

                sig_dict = {
                    "symbol": symbol,
                    "clean_symbol": clean_symbol,
                    "direction": signal.direction,
                    "price": round(signal.price, 5),
                    "stop_loss": round(signal.stop_loss, 5),
                    "take_profit": round(signal.take_profit, 5),
                    "stop_loss_pips": sl_pips,
                    "take_profit_pips": tp_pips,
                    "risk_reward": f"1:{rr_ratio}",
                    "confluence_score": getattr(signal, 'confluence_score', '4/4 (Grade A+)'),
                    "verdict": getattr(signal, 'verdict', 'HIGH CONFLUENCE DAY TRADE'),
                    "reason": signal.reason,
                    "timeframe_reasons": getattr(signal, 'timeframe_reasons', {}),
                    "early_exit_scenarios": getattr(signal, 'early_exit_scenarios', []),
                    "pattern": signal.pattern_info['pattern'] if signal.pattern_info else None,
                    "timeframe": config.EXECUTION_TIMEFRAME,
                    "chart_url": pair_chart_url,
                    "smc_info": getattr(signal, 'smc_info', {}),
                    "dxy_info": getattr(signal, 'dxy_info', {}),
                    "confluences_list": getattr(signal, 'confluences_list', []),
                    "has_htf_rsi_div": getattr(signal, 'has_htf_rsi_div', False),
                    "timestamp": datetime.now().isoformat()
                }
                new_signals.append(sanitize_for_json(sig_dict))

    STATE["signals"] = new_signals
    STATE["watchlist_cache"] = watchlist_data
    STATE["pair_diagrams"] = pair_diagrams
    STATE["last_scan"] = datetime.now().isoformat()
    STATE["scan_counter"] += 1
    STATE["is_scanning"] = False
    return new_signals


# --- Background Async Loop ---
async def periodic_scan_loop():
    print(f"[FASTAPI BACKGROUND WORKER] Started periodic scanner loop (Interval: {config.SCAN_INTERVAL_MINUTES} mins).")
    while True:
        try:
            print(f"[{datetime.now().strftime('%H:%M:%S')}] Executing scheduled background scan in thread...")
            await asyncio.to_thread(execute_market_scan)
            await asyncio.sleep(config.SCAN_INTERVAL_MINUTES * 60)
        except asyncio.CancelledError:
            print("[FASTAPI BACKGROUND WORKER] Scanner task cancelled.")
            break
        except Exception as e:
            print(f"[ERROR] Exception in background scan loop: {e}")
            await asyncio.sleep(30)


# --- Lifespan Context Manager ---
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("=== STARTING QUANT-FX UNIFIED FASTAPI BACKEND SERVER ===")
    scanner_task = asyncio.create_task(periodic_scan_loop())
    yield
    scanner_task.cancel()
    print("=== SHUTTING DOWN FASTAPI BACKEND SERVER ===")


# --- Unified FastAPI Application Initialization ---
app = FastAPI(
    title="QUANT-FX | 4-Timeframe Day Trading & Technical Analysis API",
    description="Unified backend API serving 4-timeframe day trading signals, verdicts, and 4TF diagrams.",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/charts", StaticFiles(directory="charts"), name="charts")


# --- API Routes ---
@app.get("/api/status", response_model=SystemStatusModel, tags=["System Health"])
def get_system_status():
    return {
        "status": "online",
        "is_scanning": STATE["is_scanning"],
        "last_scan": STATE["last_scan"],
        "total_active_signals": len(STATE["signals"]),
        "watchlist": [s.replace("=X", "").replace("=F", "") for s in config.WATCHLIST],
        "timeframe": config.EXECUTION_TIMEFRAME,
        "scan_interval_minutes": config.SCAN_INTERVAL_MINUTES
    }

@app.get("/api/watchlist", response_model=List[WatchlistItemModel], tags=["Market Quotes"])
def get_watchlist_quotes():
    return list(STATE["watchlist_cache"].values())

@app.get("/api/signals", response_model=List[SignalModel], tags=["Trading Signals"])
def get_active_signals(asian_filter: bool = Query(False)):
    signals = STATE["signals"]
    if not asian_filter:
        return signals
    
    filtered_signals = []
    for sig in signals:
        ts_str = sig.get('timestamp', '')
        try:
            hr = int(ts_str.split("T")[1].split(":")[0]) if "T" in ts_str else int(ts_str.split(" ")[1].split(":")[0])
        except Exception:
            hr = datetime.utcnow().hour

        if 0 <= hr < 7 or hr >= 17:
            continue  # Filter out Asian session / Off-Peak Dead Zone signals
        filtered_signals.append(sig)
        
    return filtered_signals

@app.get("/api/chart-diagrams", tags=["Diagram Charts"])
def get_all_chart_diagrams():
    return STATE["pair_diagrams"]

@app.get("/api/chart-data/{symbol_name}", tags=["Market Data"])
def get_candlestick_data(symbol_name: str, interval: str = Query("15m")):
    target_symbol = symbol_name
    for s in config.WATCHLIST:
        if symbol_name.upper() in s.upper():
            target_symbol = s
            break
            
    fetcher = DataFetcher()
    ta = TechnicalAnalysisEngine()
    
    df = fetcher.get_forex_data(symbol=target_symbol, period="1mo", interval=interval)
    if df is None or df.empty:
        raise HTTPException(status_code=404, detail=f"Could not fetch market data for {symbol_name}")

    ta.calculate_ema(df, period=20, col_name="EMA_20")
    ta.calculate_ema(df, period=50, col_name="EMA_50")
    ta.calculate_ema(df, period=200, col_name="EMA_200")
    ta.calculate_rsi(df, period=14)
    pivots = ta.detect_pivots(df, window=3)

    candles = []
    for idx, row in df.iterrows():
        candles.append({
            "time": idx.strftime("%Y-%m-%d %H:%M"),
            "open": round(float(row['Open']), 5),
            "high": round(float(row['High']), 5),
            "low": round(float(row['Low']), 5),
            "close": round(float(row['Close']), 5),
            "ema20": round(float(row['EMA_20']), 5) if not pd.isna(row['EMA_20']) else None,
            "ema50": round(float(row['EMA_50']), 5) if not pd.isna(row['EMA_50']) else None,
            "ema200": round(float(row['EMA_200']), 5) if not pd.isna(row['EMA_200']) else None,
            "rsi": round(float(row['RSI']), 1) if not pd.isna(row['RSI']) else None,
        })

    return {
        "symbol": target_symbol,
        "clean_symbol": symbol_name.upper(),
        "timeframe": interval,
        "candles": candles,
        "pivots": pivots[-10:]
    }

@app.get("/api/dxy", tags=["Macro Market Analysis"])
def get_dxy_status():
    """Returns current US Dollar Index (DXY) market structure, price, and 1H bias."""
    info = DXYEngine.analyze_dxy_structure()
    return sanitize_for_json(info)

@app.post("/api/scan", response_model=ScanResponseModel, tags=["Market Scan"])
async def trigger_market_scan():
    signals = await asyncio.to_thread(execute_market_scan)
    return {
        "status": "success",
        "timestamp": datetime.now().isoformat(),
        "total_signals": len(signals),
        "signals": signals
    }

# --- Foolproof Strategy Additions API Endpoints ---

@app.get("/api/news", tags=["News Filter"])
def get_news_calendar(symbol: str = Query("EURUSD")):
    news_filter = NewsFilter()
    return news_filter.get_news_and_events(symbol)

@app.get("/api/session", tags=["Session & Kill Zones"])
def get_current_session():
    return SessionFilter.get_current_session()

class RiskRequestModel(BaseModel):
    account_balance: float = 10000.0
    risk_percent: float = 1.0
    entry_price: float
    stop_loss: float
    take_profit: float
    symbol: str = "EURUSD"

@app.post("/api/risk-calculator", tags=["Risk Management"])
def calculate_position_risk(req: RiskRequestModel):
    return PositionSizeCalculator.calculate(
        req.account_balance, req.risk_percent, req.entry_price, req.stop_loss, req.take_profit, req.symbol
    )

@app.post("/api/backtest", tags=["Backtesting Engine"])
def run_strategy_backtest(
    symbol: str = Query("EURUSD=X"), 
    capital: float = Query(10000.0),
    period: str = Query("1mo"),
    dxy_filter: bool = Query(False),
    asian_filter: bool = Query(False),
    news_filter: bool = Query(False),
    trailing_filter: bool = Query(False),
    daily_bias_filter: bool = Query(True),
    liquidity_filter: bool = Query(False),
    force_refresh: bool = Query(False)
):
    clean = symbol.upper().replace("=X", "").replace("=F", "")
    
    # 1. Fast Path: Check SQLite Cache
    if not force_refresh:
        cached = Database.get_backtest(clean, period, capital, dxy_filter=dxy_filter, asian_filter=asian_filter, news_filter=news_filter, trailing_filter=trailing_filter, daily_bias_filter=daily_bias_filter, liquidity_filter=liquidity_filter)
        if cached:
            return sanitize_for_json(cached)

    # 2. Compute Fresh Backtest
    fetcher = DataFetcher()
    target_symbol = symbol if ("=" in symbol or "^" in symbol) else f"{clean}=X"
    tf_dfs = fetcher.fetch_all_timeframes(target_symbol, period=period)
    engine = BacktestEngine(initial_capital=capital)
    res = engine.run_backtest(clean, tf_dfs, dxy_filter=dxy_filter, asian_filter=asian_filter, news_filter=news_filter, trailing_filter=trailing_filter, daily_bias_filter=daily_bias_filter, liquidity_filter=liquidity_filter)
    if isinstance(res, dict) and "error" in res:
        res = {
            "symbol": clean,
            "initial_capital": capital,
            "final_capital": capital,
            "net_pnl_usd": 0.0,
            "pnl_percent": 0.0,
            "total_trades": 0,
            "wins": 0,
            "losses": 0,
            "win_rate_percent": 0.0,
            "profit_factor": 0.0,
            "max_drawdown_percent": 0.0,
            "trades": [],
            "error": res["error"]
        }
    
    # 3. Save Result to SQLite DB
    Database.save_backtest(clean, period, capital, res, dxy_filter=dxy_filter, asian_filter=asian_filter, news_filter=news_filter, trailing_filter=trailing_filter, daily_bias_filter=daily_bias_filter, liquidity_filter=liquidity_filter)
    return sanitize_for_json(res)

@app.get("/api/knowledge-graph", tags=["AI Trade Knowledge Graph"])
def get_trade_knowledge_graph(
    symbol: str = Query("EURUSD=X"), 
    period: str = Query("1mo"),
    mode: str = Query("latest"),
    force_refresh: bool = Query(False)
):
    """
    Returns visual Trade Knowledge Graph network & AI diagnostics.
    mode='latest' calculates knowledge graph on the RECENT 1-WEEK live dataset for maximum clarity & current win/loss routes.
    mode='history' calculates knowledge graph on the FULL 1-MONTH historical dataset.
    """
    clean = symbol.upper().replace("=X", "").replace("=F", "")
    target_period = "1wk" if mode == "latest" else period

    # 1. Fast Path: Check SQLite Cache
    if not force_refresh:
        cached = Database.get_knowledge_graph(clean, f"{target_period}_{mode}")
        if cached:
            return sanitize_for_json(cached)

    # 2. Compute Fresh Knowledge Graph for the specified period window
    fetcher = DataFetcher()
    target_symbol = symbol if ("=" in symbol or "^" in symbol) else f"{clean}=X"
    tf_dfs = fetcher.fetch_all_timeframes(target_symbol, period=target_period)
    engine = BacktestEngine(initial_capital=10000.0)
    
    # Run Baseline & Filtered backtests on specified timeframe window
    res_off = engine.run_backtest(clean, tf_dfs, dxy_filter=False)
    trades_off = res_off.get('trades', []) if isinstance(res_off, dict) else []
    
    res_on = engine.run_backtest(clean, tf_dfs, dxy_filter=True)
    trades_on = res_on.get('trades', []) if isinstance(res_on, dict) else []
    
    all_trades = trades_off + trades_on
    kg_data = TradeKnowledgeGraph.analyze_backtest_trades(clean, all_trades)
    kg_data["mode"] = mode
    
    # 3. Save Knowledge Graph to SQLite DB
    Database.save_knowledge_graph(clean, f"{target_period}_{mode}", kg_data)
    return sanitize_for_json(kg_data)

class LogTradeModel(BaseModel):
    symbol: str
    clean_symbol: str
    direction: str
    price: float
    stop_loss: float
    take_profit: float
    risk_reward: str
    verdict: str

class UpdateTradeModel(BaseModel):
    trade_id: str
    status: str
    pnl_usd: float = 0.0

@app.get("/api/journal", tags=["Trade Journal"])
def get_journal_analytics():
    journal = TradeJournal()
    return journal.get_analytics()

@app.post("/api/journal", tags=["Trade Journal"])
def log_trade_to_journal(trade: LogTradeModel):
    journal = TradeJournal()
    return journal.log_trade(trade.dict())

@app.put("/api/journal", tags=["Trade Journal"])
def update_journal_trade(update: UpdateTradeModel):
    journal = TradeJournal()
    res = journal.update_trade_status(update.trade_id, update.status, update.pnl_usd)
    if not res:
        raise HTTPException(status_code=404, detail="Trade not found")
    return res

class SaveVersionModel(BaseModel):
    version_name: str
    symbol: str = "EURUSD"
    period: str = "1mo"
    data: Dict[str, Any]

@app.get("/api/strategy-versions", tags=["Strategy Version Evolution"])
def get_strategy_versions(symbol: str = Query("EURUSD")):
    clean = symbol.upper().replace("=X", "").replace("=F", "")
    versions = Database.get_strategy_versions(clean)
    return sanitize_for_json(versions)

@app.post("/api/database/clear", tags=["Database Management"])
def clear_database_cache():
    """Purges all cached backtests, Knowledge Graphs, and historical tables from SQLite DB."""
    Database.clear_all_cache()
    return {"status": "success", "message": "All SQLite database backtest & knowledge graph caches purged cleanly."}

@app.post("/api/strategy-versions", tags=["Strategy Version Evolution"])
def save_strategy_version(payload: SaveVersionModel):
    clean = payload.symbol.upper().replace("=X", "").replace("=F", "")
    Database.save_strategy_version(payload.version_name, clean, payload.period, payload.data)
    return {"status": "success", "message": f"Strategy snapshot '{payload.version_name}' saved!"}

@app.delete("/api/strategy-versions/{version_id}", tags=["Strategy Version Evolution"])
def delete_strategy_version(version_id: int):
    Database.delete_strategy_version(version_id)
    return {"status": "success", "message": f"Version {version_id} deleted."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
