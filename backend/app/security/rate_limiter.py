from collections import defaultdict, deque
from datetime import datetime, timezone
import time
from typing import Deque, Dict, Tuple
from fastapi import HTTPException
from app.config import get_settings


class UserRateLimiter:
    def __init__(self) -> None:
        self._minute_windows: Dict[str, Deque[float]] = defaultdict(deque)
        self._daily_counts: Dict[Tuple[str, str], int] = defaultdict(int)

    def check_and_consume(self, user_id: str, consume_daily_scan: bool = True) -> None:
        settings = get_settings()
        now = time.time()
        window = self._minute_windows[user_id]

        while window and (now - window[0]) > 60.0:
            window.popleft()

        if len(window) >= settings.rate_limit_per_minute:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit exceeded ({settings.rate_limit_per_minute} requests/minute). Please wait and retry.",
            )
        window.append(now)

        if consume_daily_scan:
            today_key = datetime.now(timezone.utc).strftime("%Y-%m-%d")
            bucket = (user_id, today_key)
            if self._daily_counts[bucket] >= settings.daily_scan_limit:
                raise HTTPException(
                    status_code=429,
                    detail=f"Daily AI scan limit ({settings.daily_scan_limit}/day) reached to protect free-tier quota.",
                )
            self._daily_counts[bucket] += 1


rate_limiter = UserRateLimiter()
