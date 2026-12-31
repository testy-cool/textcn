import json
import random

import pytest
from textual.widgets import OptionList, Static, TextArea

from textcn_play import app as play
from textcn_play.app import GROUPS, LOOKS, YOURS, Grip, Message, Play, Tile
from textcn_play.engine import Engine
from textcn_play.numbers import between, shuffled

WAIT = 0.6


def shown(app: Play) -> str:
    return "\n".join(str(m.render()) for m in app.query("#messages Message"))


def status(app: Play) -> str:
    return str(app.query_one("#status", Static).render())


async def start(pilot, name: str) -> Play:
    app = pilot.app
    await pilot.pause(WAIT)
    view = app.query_one(OptionList)
    view.highlighted = view.get_option_index(name)
    if app.mode == "terminal":
        await pilot.press("1")
    await pilot.pause(WAIT)
    return app


@pytest.fixture
async def engine():
    e = Engine()
    yield e
    await e.close()


async def test_every_component_is_in_one_group(engine):
    names = [i["name"] for i in (await engine.catalog())["items"]]
    listed = [n for group in GROUPS.values() for n in group]
    assert sorted(listed) == sorted(names)


async def test_every_component_draws_in_every_look_and_app(engine):
    about = await engine.catalog()
    assert {p for look in LOOKS.values() for p in look.values()} | {"quiet"} == {*about["presets"], *about["themes"]}
    for item in about["items"]:
        variants = [{"mode": m, "width": w, **look} for m, w in about["widths"].items() for look in LOOKS.values()]
        for result in await engine.draw(item["source"], variants):
            assert result.get("seen"), (item["name"], result)


async def test_new_numbers_always_draw(engine):
    random.seed(7)
    changed = 0
    for item in (await engine.catalog())["items"]:
        for _ in range(6):
            new = shuffled(item["source"])
            if new is None:
                continue
            changed += 1
            steps = [new] + [json.dumps(between(json.loads(item["source"]), json.loads(new), t)) for t in (0, 0.3, 0.7)]
            for source in steps:
                (result,) = await engine.draw(source, [{"mode": "whatsapp", "width": 28}])
                assert "error" not in result, (item["name"], result, source)
    assert changed > 80


async def test_app_width_and_look():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        assert "/docs" in shown(app) and status(app).startswith("28 columns")
        await pilot.press("4")
        await pilot.pause(WAIT)
        assert app.width == 72 and status(app).startswith("72 columns") and "```" not in shown(app)
        await pilot.press("left", "left", "shift+left")
        await pilot.pause(WAIT)
        assert app.width == 62
        await pilot.press("l")
        await pilot.pause(WAIT)
        assert app.look == "light" and "━" in shown(app)
        await pilot.press("a")
        await pilot.pause(WAIT)
        assert shown(app).isascii()


async def test_edit_shows_the_problem_and_reset_repairs_it():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        editor = app.query_one(TextArea)
        editor.text = editor.text.replace("/docs", "/start")
        await pilot.pause(WAIT)
        assert "/start" in shown(app)
        editor.text = editor.text.replace('"value": 12400', '"value": "many"')
        await pilot.pause(WAIT)
        assert "rank.items[0].value must be a number" in status(app) and "/start" in shown(app)
        await pilot.press("x")
        await pilot.pause(WAIT)
        assert "/docs" in shown(app) and status(app).startswith("28 columns")


async def test_edits_survive_a_visit_to_another_component():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        editor = app.query_one(TextArea)
        editor.text = editor.text.replace("/docs", "/start")
        await start(pilot, "meter")
        assert "/start" not in shown(app)
        await start(pilot, "rank")
        assert "/start" in shown(app)


async def test_new_numbers_reach_the_editor():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        before = shown(app)
        await pilot.press("r")
        await pilot.pause(1)
        value = json.loads(app.query_one(TextArea).text)["props"]["items"][0]["value"]
        assert value != 12400 and f"{value:,}" in shown(app) and shown(app) != before


async def test_gallery_click_picks_a_look():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        await pilot.press("g")
        await pilot.pause(WAIT)
        texts = [str(t.query_one(Message).render()) for t in app.query(Tile)]
        assert len(texts) == 8 and all("/docs" in t for t in texts)
        await pilot.click(app.query(Tile)[3].query_one(Message))
        await pilot.pause(WAIT)
        assert app.look == "minimal" and not app.gallery and "■" not in shown(app)


async def test_drag_changes_the_width():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        await pilot.mouse_down(Grip)
        x, y = app.query_one(Grip).region.center
        await pilot.hover(offset=(int(x) + 10, int(y)))
        await pilot.mouse_up(offset=(int(x) + 10, int(y)))
        await pilot.pause(WAIT)
        assert 36 <= app.width <= 40 and status(app).startswith(f"{app.width} columns")


async def test_search_and_escape():
    async with Play().run_test(size=(170, 44)) as pilot:
        app = pilot.app
        await pilot.pause(WAIT)
        await pilot.press("slash", *"gantt")
        await pilot.pause(WAIT)
        view = app.query_one(OptionList)
        assert app.name_ == "gantt" and [o.id for o in view.options if o.id] == ["gantt"]
        await pilot.press("enter", "escape")
        await pilot.pause(WAIT)
        assert len([o for o in view.options if o.id]) == 76 and app.name_ == "gantt" and app.focused is view


async def test_copy_has_the_fence(monkeypatch):
    copied = []
    monkeypatch.setattr(play, "copy_text", lambda _, text: copied.append(text))
    async with Play().run_test(size=(170, 44)) as pilot:
        await start(pilot, "rank")
        await pilot.press("y", "c")
        assert copied[0].startswith("```\n") and copied[0].endswith("\n```") and json.loads(copied[1])["component"] == "rank"


async def test_own_file_comes_first_and_is_not_changed(tmp_path):
    file = tmp_path / "mine.json"
    file.write_text('{"blocks": [{"component": "meter", "props": {"value": 0.5}}, {"component": "quote", "props": {"body": "hi"}}]}')
    before = file.read_text()
    async with Play(file).run_test(size=(100, 30)) as pilot:
        await pilot.pause(WAIT)
        app = pilot.app
        assert app.name_ == YOURS and "2 messages" in status(app) and "50%" in shown(app)
        await pilot.press("r")
        await pilot.pause(WAIT)
    assert file.read_text() == before


async def test_tour_moves_on(monkeypatch):
    monkeypatch.setattr(play, "TOUR_SECONDS", 0.2)
    async with Play().run_test(size=(170, 44)) as pilot:
        app = await start(pilot, "rank")
        await pilot.press("t")
        await pilot.pause(0.5)
        assert app.name_ in GROUPS["Compare numbers"][1:]
        await pilot.press("t")


async def test_starts_with_a_block_side_by_side_when_there_is_room():
    async with Play().run_test(size=(170, 44)) as pilot:
        await pilot.pause(1)
        assert pilot.app.mode == "terminal" and pilot.app.name_ == "agents" and "╮ ╭" in shown(pilot.app)
    async with Play().run_test(size=(100, 30)) as pilot:
        await pilot.pause(1)
        assert pilot.app.mode == "whatsapp" and "╭" not in shown(pilot.app)
