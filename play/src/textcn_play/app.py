"""The playground screen: components on the left, the message in the middle, its data on the right."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import subprocess
from pathlib import Path

from rich.style import Style
from textual import events, on, work
from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.containers import Horizontal, ItemGrid, Vertical, VerticalScroll
from textual.content import Content
from textual.reactive import reactive
from textual.screen import ModalScreen
from textual.theme import Theme
from textual.widgets import Footer, Input, OptionList, Static, TextArea
from textual.widgets.option_list import Option
from textual.widgets.text_area import TextAreaTheme

from .engine import Engine
from .numbers import between, shuffled

GROUPS = {
    "Blocks": [
        "agents", "overnight", "pull-request", "status", "crawl", "benchmark", "stock", "today", "trip", "budget", "release",
        "machine", "decide", "workout-tracker",
    ],
    "New": [
        "panels", "flame", "day", "overlap", "ridge", "big", "columns", "quadrant", "treemap", "sequence", "candles", "spread",
        "branches", "track", "qr",
    ],
    "Compare numbers": ["rank", "bars", "slope", "bullet", "stack", "waffle", "meter", "score", "funnel", "waterfall"],
    "Over time": ["plot", "spark", "heatmap", "activity", "uptime", "cells"],
    "Dates": ["timeline", "gantt", "calendar", "timer", "countdown"],
    "Tables and facts": ["table", "sheet", "compare", "matrix", "spec", "stat", "kpi", "invoice"],
    "Work and choices": ["check", "board", "steps", "flow", "tree", "decision", "changelog", "diff"],
    "Code": ["terminal", "annotate", "endpoint", "env", "keys"],
    "Words": ["callout", "quote", "faq", "chat", "frame"],
}
APPS = {"whatsapp": "WhatsApp", "telegram": "Telegram", "discord": "Discord", "terminal": "Terminal"}
LOOKS: dict[str, dict] = {
    "normal": {},
    "light": {"theme": "light"},
    "playful": {"theme": "playful"},
    "minimal": {"preset": "minimal"},
    "dashboard": {"preset": "dashboard"},
    "dense": {"preset": "dense"},
    "uwu": {"preset": "uwu"},
    "accessible": {"preset": "accessible"},
}
YOURS = "your file"
TOUR_SECONDS = 3

THEME = Theme(
    name="textcn", dark=True, primary="#1f42d0", secondary="#8caaff", accent="#8caaff", foreground="#ededed",
    background="#000000", surface="#0a0a0a", panel="#161616", error="#ff6467", warning="#f5b95c", success="#7bd88f",
    variables={"footer-key-foreground": "#8caaff", "footer-description-foreground": "#c4c4c4", "footer-background": "#161616"},
)
CODE = TextAreaTheme(
    name="textcn", base_style=Style(color="#ededed", bgcolor="#0a0a0a"),
    gutter_style=Style(color="#8a8a8a", bgcolor="#0a0a0a"), cursor_style=Style(color="#000000", bgcolor="#ededed"),
    cursor_line_style=Style(bgcolor="#161616"), cursor_line_gutter_style=Style(color="#ededed", bgcolor="#161616"),
    selection_style=Style(bgcolor="#1f42d0"), bracket_matching_style=Style(bgcolor="#3a3a3a"),
    syntax_styles={
        "json.label": Style(color="#8caaff"), "string": Style(color="#ededed"), "number": Style(color="#f5b95c"),
        "boolean": Style(color="#f5b95c"), "json.null": Style(color="#f5b95c"), "json.error": Style(color="#ff6467"),
    },
)


def copy_text(app: App, text: str) -> None:
    for command, needs in ((["wl-copy"], "WAYLAND_DISPLAY"), (["xclip", "-selection", "clipboard"], "DISPLAY")):
        if os.environ.get(needs) and shutil.which(command[0]):
            quiet = {"stdout": subprocess.DEVNULL, "stderr": subprocess.DEVNULL}
            if subprocess.run(command, input=text.encode(), check=False, **quiet).returncode == 0:
                return
    app.copy_to_clipboard(text)


class Components(OptionList):
    BINDINGS = [
        Binding("left", "app.wider(-1)", "Width", key_display="← →"),
        Binding("right", "app.wider(1)", show=False),
        Binding("shift+left", "app.wider(-8)", show=False),
        Binding("shift+right", "app.wider(8)", show=False),
    ]


class Editor(TextArea):
    BINDINGS = [Binding("escape", "app.browse", "Back to the list")]


class Search(Input):
    BINDINGS = [
        Binding("escape", "app.clear_search", "Clear"),
        Binding("down,enter", "app.browse", "To the list", key_display="↓"),
    ]


class Message(Static):
    """One message as the app shows it."""

    def show(self, text: str, width: int) -> None:
        self.styles.width = width + 4
        self.update(Content(text))


class Grip(Static):
    """Drag it to change the width."""

    def on_mouse_down(self, event: events.MouseDown) -> None:
        self.capture_mouse()
        self.start = (event.screen_x, self.app.width)

    def on_mouse_move(self, event: events.MouseMove) -> None:
        if self.app.mouse_captured is self:
            x, width = self.start
            self.app.set_width(width + event.screen_x - x, glide=False)

    def on_mouse_up(self) -> None:
        self.release_mouse()


class Tile(Vertical):
    """One look among all of them."""

    def __init__(self, look: str) -> None:
        super().__init__()
        self.look = look

    def compose(self) -> ComposeResult:
        yield Static(self.look.capitalize(), classes="name", markup=False)
        yield Message(markup=False)

    def on_click(self) -> None:
        self.app.gallery = False
        self.app.look = self.look


class Help(ModalScreen):
    BINDINGS = [Binding("escape,question_mark,q", "dismiss", "Close")]
    ROWS = [
        ("↑ ↓", "Choose a component"), ("/", "Search by name or by what it does"),
        ("1 2 3 4", "WhatsApp, Telegram, Discord, Terminal"), ("← →", "Narrower or wider. With Shift, by 8"),
        ("l  L", "Next or previous look"), ("g", "All eight looks at once. Click one to use it"),
        ("a", "ASCII characters only"), ("w", "Simpler wording"), ("", ""),
        ("e", "Edit the data. Escape goes back"), ("r", "New numbers"), ("x", "Back to the example data"),
        ("d", "Show or hide the data"), ("", ""),
        ("y", "Copy the message, ready to send"), ("c", "Copy the data"), ("t", "Tour: a new component every 3 seconds"),
        ("q", "Quit"),
    ]

    def compose(self) -> ComposeResult:
        keys = "\n".join(f"[b $secondary]{k:<9}[/]{text}" for k, text in self.ROWS)
        yield Static(f"[b]Keys[/b]\n\n{keys}\n\nYou can also drag the ↔ beside the message.", id="help")

    def on_click(self) -> None:
        self.dismiss()


class Play(App):
    ENABLE_COMMAND_PALETTE = False
    CSS_PATH = "play.tcss"
    TITLE = "textcn"
    BINDINGS = [
        Binding("slash", "search", "Search", key_display="/"),
        Binding("1", "mode('whatsapp')", "App", key_display="1-4"),
        Binding("2", "mode('telegram')", show=False),
        Binding("3", "mode('discord')", show=False),
        Binding("4", "mode('terminal')", show=False),
        Binding("l", "next_look(1)", "Look"),
        Binding("L", "next_look(-1)", show=False),
        Binding("g", "gallery", "All looks"),
        Binding("r", "shuffle", "New numbers"),
        Binding("e", "edit", "Edit"),
        Binding("y", "copy", "Copy"),
        Binding("t", "tour", "Tour"),
        Binding("question_mark", "help", "Keys", key_display="?"),
        Binding("q", "quit", "Quit"),
        Binding("a", "ascii", show=False),
        Binding("w", "plain", show=False),
        Binding("x", "reset", show=False),
        Binding("d", "data", show=False),
        Binding("c", "copy_data", show=False),
        Binding("escape", "clear_search", show=False),
    ]

    mode = reactive("whatsapp", init=False)
    look = reactive("normal", init=False)
    ascii = reactive(False, init=False)
    plain = reactive(False, init=False)
    gallery = reactive(False, init=False)
    glide = reactive(28.0, init=False)
    mix = reactive(1.0, init=False)

    def __init__(self, file: Path | None = None) -> None:
        super().__init__()
        self.file = file
        self.engine = Engine()
        self.items: dict[str, dict] = {}
        self.sources: dict[str, str] = {}
        self.widths: dict[str, int] = {}
        self.limits = (12, 200)
        self.name_ = ""
        self.move: tuple[object, object] | None = None
        self.messages: list[str] = []
        self.dirty = asyncio.Event()
        self.touring = None
        self.data_choice: bool | None = None

    @property
    def width(self) -> int:
        return round(self.glide)

    # Layout

    def compose(self) -> ComposeResult:
        with Horizontal(id="body"):
            with Vertical(id="side"):
                yield Search(placeholder="Search", id="search")
                yield Components(id="list")
            with Vertical(id="main"):
                yield Static(id="title")
                yield Static(id="tools")
                with VerticalScroll(id="canvas", can_focus=False):
                    with Horizontal(id="single"):
                        yield Vertical(id="messages")
                        yield Grip("↔", id="grip")
                    yield ItemGrid(*(Tile(look) for look in LOOKS), id="gallery")
                yield Static(id="status", markup=False)
            with Vertical(id="data"):
                yield Static("Data", classes="name")
                yield Editor.code_editor(language="json", id="editor", show_line_numbers=False, soft_wrap=True, tab_behavior="focus")
        yield Footer()

    async def on_mount(self) -> None:
        self.register_theme(THEME)
        self.theme = "textcn"
        editor = self.query_one(Editor)
        editor.register_theme(CODE)
        editor.theme = "textcn"
        about = await self.engine.catalog()
        self.items = {i["name"]: i for i in about["items"]}
        self.widths, self.limits = about["widths"], (about["min"], about["max"])
        if self.file:
            self.items[YOURS] = {"name": YOURS, "about": str(self.file), "source": self.file.read_text()}
        self.sources = {name: i["source"] for name, i in self.items.items()}
        self.fill("")
        self.query_one(Components).focus()
        # Blocks show their parts side by side in a terminal message, so start there when it fits.
        if self.size.width >= 118:
            self.action_mode("terminal")
        self.pump()

    async def on_unmount(self) -> None:
        await self.engine.close()

    def on_resize(self) -> None:
        self.place_data()
        if self.name_:
            self.redraw()

    def place_data(self) -> None:
        room = self.size.width >= 164  # a terminal message of 72 columns still fits beside it
        self.query_one("#data").display = room if self.data_choice is None else self.data_choice

    def fill(self, query: str) -> None:
        """List the components that match, under their group."""
        words = query.lower().split()
        options: list[Option] = []
        groups = ({"Yours": [YOURS]} if self.file else {}) | GROUPS
        for group, names in groups.items():
            hits = [n for n in names if all(w in f"{n} {group} {self.items[n]['about']}".lower() for w in words)]
            if hits:
                options += [Option("", disabled=True)] if options else []
                options += [Option(Content.styled(group, "bold $foreground"), disabled=True), *(Option(f"  {n}", id=n) for n in hits)]
        view = self.query_one(Components)
        view.clear_options()
        view.add_options(options or [Option("Nothing found", disabled=True)])
        ids = [o.id for o in options]
        if any(ids):
            view.highlighted = ids.index(self.name_) if self.name_ in ids else next(i for i, n in enumerate(ids) if n)

    # Drawing

    def options(self, look: str) -> dict:
        extra = {"charset": "ascii"} if self.ascii else {}
        return {"mode": self.mode, "width": self.width, **LOOKS[look], **extra, **({"plain": True} if self.plain else {})}

    @work(exclusive=True, group="pump")
    async def pump(self) -> None:
        """Draw the newest state. States that were replaced while drawing are skipped."""
        while True:
            await self.dirty.wait()
            self.dirty.clear()
            await self.draw_now()

    async def draw_now(self) -> None:
        if not self.name_:
            return
        source = self.sources[self.name_]
        if self.move and self.mix < 1:
            source = json.dumps(between(*self.move, self.mix))
        width, gallery = self.width, self.gallery
        looks = list(LOOKS) if gallery else [self.look]
        try:
            results = await self.engine.draw(source, [self.options(look) for look in looks])
        except (OSError, RuntimeError) as e:
            results = [{"error": str(e)}]
        self.draw_tools()
        status = self.query_one("#status")
        error = next((r["error"] for r in results if "error" in r), None)
        status.set_class(error is not None, "error")
        self.query_one("#canvas").set_class(error is not None, "stale")
        if error:
            status.update(error)
            return
        if gallery:
            self.query_one("#gallery", ItemGrid).min_column_width = width + 6
            for tile, result in zip(self.query(Tile), results):
                tile.query_one(Message).show("\n\n".join(result["seen"]), width)
            status.update(f"{len(LOOKS)} looks at {width} columns. Click one to use it")
            return
        self.messages, seen = results[0]["messages"], results[0]["seen"]
        box = self.query_one("#messages")
        shown = list(box.query(Message))
        for extra in shown[len(seen):]:
            extra.remove()
        if len(shown) < len(seen):
            new = [Message(markup=False) for _ in seen[len(shown):]]
            await box.mount(*new)
            shown += new
        for view, text in zip(shown, seen):
            view.show(text, width)
        lines, sent = sum(len(s.splitlines()) for s in seen), sum(map(len, self.messages))
        count = "1 message" if len(seen) == 1 else f"{len(seen)} messages"
        status.update(f"{width} columns   {lines} lines   {count}   {sent:,} characters")

    def draw_tools(self) -> None:
        def pick(value: str, label: str, on_: bool, action: str) -> str:
            return f"[@click={action}]{f'[b $foreground on $primary] {label} [/]' if on_ else f' {label} '}[/]"

        apps = "".join(pick(m, label, m == self.mode, f"app.mode('{m}')") for m, label in APPS.items())
        looks = "".join(pick(n, n.capitalize(), n == self.look and not self.gallery, f"app.look('{n}')") for n in LOOKS)
        gap = "\n\n" if self.size.height >= 36 else "\n"
        self.query_one("#tools", Static).update(
            f"[$text-muted]App    [/]{apps}{gap}"
            f"[$text-muted]Look   [/]{looks}{gap}"
            f"[$text-muted]Width  [/][@click=app.narrower()] ◂ [/]{self.width}[@click=app.wider(1)] ▸ [/]"
            f"  {pick('', 'ASCII', self.ascii, 'app.ascii()')} {pick('', 'Simple words', self.plain, 'app.plain()')}"
        )

    def redraw(self) -> None:
        self.dirty.set()

    def watch_look(self) -> None:
        self.redraw()

    def watch_ascii(self) -> None:
        self.redraw()

    def watch_plain(self) -> None:
        self.redraw()

    def watch_glide(self, old: float, new: float) -> None:
        if round(old) != round(new):
            self.redraw()

    def watch_mix(self) -> None:
        self.redraw()

    def watch_mode(self, old: str, new: str) -> None:
        self.screen.remove_class(old).add_class(new)
        self.redraw()

    def watch_gallery(self, on_: bool) -> None:
        self.query_one("#single").display = not on_
        self.query_one("#gallery").display = on_
        self.query_one("#canvas").scroll_home(animate=False)
        self.redraw()

    # Choosing

    @on(OptionList.OptionHighlighted, "#list")
    def choose(self, event: OptionList.OptionHighlighted) -> None:
        name = event.option.id
        if name and name != self.name_:
            self.name_ = name
            self.move = None
            self.load(self.sources[name])
            about = self.items[name]["about"]
            self.query_one("#title", Static).update(Content.assemble((name, "bold $foreground"), "   ", (about, "$text-muted")))
            self.query_one("#canvas").scroll_home(animate=False)
            self.redraw()

    def load(self, source: str) -> None:
        editor = self.query_one(Editor)
        if editor.text != source:
            editor.load_text(source)

    @on(TextArea.Changed, "#editor")
    def edited(self, event: TextArea.Changed) -> None:
        if self.name_ and event.text_area.text != self.sources[self.name_]:
            self.sources[self.name_] = event.text_area.text
            self.move = None
            self.redraw()

    @on(Input.Changed, "#search")
    def searched(self, event: Input.Changed) -> None:
        if self.items:
            self.fill(event.value)

    def set_width(self, width: int, glide: bool = True) -> None:
        width = max(self.limits[0], min(self.limits[1], width))
        if glide:
            self.animate("glide", float(width), duration=0.35, easing="out_cubic")
        else:
            self.glide = float(width)

    # Actions

    def action_mode(self, mode: str) -> None:
        self.mode = mode
        self.set_width(self.widths[mode])

    def action_look(self, look: str) -> None:
        self.gallery = False
        self.look = look

    def action_next_look(self, step: int) -> None:
        names = list(LOOKS)
        self.action_look(names[(names.index(self.look) + step) % len(names)])

    def action_wider(self, by: int) -> None:
        self.set_width(self.width + by, glide=abs(by) > 1)

    def action_narrower(self) -> None:
        self.action_wider(-1)

    def action_gallery(self) -> None:
        self.gallery = not self.gallery

    def action_ascii(self) -> None:
        self.ascii = not self.ascii

    def action_plain(self) -> None:
        self.plain = not self.plain

    def action_shuffle(self) -> None:
        old = self.sources[self.name_]
        new = shuffled(old)
        if new is None:
            self.notify("This one has no numbers to change")
            return
        self.move = (json.loads(old), json.loads(new))
        self.sources[self.name_] = new
        self.load(new)
        self.mix = 0.0
        self.animate("mix", 1.0, duration=0.5, easing="out_cubic")

    def action_reset(self) -> None:
        self.move = None
        self.sources[self.name_] = self.items[self.name_]["source"]
        self.load(self.sources[self.name_])
        self.redraw()

    def action_data(self) -> None:
        self.data_choice = not self.query_one("#data").display
        self.place_data()

    def action_edit(self) -> None:
        self.data_choice = True
        self.place_data()
        self.query_one(Editor).focus()

    def action_search(self) -> None:
        self.query_one(Search).focus()

    def action_clear_search(self) -> None:
        self.query_one(Search).value = ""
        self.action_browse()

    def action_browse(self) -> None:
        self.query_one(Components).focus()

    def action_copy(self) -> None:
        copy_text(self, "\n\n".join(self.messages))
        self.notify("Message copied" if len(self.messages) == 1 else f"{len(self.messages)} messages copied")

    def action_copy_data(self) -> None:
        copy_text(self, self.sources[self.name_])
        self.notify("Data copied")

    def action_tour(self) -> None:
        if self.touring:
            self.touring.stop()
            self.touring = None
            self.notify("Tour stopped")
        else:
            self.touring = self.set_interval(TOUR_SECONDS, self.query_one(Components).action_cursor_down)
            self.notify("Tour started. Press t to stop")

    def action_help(self) -> None:
        self.push_screen(Help())


def main() -> None:
    parser = argparse.ArgumentParser(prog="textcn play", description="Try every textcn component in the terminal.")
    parser.add_argument("file", nargs="?", type=Path, help="a JSON file for textcn render, to open beside the examples")
    file = parser.parse_args().file
    if file and not file.is_file():
        parser.error(f"{file} is not a file")
    if not shutil.which("node"):
        parser.error("Node.js is not on the PATH")
    Play(file).run()
