import json
import os
from datetime import datetime
from typing import List, Dict, Optional

JOURNAL_FILE = "trade_journal.json"

class TradeJournal:
    """
    Persistent Trade Journal & Analytics Manager.
    Logs trades, tracks outcome status (WIN, LOSS, BREAKEVEN, OPEN),
    and computes live performance statistics.
    """

    def __init__(self, filepath: str = JOURNAL_FILE):
        self.filepath = filepath
        self._ensure_storage()

    def _ensure_storage(self):
        if not os.path.exists(self.filepath):
            with open(self.filepath, "w") as f:
                json.dump([], f)

    def load_trades(self) -> List[Dict]:
        """Loads all logged trades from JSON storage."""
        try:
            with open(self.filepath, "r") as f:
                return json.load(f)
        except Exception:
            return []

    def save_trades(self, trades: List[Dict]):
        """Saves trade list to storage."""
        with open(self.filepath, "w") as f:
            json.dump(trades, f, indent=2)

    def log_trade(self, signal_dict: Dict) -> Dict:
        """Logs a new trade signal to the journal."""
        trades = self.load_trades()
        trade_entry = {
            "id": f"TRD-{int(datetime.utcnow().timestamp())}",
            "symbol": signal_dict.get("symbol", "EURUSD=X"),
            "clean_symbol": signal_dict.get("clean_symbol", "EURUSD"),
            "direction": signal_dict.get("direction", "BUY"),
            "entry_price": signal_dict.get("price", 0.0),
            "stop_loss": signal_dict.get("stop_loss", 0.0),
            "take_profit": signal_dict.get("take_profit", 0.0),
            "risk_reward": signal_dict.get("risk_reward", "1:2"),
            "verdict": signal_dict.get("verdict", "SMC Setup"),
            "status": "OPEN",  # OPEN, WIN, LOSS, BREAKEVEN
            "pnl_usd": 0.0,
            "logged_at": datetime.utcnow().isoformat()
        }
        trades.insert(0, trade_entry)
        self.save_trades(trades)
        return trade_entry

    def update_trade_status(self, trade_id: str, status: str, pnl_usd: float = 0.0) -> Optional[Dict]:
        """Updates the status and PnL of a logged trade."""
        trades = self.load_trades()
        for trd in trades:
            if trd["id"] == trade_id:
                trd["status"] = status.upper()
                trd["pnl_usd"] = float(pnl_usd)
                trd["closed_at"] = datetime.utcnow().isoformat()
                self.save_trades(trades)
                return trd
        return None

    def get_analytics(self) -> Dict:
        """Computes live performance metrics across all logged journal trades."""
        trades = self.load_trades()
        closed_trades = [t for t in trades if t["status"] in ["WIN", "LOSS", "BREAKEVEN"]]
        wins = len([t for t in closed_trades if t["status"] == "WIN"])
        losses = len([t for t in closed_trades if t["status"] == "LOSS"])
        total_closed = len(closed_trades)

        win_rate = (wins / total_closed * 100.0) if total_closed > 0 else 0.0
        total_pnl = sum(t.get("pnl_usd", 0.0) for t in closed_trades)

        return {
            "total_logged": len(trades),
            "open_trades": len([t for t in trades if t["status"] == "OPEN"]),
            "closed_trades": total_closed,
            "wins": wins,
            "losses": losses,
            "win_rate_percent": round(win_rate, 1),
            "net_pnl_usd": round(total_pnl, 2),
            "trades": trades
        }
