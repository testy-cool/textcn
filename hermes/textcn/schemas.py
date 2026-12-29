"""Tool schemas the model sees. schemas.json is written by scripts/build-examples.js from the library."""

import json
from pathlib import Path

_DATA = json.loads((Path(__file__).parent / "schemas.json").read_text(encoding="utf-8"))

COMPONENTS = _DATA["components"]
OPTIONS = _DATA["options"]
_SEND = " Returns messages: send each one unchanged, with its ``` lines."

RENDER = {
    "name": "textcn_render",
    "description": (
        "Draw figures as plain text for a chat message: tables, bars, charts, calendars, timelines, checklists. "
        "All blocks go into one message. Call textcn_schema first for the props of a component you have not used."
        + _SEND
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "blocks": {
                "type": "array",
                "minItems": 1,
                "maxItems": 20,
                "items": {
                    "type": "object",
                    "properties": {
                        "component": {"type": "string", "enum": COMPONENTS},
                        "props": {"type": "object", "description": "Data of the component, as in textcn_schema"},
                    },
                    "required": ["component", "props"],
                    "additionalProperties": False,
                },
            },
            **OPTIONS,
        },
        "required": ["blocks"],
        "additionalProperties": False,
    },
}

_WORKOUT = _DATA["recipes"]["workout-tracker"]
WORKOUT = {
    "name": "textcn_workout_tracker",
    "description": _WORKOUT["description"] + " One call draws everything." + _SEND,
    "parameters": {
        "type": "object",
        "properties": {**_WORKOUT["schema"]["properties"], **OPTIONS},
        "required": _WORKOUT["schema"]["required"],
        "additionalProperties": False,
    },
}

SCHEMA = {
    "name": "textcn_schema",
    "description": "Fields and example props of one textcn component, to fill in for textcn_render.",
    "parameters": {
        "type": "object",
        "properties": {"component": {"type": "string", "enum": COMPONENTS}},
        "required": ["component"],
        "additionalProperties": False,
    },
}
