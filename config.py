import os
from dotenv import load_dotenv

load_dotenv()

# Forex Symbols (Yahoo Finance format: EURUSD=X, GBPUSD=X, USDJPY=X, GC=F for Gold)
WATCHLIST = [
    "EURUSD=X",
    "GBPUSD=X",
    "USDJPY=X",
    "AUDUSD=X",
    "USDCAD=X",
    "GC=F"  # Gold
]

# Multi-Timeframe Day Trading Config: 15M Execution with 1H, 4H, 1D Top-Down Context
EXECUTION_TIMEFRAME = "15m"
DAYTRADE_TIMEFRAMES = ["1d", "4h", "1h", "15m"]

# Legacy single timeframe reference for backwards compatibility
TIMEFRAME = "15m"

# Telegram Bot Credentials (Get free from @BotFather on Telegram)
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")

# Discord Webhook URL (Optional alternative for alerts)
DISCORD_WEBHOOK_URL = os.getenv("DISCORD_WEBHOOK_URL", "")

# Scan Interval in minutes when running main loop
SCAN_INTERVAL_MINUTES = 15
