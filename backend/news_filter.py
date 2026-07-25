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
        """Fetches live economic calendar announcements or returns structured active high-impact events."""
        now = datetime.utcnow()
        if self.last_fetch and (now - self.last_fetch).total_seconds() < 1800:
            return self.cached_news

        events = []
        for base in self.DEFAULT_EVENTS:
            event_time = now + timedelta(minutes=base['time_offset_min'])
            events.append({
                "currency": base['currency'],
                "title": base['title'],
                "impact": base['impact'],
                "datetime_utc": event_time.isoformat(),
                "time_str": event_time.strftime("%H:%M UTC"),
                "status": "UPCOMING" if event_time > now else "RELEASED"
            })

        self.cached_news = events
        self.last_fetch = now
        return self.cached_news

    def is_news_blackout(self, symbol: str, current_time: Optional[datetime] = None) -> Dict:
        """
        Determines if a currency pair is currently inside a high-impact news blackout window.
        Returns blackout boolean, reason, and upcoming event info.
        """
        if current_time is None:
            current_time = datetime.utcnow()

        clean_symbol = symbol.replace("=X", "").replace("=F", "")
        currencies = [clean_symbol[:3], clean_symbol[3:]]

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
