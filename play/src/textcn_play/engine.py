"""Draws with the real textcn, through one Node process that stays open."""

from __future__ import annotations

import asyncio
import json
import shutil
from pathlib import Path

BRIDGE = Path(__file__).resolve().parents[2] / "bridge.js"


class Engine:
    def __init__(self) -> None:
        self._process: asyncio.subprocess.Process | None = None
        self._turn = asyncio.Lock()

    async def _ask(self, request: dict) -> dict:
        async with self._turn:
            if self._process is None or self._process.returncode is not None:
                self._process = await asyncio.create_subprocess_exec(
                    shutil.which("node") or "node", str(BRIDGE),
                    stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.DEVNULL, limit=2**24,
                )
            self._process.stdin.write(json.dumps(request).encode() + b"\n")
            await self._process.stdin.drain()
            line = await self._process.stdout.readline()
            if not line:
                raise RuntimeError("textcn stopped answering")
            return json.loads(line)

    async def catalog(self) -> dict:
        return await self._ask({})

    async def draw(self, source: str, variants: list[dict]) -> list[dict]:
        """One result for each set of options: `messages` and `seen`, or `error`."""
        return (await self._ask({"source": source, "variants": variants}))["results"]

    async def close(self) -> None:
        if self._process and self._process.returncode is None:
            self._process.stdin.close()
            await self._process.wait()
