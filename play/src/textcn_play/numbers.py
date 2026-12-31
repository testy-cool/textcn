"""New numbers for an example, so that its chart has something to show."""

from __future__ import annotations

import copy
import json
import random

# Fields that hold a quantity. Dates, days, ids and goals stay as they are.
QUANTITIES = {"value", "values", "data", "count", "complete", "from", "to", "volume", "cpu", "times", "used", "added", "removed"}


def _number(v: object) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _places(v: float) -> int:
    return len(repr(v).partition(".")[2]) if isinstance(v, float) else 0


def _new(v: float, top: float | None) -> float:
    if v in (0, 1) and isinstance(v, int) and top is None:
        return random.randint(0, 1) if v == 0 else random.randint(1, 3)
    out = v * random.uniform(0.35, 1.65)
    if top is not None:
        out = min(out, top)
    return round(out, _places(v)) if isinstance(v, float) else round(out)


def _walk(node: object, key: str = "", top: float | None = None) -> object:
    if isinstance(node, dict):
        limit = next((node[k] for k in ("max", "total") if _number(node.get(k))), None)
        limit = 100 if "cpu" in node else limit
        out = {}
        for k, v in node.items():
            fraction = isinstance(v, float) and 0 <= v <= 1
            out[k] = _walk(v, k, limit if limit is not None else 1 if fraction else None)
        if any(_number(node.get(k)) and node[k] != out[k] for k in QUANTITIES & node.keys()):
            out.pop("display", None)  # it spelled out the old number
        return out
    if isinstance(node, list):
        return [_walk(v, key, top) for v in node]
    if key in ("x", "y") and _number(node):  # a place on a scale from 0 to 10
        return round(random.uniform(0, 10), 1)
    if key == "complete" and _number(node):  # a share, also when the example says 0 or 1
        return round(random.random(), 2)
    return _new(node, top) if key in QUANTITIES and _number(node) else node


def _whole(node: dict) -> None:
    parts = node.get("children") or []
    for part in parts:
        _whole(part)
    if parts:
        node["value"] = sum(p["value"] for p in parts)


def shuffled(source: str) -> str | None:
    """The same document with other quantities, or None when it has none."""
    try:
        old = json.loads(source)
    except ValueError:
        return None
    new = _walk(copy.deepcopy(old))
    if isinstance(new, dict) and isinstance(props := new.get("props"), dict):
        if new.get("component") == "funnel":  # each step keeps fewer than the one before
            counts = sorted((s["value"] for s in props["steps"]), reverse=True)
            for step, n in zip(props["steps"], counts):
                step["value"] = n
        if new.get("component") == "waterfall":  # the last bar is the sum of the others
            *steps, last = props["items"]
            last["value"] = sum(s["value"] for s in steps)
        if new.get("component") == "flame":  # a whole is at least the sum of its parts
            _whole(props)
        if "candles" in props:  # each day opens where the last one closed
            price = props["candles"][0]["open"]
            for day in props["candles"]:
                close = max(1, price + random.randint(-7, 8))
                day.update(open=price, close=close, high=max(price, close) + random.randint(0, 4), low=max(0, min(price, close) - random.randint(0, 4)))
                price = close
    return None if new == old else json.dumps(new, indent=2, ensure_ascii=False) + "\n"


def between(old: object, new: object, t: float) -> object:
    """A document part of the way from old to new."""
    if isinstance(old, dict) and isinstance(new, dict):
        out = {k: between(old.get(k, v), v, t) for k, v in new.items()}
        if out.get("component") == "flame":  # rounding each part can push them past their whole
            _whole(out["props"])
        return out
    if isinstance(old, list) and isinstance(new, list) and len(old) == len(new):
        return [between(a, b, t) for a, b in zip(old, new)]
    if _number(old) and _number(new) and old != new:
        v = old + (new - old) * t
        return round(v) if isinstance(new, int) else round(v, max(_places(old), _places(new)))
    return new
