"""Tool handlers. Each passes JSON to render.js, the only program this plugin can start, and returns its JSON.

The model controls the JSON on standard input and nothing else: not the command, its arguments, its
environment or any path. Node's permission model limits render.js to reading this plugin's own files.
"""

import json
import math
import shutil
import subprocess
from pathlib import Path

from . import schemas

_DIR = Path(__file__).resolve().parent
_MAX_INPUT = 200_000  # bytes of JSON
_TIMEOUT = 15  # seconds
_READABLE = sorted({_DIR, *((_DIR / name).resolve() for name in ("engine", "examples"))})


class _BadInput(ValueError):
    pass


def available() -> bool:
    return shutil.which("node") is not None


def _check_numbers(value, path):
    """Hermes has parsed the JSON already. Refuse a number that parsing may have rounded."""
    if isinstance(value, float):
        if not math.isfinite(value):
            raise _BadInput(f"{path} must be a finite number")
        digits = repr(value).lower().split("e")[0].lstrip("-").replace(".", "").strip("0")
        if len(digits) > 15:
            raise _BadInput(
                f"{path} has more than 15 digits and may have been rounded on the way here. "
                "Use fewer digits, or pass text where the field allows it. "
                "For endpoint, pass the whole request or response as one JSON string"
            )
    elif isinstance(value, dict):
        for key, item in value.items():
            _check_numbers(item, f"{path}.{key}")
    elif isinstance(value, list):
        for index, item in enumerate(value):
            _check_numbers(item, f"{path}[{index}]")


def _run(request) -> str:
    try:
        _check_numbers(request.get("document"), "input")
        data = json.dumps(request, allow_nan=False).encode("utf-8")
        if len(data) > _MAX_INPUT:
            raise _BadInput(f"The input has {len(data)} bytes, the limit is {_MAX_INPUT}")
        node = shutil.which("node")
        if node is None:
            raise _BadInput("textcn needs Node.js 22.13 or newer on the PATH of Hermes")
        done = subprocess.run(
            [node, "--permission", *(f"--allow-fs-read={p}" for p in _READABLE),
             "--max-old-space-size=256", str(_DIR / "render.js")],
            input=data, capture_output=True, timeout=_TIMEOUT, cwd=_DIR, env={}, check=False,
        )
        answer = json.loads(done.stdout) if done.returncode == 0 else None
        if not isinstance(answer, dict):
            return json.dumps({"error": "textcn stopped before it finished. Draw less data"})
        return json.dumps(answer, ensure_ascii=False)
    except _BadInput as error:
        return json.dumps({"error": str(error)})
    except subprocess.TimeoutExpired:
        return json.dumps({"error": f"textcn took longer than {_TIMEOUT} seconds. Draw less data"})
    except (OSError, TypeError, ValueError, RecursionError):
        return json.dumps({"error": "textcn could not read this input or start Node.js"})


def _split(args, tool):
    """Drawing options, and the rest of the arguments. Unknown names are refused."""
    known = tool["parameters"]["properties"]
    if not isinstance(args, dict):
        raise _BadInput("The arguments must be an object")
    for key in args:
        if key not in known:
            raise _BadInput(f'Unknown field "{key}". Known: {", ".join(known)}')
    options = {k: v for k, v in args.items() if k in schemas.OPTIONS}
    return options, {k: v for k, v in args.items() if k not in schemas.OPTIONS}


def render(args, **kwargs) -> str:
    try:
        options, rest = _split(args, schemas.RENDER)
    except _BadInput as error:
        return json.dumps({"error": str(error)})
    blocks = rest.get("blocks")
    if not isinstance(blocks, list) or not 1 <= len(blocks) <= 20:
        return json.dumps({"error": "blocks must be a list of 1 to 20 items"})
    for index, block in enumerate(blocks):
        if not isinstance(block, dict) or set(block) != {"component", "props"}:
            return json.dumps({"error": f"blocks[{index}] needs component and props, and nothing else"})
        if block["component"] not in schemas.COMPONENTS:
            return json.dumps({"error": f'blocks[{index}].component must be one of: {", ".join(schemas.COMPONENTS)}'})
        if not isinstance(block["props"], dict):
            return json.dumps({"error": f"blocks[{index}].props must be an object"})
    return _run({"action": "render", "document": {"blocks": blocks, "options": options, "combine": True}})


def workout_tracker(args, **kwargs) -> str:
    try:
        options, props = _split(args, schemas.WORKOUT)
    except _BadInput as error:
        return json.dumps({"error": str(error)})
    return _run({"action": "render", "document": {"recipe": "workout-tracker", "props": props, "options": options}})


def schema(args, **kwargs) -> str:
    try:
        _, rest = _split(args, schemas.SCHEMA)
    except _BadInput as error:
        return json.dumps({"error": str(error)})
    name = rest.get("component")
    if name not in schemas.COMPONENTS:
        return json.dumps({"error": f'component must be one of: {", ".join(schemas.COMPONENTS)}'})
    return _run({"action": "schema", "name": name})
