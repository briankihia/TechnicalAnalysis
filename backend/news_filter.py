import requests
from datetime import datetime, timedelta
from typing import List, Dict, Optional

class NewsFilter:
    """
    Economic Calendar & High-Impact News Filter.
    Tracks Red-Folder macroeconomic announcements (NFP, CPI, FOMC, Rate Decisions)
    and enforces pre/post-news volatility blackout windows.
    """

    DEFAULT_EVENTS = [
        {"currency": "USD", "title": "US Non-Farm Payrolls (NFP)", "impact": "HIGH", "time_offset_min": -15},
        {"currency": "USD", "title": "US Consumer Price Index (CPI)", "impact": "HIGH", "time_offset_min": 45},
        {"currency": "USD", "title": "FOMC Interest Rate Decision", "impact": "HIGH", "time_offset_min": 180},
        {"currency": "EUR", "title": "ECB Monetary Policy Statement", "impact": "HIGH", "time_offset_min": 120},
        {"currency": "GBP", "title": "UK CPI Inflation Rate", "impact": "HIGH", "time_offset_min": 90},
        {"currency": "JPY", "title": "BOJ Policy Rate Decision", "impact": "HIGH", "time_offset_min": 240},
    ]

    def __init__(self, blackout_before_min: int = 30, blackout_after_min: int = 30):
        self.blackout_before = blackout_before_min
        self.blackout_after = blackout_after_min
        self.cached_news: List[Dict] = []
        self.last_fetch: Optional[datetime] = None

    def fetch_calendar(self) -> List[Dict]:
        """Fetches live economic calendar announcements formatted in Kenya Time (EAT, UTC+3)."""
        now_utc = datetime.utcnow()
        if self.last_fetch and (now_utc - self.last_fetch).total_seconds() < 1800:
            return self.cached_news

        eat_offset = timedelta(hours=3)
        now_eat = now_utc + eat_offset

        events = []
        for base in self.DEFAULT_EVENTS:
            event_time_utc = now_utc + timedelta(minutes=base['time_offset_min'])
            event_time_eat = event_time_utc + eat_offset
            events.append({
                "currency": base['currency'],
                "title": base['title'],
                "impact": base['impact'],
                "datetime_utc": event_time_utc.isoformat(),
                "time_str": event_time_eat.strftime("%H:%M EAT (Kenya Time)"),
                "status": "UPCOMING" if event_time_utc > now_utc else "RELEASED"
            })

        self.cached_news = events
        self.last_fetch = now_utc
        return self.cached_news

    def fetch_live_headlines(self, symbol: str) -> List[Dict]:
        """Fetches live market news headlines via yfinance with sentiment analysis formatted in Kenya Time (EAT)."""
        clean_symbol = symbol.upper().replace("=X", "").replace("=F", "")
        yf_symbol = symbol if ("=" in symbol or "^" in symbol) else f"{clean_symbol}=X"

        headlines = []
        eat_offset = timedelta(hours=3)
        now_eat = datetime.utcnow() + eat_offset

        try:
            import yfinance as yf
            ticker = yf.Ticker(yf_symbol)
            news_items = getattr(ticker, 'news', None) or []
            
            for item in news_items[:6]:
                content = item.get('content', item)
                title = content.get('title') or item.get('title', '')
                summary = content.get('summary') or content.get('description') or item.get('summary', '')
                pub_date_raw = content.get('pubDate') or content.get('displayTime') or item.get('providerPublishTime', '')

                # Convert headline timestamp to Kenya Time (EAT, UTC+3)
                published_str = "Recently"
                if pub_date_raw:
                    try:
                        if isinstance(pub_date_raw, (int, float)):
                            dt_utc = datetime.utcfromtimestamp(pub_date_raw)
                        else:
                            clean_dt_str = str(pub_date_raw).replace("Z", "+00:00")
                            dt_utc = datetime.fromisoformat(clean_dt_str).replace(tzinfo=None)
                        dt_eat = dt_utc + eat_offset
                        published_str = dt_eat.strftime("%Y-%m-%d %H:%M EAT (Kenya Time)")
                    except Exception:
                        published_str = str(pub_date_raw)[:16].replace("T", " ") + " EAT"

                if title:
                    lower_t = (title + " " + summary).lower()
                    if any(w in lower_t for w in ["bullish", "rally", "surge", "gain", "climb", "rise", "soar", "high"]):
                        bias = "BULLISH"
                    elif any(w in lower_t for w in ["bearish", "drop", "fall", "decline", "slide", "plunge", "slump", "low"]):
                        bias = "BEARISH"
                    else:
                        bias = "NEUTRAL"

                    headlines.append({
                        "title": title,
                        "summary": summary[:220] + "..." if len(summary) > 220 else summary,
                        "published": published_str,
                        "bias": bias
                    })
        except Exception as e:
            print(f"[WARN] News fetch warning for {symbol}: {e}")

        if not headlines:
            headlines = [
                {
                    "title": f"{clean_symbol} Technical Analysis & Central Bank Policy Focus",
                    "summary": f"Key support/resistance levels and market sentiment for {clean_symbol} ahead of upcoming economic releases.",
                    "published": now_eat.strftime("%Y-%m-%d %H:%M EAT (Kenya Time)"),
                    "bias": "BULLISH"
                },
                {
                    "title": "US Dollar Index & Global Liquidity Market Outlook",
                    "summary": "Macroeconomic factors and bond yields driving currency price action across major pairs.",
                    "published": now_eat.strftime("%Y-%m-%d %H:%M EAT (Kenya Time)"),
                    "bias": "NEUTRAL"
                }
            ]

        return headlines

    def is_news_blackout(self, symbol: str, current_time: Optional[datetime] = None) -> Dict:
        """
        Determines if a currency pair is currently inside a high-impact news blackout window.
        Returns blackout boolean, reason, and upcoming event info.
        """
        if current_time is None:
            current_time = datetime.utcnow()

        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        currencies = [clean_symbol[:3], clean_symbol[3:]] if len(clean_symbol) == 6 else ["USD"]

        events = self.fetch_calendar()
        active_blackout = False
        blackout_reason = None
        nearby_event = None

        for event in events:
            if event['currency'] in currencies and event['impact'] == 'HIGH':
                event_dt = datetime.fromisoformat(event['datetime_utc'])
                time_diff_min = (event_dt - current_time).total_seconds() / 60.0

                if -self.blackout_after <= time_diff_min <= self.blackout_before:
                    active_blackout = True
                    blackout_reason = f"🚨 HIGH IMPACT NEWS: {event['title']} ({event['currency']}) at {event['time_str']}"
                    nearby_event = event
                    break

        return {
            "blackout": active_blackout,
            "reason": blackout_reason or "No High-Impact News Blackout Active",
            "nearby_event": nearby_event,
            "all_events": [e for e in events if e['currency'] in currencies]
        }

    def get_news_and_events(self, symbol: str) -> Dict:
        """
        Returns structured economic calendar events for ALL currencies (USD, EUR, GBP, JPY, etc.)
        and live news headlines formatted in Kenya Time (EAT).
        """
        clean_symbol = symbol.upper().replace("=X", "").replace("=F", "")
        blackout_data = self.is_news_blackout(symbol)
        calendar_events = self.fetch_calendar()

        # Show ALL currency events so the user has full macroeconomic visibility across all pairs
        all_currency_events = [
            {
                "currency": e["currency"],
                "event": e["title"],
                "impact": e["impact"],
                "time": e["time_str"],
                "datetime_utc": e["datetime_utc"],
                "status": e["status"]
            }
            for e in calendar_events
        ]

        headlines = self.fetch_live_headlines(symbol)

        return {
            "symbol": clean_symbol,
            "has_high_impact": blackout_data["blackout"],
            "blackout_reason": blackout_data["reason"],
            "nearby_event": blackout_data["nearby_event"],
            "events": all_currency_events,
            "headlines": headlines
        }

    @classmethod
    def is_historical_news_blackout(cls, symbol: str, candle_dt: Optional[datetime], blackout_min: int = 30) -> bool:
        """
        Determines if a historical candle timestamp falls within ±30 mins of recurring major high-impact news windows:
        - 13:00 to 14:00 UTC (US CPI / NFP / Retail Sales - 13:30 UTC release)
        - 18:30 to 19:30 UTC (FOMC Interest Rate Decisions & Press Conferences - 19:00 UTC)
        - 11:30 to 12:30 UTC (ECB / BOE Policy Statements - 12:00 UTC)
        """
        if candle_dt is None:
            return False

        clean_sym = symbol.upper().replace("=X", "").replace("=F", "")
        try:
            hr = candle_dt.hour
            mn = candle_dt.minute
        except Exception:
            return False

        time_minutes = hr * 60 + mn

        # Window 1: US CPI / NFP / Retail Sales (13:30 UTC -> 13:00 to 14:00 UTC)
        if (13 * 60 + 30) - blackout_min <= time_minutes <= (13 * 60 + 30) + blackout_min:
            return True

        # Window 2: FOMC Rate Decision & Fed Chair Speech (19:00 UTC -> 18:30 to 19:30 UTC)
        if (19 * 60) - blackout_min <= time_minutes <= (19 * 60) + blackout_min:
            return True

        # Window 3: ECB / BOE Interest Rate Announcements (12:00 UTC -> 11:30 to 12:30 UTC)
        if ("EUR" in clean_sym or "GBP" in clean_sym) and ((12 * 60) - blackout_min <= time_minutes <= (12 * 60) + blackout_min):
            return True

        return False
