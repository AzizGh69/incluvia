"""Limits repeated attempts. Kept in the memory of one process: enough for the demo.

With several API processes, each one counts alone. A shared store would be needed then.
"""

import time
from collections import defaultdict


class AttemptLimiter:
    def __init__(self, max_attempts: int, window_seconds: int):
        self.max_attempts = max_attempts
        self.window = window_seconds
        self._attempts: dict[str, list[float]] = defaultdict(list)

    def _recent(self, key: str) -> list[float]:
        recent = [moment for moment in self._attempts[key] if moment > time.monotonic() - self.window]
        if recent:
            self._attempts[key] = recent
        else:
            self._attempts.pop(key, None)
        return recent

    def is_blocked(self, key: str) -> bool:
        return len(self._recent(key)) >= self.max_attempts

    def add(self, key: str) -> None:
        self._recent(key)
        self._attempts[key].append(time.monotonic())

    def clear(self, key: str) -> None:
        self._attempts.pop(key, None)

    def reset(self) -> None:
        self._attempts.clear()
