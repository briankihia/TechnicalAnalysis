from datetime import datetime
from typing import Dict, Optional

class SessionFilter:
    """
    Institutional Trading Session & Kill Zone Filter.
    Classifies UTC timestamps into London Kill Zone, New York Kill Zone, Asian Session, or Low-Volume Dead Zone.
    """

    # UTC Hour Boundaries
    SESSIONS = {
        "LONDON_KILL_ZONE": {"start": 7, "end": 10, "label": "🇬🇧 London Open Kill Zone", "quality": "HIGH_LIQUIDITY"},
        "NEW_YORK_KILL_ZONE": {"start": 12, "end": 16, "label": "🇺🇸 New York Open / London Overlap", "quality": "HIGH_LIQUIDITY"},
        "ASIAN_SESSION": {"start": 0, "end": 6, "label": "🌏 Asian Range Session", "quality": "RANGE_BOUND"},
        "DEAD_ZONE": {"start": 17, "end": 23, "label": "🌙 Late US / Rollover Dead Zone", "quality": "LOW_LIQUIDITY"}
    }

    @classmethod
    def get_current_session(cls, current_time: Optional[datetime] = None) -> Dict:
        """Determines active trading session, kill zone status, and liquidity rating for a given UTC timestamp."""
        if current_time is None:
            current_time = datetime.utcnow()

        hour = current_time.hour
        time_str = current_time.strftime("%H:%M UTC")

        if 7 <= hour < 10:
            sess_key = "LONDON_KILL_ZONE"
        elif 12 <= hour < 16:
            sess_key = "NEW_YORK_KILL_ZONE"
        elif 0 <= hour < 7:
            sess_key = "ASIAN_SESSION"
        else:
            sess_key = "DEAD_ZONE"

        sess_info = cls.SESSIONS[sess_key]
        is_kill_zone = sess_key in ["LONDON_KILL_ZONE", "NEW_YORK_KILL_ZONE"]

        return {
            "session_key": sess_key,
            "session_name": sess_info["label"],
            "quality": sess_info["quality"],
            "is_kill_zone": is_kill_zone,
            "current_time_utc": time_str,
            "description": "🔥 Optimal Institutional Volatility & Spreads" if is_kill_zone else "⚠️ Non-Session / Reduced Liquidity"
        }
