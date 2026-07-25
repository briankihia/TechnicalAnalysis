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

# Timeframes to analyze: '15m', '1h', '4h', '1d'
TIMEFRAME = "1h"

# Telegram Bot Credentials (Get free from @BotFather on Telegram)
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")

# Discord Webhook URL (Optional alternative for alerts)
DISCORD_WEBHOOK_URL = os.getenv("DISCORD_WEBHOOK_URL", "")

# Scan Interval in minutes when running main loop
SCAN_INTERVAL_MINUTES = 15
