"""Easing curves and animated values. Everything is a function of time in seconds."""
import math
from collections.abc import Callable, Sequence
from typing import Any

Curve = Callable[[float], Any]


def phase(t: float, start: float, duration: float) -> float:
    """0 before `start`, 1 after `start + duration`, linear in between."""
    return max(0.0, min(1.0, (t - start) / duration))


def in_out(p: float) -> float:
    return 4 * p ** 3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def out_cubic(p: float) -> float:
    return 1 - (1 - p) ** 3


def out_back(p: float, s: float = 1.4) -> float:
    return 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2


FALL = 0.42  # seconds an object needs to come down


def drop(t: float, land: float, height: float = 4.2) -> float:
    """Height above rest for an object that lands at `land`, then settles with one small bounce."""
    if t < land:
        return height * (1 - phase(t, land - FALL, FALL) ** 2)
    q = phase(t, land, 0.26)
    return 0.16 * height / 4.2 * math.sin(math.pi * q) if q < 1 else 0.0


class Channel:
    """One animated value: `fn(t)` drives `owner.path`, or `owner.path[index]` when index >= 0."""

    def __init__(self, owner: Any, path: str, index: int, fn: Curve) -> None:
        self.owner, self.path, self.index, self.fn = owner, path, index, fn

    def _set(self, value: Any) -> None:
        if self.index < 0:
            setattr(self.owner, self.path, value)
        else:
            getattr(self.owner, self.path)[self.index] = value

    def apply(self, t: float) -> None:
        self._set(self.fn(t))

    def bake(self, frames: Sequence[int], fps: int) -> None:
        """Keyframe the value, skipping frames where nothing changes."""
        values = [self.fn(f / fps) for f in frames]
        last = len(values) - 1
        for i, f in enumerate(frames):
            if i in (0, last) or values[i] != values[i - 1] or values[i] != values[i + 1]:
                self._set(values[i])
                self.owner.keyframe_insert(self.path, index=self.index, frame=f)
