# 🤖 Automated Forex Technical Analysis & Alert System ($0 / Free Stack)

This repository provides a complete, modular, and **100% free** technical analysis automation system for Forex trading. It automatically analyzes real-time Forex market data (EUR/USD, GBP/USD, USD/JPY, Gold, etc.), checks your customized manual trading rules, and pushes instant alerts to your **Telegram** or **Discord** when an opportunity is spotted.

---

## ⚡ Quick Start Architecture ($0 Cost Blueprint)

| Component | Free Tool / Service | Cost |
| :--- | :--- | :--- |
| **Market Data** | Yahoo Finance (`yfinance`) or MT5 Demo API | **$0 / Free** |
| **Analysis Engine** | Python (`pandas`, `numpy`, `pandas_ta`) | **$0 / Free** |
| **Alerting System** | Telegram Bot API (`@BotFather`) or Discord Webhook | **$0 / Free** |
| **24/7 Cloud Hosting** | Oracle Cloud Free Tier (24GB RAM ARM VM) or Local PC | **$0 / Free** |

---

## 🚀 Getting Started

### 1. Installation

```bash
git clone https://github.com/your-user/TechnicalAnalysis.git
cd TechnicalAnalysis
pip install -r requirements.txt
```

### 2. Set Up Free Telegram Alerts (Takes 2 Minutes)

1. Open Telegram and search for `@BotFather`.
2. Send `/newbot`, follow prompts, and copy your **Bot Token** (e.g. `712345678:AAH...`).
3. Search for `@userinfobot` on Telegram and send any message to get your **Chat ID** (e.g. `123456789`).
4. Create a `.env` file in this directory (or edit `config.py`):
   ```env
   TELEGRAM_BOT_TOKEN=712345678:AAH...
   TELEGRAM_CHAT_ID=123456789
   ```

### 3. Test Run a Scan

To run a single scan immediately:
```bash
python main.py --once
```

To run continuous scanning (scans every 15 minutes by default):
```bash
python main.py
```

---

## 🎓 How to "Teach" the System Your Manual Forex Strategy

You teach the system by editing `strategy.py`. All indicators are pre-computed on each scan.

### Example 1: Indicator Confluence (Trend + Momentum + Candlestick)
```python
# In strategy.py:
is_uptrend = (curr['EMA_20'] > curr['EMA_50']) and (curr['Close'] > curr['EMA_200'])

if is_uptrend and curr['RSI'] < 40 and patterns.get("bullish_engulfing"):
    sl = price - (1.5 * atr)
    tp = price + (3.0 * atr)  # 1:2 Risk-Reward
    signals.append(Signal(symbol, "BUY", price, sl, tp, "Uptrend + RSI Pullback + Bullish Engulfing"))
```

### Example 2: Key Support / Resistance Bounce
```python
for sup_time, sup_val in sr.get("supports", []):
    # Price is within 10 pips of support level and forms a Pinbar / Hammer
    if abs(price - sup_val) <= 0.0010 and patterns.get("bullish_pinbar"):
        signals.append(Signal(symbol, "BUY", price, sl=sup_val - 0.0015, tp=price + 0.0040, reason="Support Zone Bounce"))
```

---

## ☁️ Running 24/7 for Free

- **Option A (Local PC)**: Keep `python main.py` running in the background or use Windows Task Scheduler / Linux Cron during market hours (Sun 5pm - Fri 5pm EST).
- **Option B (Oracle Cloud Always Free)**: Create an Oracle Cloud Free Tier account, launch an ARM Ubuntu instance (always free), git clone your code, and run with `nohup python main.py &` or `pm2`.
- **Option C (GitHub Actions)**: Setup a scheduled workflow `.github/workflows/scan.yml` that runs `python main.py --once` every hour.

---

## 📁 Repository Structure

- [config.py](file:///c:/work/TechnicalAnalysis/config.py) - Watchlist, timeframes, scan intervals, API credentials.
- [data_fetcher.py](file:///c:/work/TechnicalAnalysis/data_fetcher.py) - Market data retriever (Yahoo Finance, MT5, APIs).
- [ta_engine.py](file:///c:/work/TechnicalAnalysis/ta_engine.py) - Technical indicator formulas & pattern detection.
- [strategy.py](file:///c:/work/TechnicalAnalysis/strategy.py) - Custom trading rules engine (Where you teach your strategy).
- [notifier.py](file:///c:/work/TechnicalAnalysis/notifier.py) - Instant Telegram & Discord alert dispatcher.
- [main.py](file:///c:/work/TechnicalAnalysis/main.py) - Main loop and CLI trigger.
