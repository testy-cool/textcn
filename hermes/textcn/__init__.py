"""textcn for Hermes: draws figures as plain text. Nothing is sent, stored or looked up."""

from pathlib import Path

from . import schemas, tools


def register(ctx):
    for schema, handler in (
        (schemas.RENDER, tools.render),
        (schemas.WORKOUT, tools.workout_tracker),
        (schemas.SCHEMA, tools.schema),
    ):
        ctx.register_tool(
            name=schema["name"], toolset="textcn", schema=schema, handler=handler,
            check_fn=tools.available, description=schema["description"],
        )
    skill = Path(__file__).parent / "skills" / "textcn" / "SKILL.md"
    ctx.register_skill("textcn", skill, description="Choose and draw a text figure for a chat message")
