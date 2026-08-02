import sqlite3
import json
import os
from datetime import datetime
from typing import Optional, Dict, Any, List

DB_PATH = os.path.join(os.path.dirname(__file__), "technical_analysis.db")

class Database:
    """
    SQLite Persistence & Fast Caching Layer.
    Persists Knowledge Graph networks, Backtest results, Signal history, and Watchlist state
    to eliminate loading wait times across server restarts and tab switches.
    """

    @staticmethod
    def get_connection():
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        return conn

    @classmethod
    def init_db(cls):
        """Initializes database schema if tables do not exist."""
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            
            # Knowledge Graph Cache Table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS knowledge_graphs (
                    symbol TEXT,
                    period TEXT,
                    data_json TEXT,
                    last_updated TIMESTAMP,
                    PRIMARY KEY (symbol, period)
                )
            """)

            # Backtest Simulation Cache Table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS backtest_cache (
                    symbol TEXT,
                    period TEXT,
                    capital REAL,
                    data_json TEXT,
                    last_updated TIMESTAMP,
                    PRIMARY KEY (symbol, period, capital)
                )
            """)

            # Historical Signals Table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS signals_history (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    symbol TEXT,
                    direction TEXT,
                    price REAL,
                    data_json TEXT,
                    created_at TIMESTAMP
                )
            """)

            # Strategy Versions Evolution Table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS strategy_versions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    version_name TEXT,
                    symbol TEXT,
                    period TEXT,
                    win_rate REAL,
                    profit_factor REAL,
                    max_drawdown REAL,
                    net_pnl REAL,
                    total_trades INTEGER,
                    data_json TEXT,
                    created_at TIMESTAMP
                )
            """)

            conn.commit()
            print("[DATABASE] SQLite database initialized successfully at:", DB_PATH)

    # --- Strategy Version Evolution CRUD ---

    @classmethod
    def save_strategy_version(cls, version_name: str, symbol: str, period: str, data: Dict[str, Any]):
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        now_iso = datetime.now().isoformat()
        win_rate = data.get("win_rate_percent", 0.0)
        profit_factor = data.get("profit_factor", 0.0)
        max_dd = data.get("max_drawdown_percent", 0.0)
        net_pnl = data.get("net_pnl_usd", 0.0)
        total_trades = data.get("total_trades", 0)

        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO strategy_versions 
                (version_name, symbol, period, win_rate, profit_factor, max_drawdown, net_pnl, total_trades, data_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (version_name, clean_sym, period, win_rate, profit_factor, max_dd, net_pnl, total_trades, json.dumps(data), now_iso))
            conn.commit()

    @classmethod
    def get_strategy_versions(cls, symbol: str) -> List[Dict[str, Any]]:
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM strategy_versions WHERE symbol = ? ORDER BY id ASC",
                (clean_sym,)
            )
            rows = cursor.fetchall()
            versions = []
            for r in rows:
                v = dict(r)
                if v.get("data_json"):
                    v["data"] = json.loads(v["data_json"])
                versions.append(v)
            return versions

    @classmethod
    def delete_strategy_version(cls, version_id: int):
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM strategy_versions WHERE id = ?", (version_id,))
            conn.commit()

    # --- Knowledge Graph Cache CRUD ---

    @classmethod
    def get_knowledge_graph(cls, symbol: str, period: str) -> Optional[Dict[str, Any]]:
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT data_json, last_updated FROM knowledge_graphs WHERE symbol = ? AND period = ?",
                (clean_sym, period)
            )
            row = cursor.fetchone()
            if row:
                data = json.loads(row["data_json"])
                data["cached_at"] = row["last_updated"]
                data["is_cached"] = True
                return data
        return None

    @classmethod
    def save_knowledge_graph(cls, symbol: str, period: str, data: Dict[str, Any]):
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        now_iso = datetime.now().isoformat()
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO knowledge_graphs (symbol, period, data_json, last_updated)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(symbol, period) DO UPDATE SET
                    data_json = excluded.data_json,
                    last_updated = excluded.last_updated
            """, (clean_sym, period, json.dumps(data), now_iso))
            conn.commit()

    # --- Backtest Cache CRUD ---

    @classmethod
    def get_backtest(cls, symbol: str, period: str, capital: float, dxy_filter: bool = False, asian_filter: bool = False, news_filter: bool = False, trailing_filter: bool = False, daily_bias_filter: bool = True, liquidity_filter: bool = False) -> Optional[Dict[str, Any]]:
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        cache_key = f"{clean_sym}_{period}_{capital}_dxy{1 if dxy_filter else 0}_asian{1 if asian_filter else 0}_news{1 if news_filter else 0}_trail{1 if trailing_filter else 0}_bias{1 if daily_bias_filter else 0}_liq{1 if liquidity_filter else 0}"
        return cls.get_cache(f"backtest_{cache_key}")

    @classmethod
    def save_backtest(cls, symbol: str, period: str, capital: float, data: Dict[str, Any], dxy_filter: bool = False, asian_filter: bool = False, news_filter: bool = False, trailing_filter: bool = False, daily_bias_filter: bool = True, liquidity_filter: bool = False):
        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        cache_key = f"{clean_sym}_{period}_{capital}_dxy{1 if dxy_filter else 0}_asian{1 if asian_filter else 0}_news{1 if news_filter else 0}_trail{1 if trailing_filter else 0}_bias{1 if daily_bias_filter else 0}_liq{1 if liquidity_filter else 0}"
        cls.set_cache(f"backtest_{cache_key}", data)

    # --- General App Cache CRUD ---

    @classmethod
    def get_cache(cls, key: str) -> Optional[Dict[str, Any]]:
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT data_json, last_updated FROM app_cache WHERE cache_key = ?", (key,))
            row = cursor.fetchone()
            if row:
                return json.loads(row["data_json"])
        return None

    @classmethod
    def set_cache(cls, key: str, data: Any):
        now_iso = datetime.now().isoformat()
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO app_cache (cache_key, data_json, last_updated)
                VALUES (?, ?, ?)
                ON CONFLICT(cache_key) DO UPDATE SET
                    data_json = excluded.data_json,
                    last_updated = excluded.last_updated
            """, (key, json.dumps(data), now_iso))
    @classmethod
    def clear_all_cache(cls):
        with cls.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM knowledge_graphs")
            cursor.execute("DELETE FROM backtest_cache")
            cursor.execute("DELETE FROM app_cache")
            cursor.execute("DELETE FROM signals_history")
            conn.commit()
            print("[DATABASE] All database caches & historical backtest tables purged cleanly.")

# Initialize DB when module is imported
Database.init_db()
