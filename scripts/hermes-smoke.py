"""Load the built plugin into a real Hermes with a throwaway home, and call its tools the way Hermes does.

Usage: <hermes>/venv/bin/python -B scripts/hermes-smoke.py <hermes folder>
Run scripts/build-plugin.sh first. Reads the Hermes code, and writes only to a temporary folder.
"""

import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

hermes = Path(sys.argv[1]).resolve()
project = Path(__file__).resolve().parent.parent
home = Path(tempfile.mkdtemp(prefix="textcn-hermes-"))
shutil.copytree(project / "dist/hermes/textcn", home / "plugins/textcn")
(home / "config.yaml").write_text("plugins:\n  enabled:\n    - textcn\n")
os.environ.update(HERMES_HOME=str(home), HOME=str(home))
os.environ.pop("HERMES_ENABLE_PROJECT_PLUGINS", None)
os.chdir(home)
sys.dont_write_bytecode = True
sys.path.insert(0, str(hermes))

try:
    from hermes_cli.plugins import discover_plugins, get_plugin_manager
    from model_tools import get_tool_definitions, handle_function_call

    discover_plugins()
    loaded = get_plugin_manager()._plugins["textcn"]
    assert loaded.enabled and not loaded.error, loaded.error
    offered = {t["function"]["name"] for t in get_tool_definitions(enabled_toolsets=["textcn"], quiet_mode=True, skip_tool_search_assembly=True)}
    assert offered == {"textcn_render", "textcn_workout_tracker", "textcn_schema"}, offered
    assert "textcn:textcn" in get_plugin_manager()._plugin_skills

    # Arguments arrive as JSON text from the model, so parse them the same way.
    call = lambda name, text: json.loads(handle_function_call(name, json.loads(text), task_id="smoke"))
    props = json.loads((project / "examples/recipes/workout-tracker.json").read_text())["props"]
    workout = call("textcn_workout_tracker", json.dumps({**props, "preset": "dashboard"}))
    assert len(workout["messages"]) == 1, workout
    for part in ("69  sessions reported", "65  distinct workout days", "These differ by 4", "September 2026", "December 2026", "48,312.5", "Milestones"):
        assert part in workout["messages"][0], part
    ident = call("textcn_render", '{"blocks":[{"component":"spec","props":{"rows":[{"label":"ID","value":123456789012345678}]}}]}')
    assert "123456789012345678" in ident["messages"][0], ident
    assert "rank" == call("textcn_schema", '{"component":"rank"}')["name"]
    refused = call("textcn_render", '{"blocks":[{"component":"rank","props":{"items":[{"label":"a","value":"x"}]}}]}')
    assert "must be a number" in refused["error"], refused
    for name, text in (
        ("textcn_render", '{"mode":null,"blocks":[{"component":"meter","props":{"value":0.5}}]}'),
        ("textcn_render", '{"mode":["terminal"],"blocks":[{"component":"meter","props":{"value":0.5}}]}'),
        ("textcn_render", '{"preset":["uwu"],"blocks":[{"component":"meter","props":{"value":0.5}}]}'),
        ("textcn_schema", '{"component":"rank","preset":"uwu"}'),
    ):
        assert "error" in call(name, text), text
    print(workout["messages"][0])
    print("\nok: loaded by Hermes, 3 tools offered, workout drawn in one call, large ID exact, bad input refused")
finally:
    os.chdir("/")
    shutil.rmtree(home)
