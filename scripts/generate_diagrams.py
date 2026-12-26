#!/usr/bin/env python3
"""
Generate Ninth Signal architecture diagrams as portable SVG (and a high-quality
composite PNG). Diagrams are split by concern, each <= 15 nodes, sharing one
edge-color legend.

Run:  python scripts/generate_diagrams.py
Requires: pip install diagrams pillow cairosvg (or rsvg-convert), Graphviz dot.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "diagrams"
OUT.mkdir(parents=True, exist_ok=True)

# Graphviz on Windows is not always on PATH.
if not shutil.which("dot"):
    for candidate in (r"C:\Program Files\Graphviz\bin", r"C:\Program Files (x86)\Graphviz\bin"):
        if os.path.isfile(os.path.join(candidate, "dot.exe")):
            os.environ["PATH"] = candidate + os.pathsep + os.environ.get("PATH", "")
            break

from diagrams import Cluster, Diagram, Edge, Node  # noqa: E402

# ── Consistent visual system (matches DESIGN.md) ────────────────────────────
BG = "#F7FAFC"
DARK = "#0B1823"
PANEL = "#101B28"
CYAN = "#65EFD2"
GOLD = "#F4C77B"
TEXT = "#172B3A"
MUTED = "#5B7285"

GRAPH_ATTR = {
    "dpi": "160",           # crisp native PNG for the composite board
    "bgcolor": BG,
    "pad": "0.45",
    "splines": "spline",
    "ranksep": "1.1",
    "nodesep": "0.45",
    "fontname": "Segoe UI,Helvetica Neue,Arial,sans-serif",
    "fontsize": "14",
    "labelloc": "t",
}
NODE_ATTR = {
    "fontname": "Segoe UI,Helvetica Neue,Arial,sans-serif",
    "fontsize": "11",
    "fontcolor": TEXT,
}
EDGE_ATTR = {
    "fontname": "Segoe UI,Helvetica Neue,Arial,sans-serif",
    "fontsize": "9",
    "fontcolor": MUTED,
    "penwidth": "1.6",
    "arrowsize": "0.8",
}

# 4-color edge legend used across every diagram
SOLID = "#1F4E5F"    # primary synchronous request path
ASYNC = "#7B95A7"    # polling / background / read-only
ERROR = "#C0563B"    # failure / recovery path
SECURE = "#0E8F6B"   # auth / verification / trust boundary


def box(label: str, fill: str = "#E6F4F1", border: str = CYAN, shape: str = "box"):
    """A clean rounded diagram node matching the signal-laboratory palette."""
    return Node(
        label,
        shape=shape,
        style="rounded,filled",
        fillcolor=fill,
        color=border,
        penwidth="1.8",
        fontcolor=TEXT,
        margin="0.22",
    )


def cluster(name: str, fill: str = "#EEF5F8", border: str = "#C7D9E3"):
    return Cluster(name, graph_attr={"bgcolor": fill, "color": border, "fontcolor": TEXT, "style": "rounded"})


def render(name: str, title: str, build_fn) -> Path:
    with Diagram(title, filename=str(OUT / name), outformat=["svg", "png"], show=False,
                 direction="LR", graph_attr=GRAPH_ATTR, node_attr=NODE_ATTR,
                 edge_attr=EDGE_ATTR):
        build_fn()
    path = OUT / f"{name}.svg"
    # Inline local image hrefs if any; keeps the SVG portable everywhere.
    inline_images(path)
    return path


def inline_images(path: Path) -> None:
    import base64
    import re
    text = path.read_text(encoding="utf-8")
    def repl(match):
        href = match.group(1)
        if href.startswith("data:") or href.startswith("http"):
            return match.group(0)
        file = Path(href)
        if not file.is_file():
            return match.group(0)
        mime = "image/png" if file.suffix.lower() == ".png" else "image/svg+xml"
        data = base64.b64encode(file.read_bytes()).decode("ascii")
        return f'xlink:href="data:{mime};base64,{data}"'
    path.write_text(re.sub(r'xlink:href="([^"]+)"', repl, text), encoding="utf-8")


# ── 1. System context: who touches the kiosk ────────────────────────────────
def diagram_context():
    visitors = box("Visitors\n(9 sequential)", "#E6F4F1", CYAN, "ellipse")
    crowd = box("Spectator display\n(read-only)", "#EEF5F8", ASYNC)
    operator = box("Operator\n(local console)", "#FDF3E3", GOLD, "ellipse")

    with cluster("Local kiosk machine (127.0.0.1 only, offline)"):
        ui = box("Kiosk UI\npublic/app.js")
        spec = box("Spectator UI\nread-only")
        op_ui = box("Operator UI\npublic/operator.js")
        api = box("Node HTTP API\nserver.mjs", "#DCEEF7", SOLID)

    with cluster("Persistent state"):
        db = box("SQLite WAL\npractice.sqlite / live.sqlite", "#E6F4F1", SECURE, "cylinder")
        backups = box("Backups + archive\nchecksummed", "#EEF5F8", SECURE, "cylinder")

    visitors >> Edge(color=SOLID, label="one action → puzzle") >> ui
    ui >> Edge(color=SOLID) >> api
    api >> Edge(color=SECURE, label="atomic tx") >> db
    api >> Edge(color=ASYNC, style="dashed") >> spec
    crowd << Edge(color=ASYNC, style="dashed", label="1s snapshot") << spec
    operator >> Edge(color=SECURE, label="password + CSRF") >> op_ui
    op_ui >> Edge(color=SECURE) >> api
    api >> Edge(color=ASYNC, style="dashed", label="backup / export") >> backups


# ── 2. Request flow: one contribution, end to end ───────────────────────────
def diagram_request_flow():
    with cluster("Browser (no authority)"):
        attract = box("Attract / inherited state", "#E6F4F1", CYAN)
        graph = box("Directed 4×4 graph", "#E6F4F1", CYAN)
        choice = box("Exit choice + idempotency key", "#E6F4F1", CYAN)

    with cluster("Server (owns answers, clocks, state)"):
        validation = box("Validate session,\nversion, key", "#DCEEF7", SOLID)
        engine = box("Pure engine\npuzzle(seed, slot)", "#DCEEF7", SOLID)
        tx = box("BEGIN IMMEDIATE\ntx + unique(mission,slot)", "#DCEEF7", SOLID)
        cert = box("Certificate + SHA-256\nprior / result hashes", "#E6F4F1", SECURE)
        receipt = box("Receipts table\n(duplicate retries)", "#EEF5F8", ASYNC)

    with cluster("Failure paths"):
        wrong = box("Wrong → hint / guided", "#FDF3E3", GOLD)
        stale = box("Stale / expired → 409 / 410", "#FBECE8", ERROR)

    attract >> Edge(color=SOLID, label="POST /session") >> validation
    validation >> Edge(color=SOLID) >> graph
    choice >> Edge(color=SOLID, label="POST /answer") >> validation
    validation >> Edge(color=SOLID) >> engine
    engine >> Edge(color=SOLID) >> tx
    tx >> Edge(color=SECURE, label="correct") >> cert
    cert >> Edge(color=ASYNC, style="dashed") >> receipt
    engine >> Edge(color=GOLD, label="wrong") >> wrong
    validation >> Edge(color=ERROR, style="dashed", label="conflict") >> stale


# ── 3. Data & trust boundaries: what is stored and who sees what ────────────
def diagram_data():
    with cluster("Server-only secrets"):
        seed = box("Mission seed\n(random UUID)", "#FBECE8", ERROR, "cylinder")
        pw = box("Operator password\n(local file / env)", "#FBECE8", ERROR, "cylinder")

    with cluster("SQLite tables", fill="#EEF5F8", border="#C7D9E3"):
        state = box("state\nsymbols", "#E6F4F1", SECURE, "cylinder")
        contrib = box("contributions\ncertificates", "#E6F4F1", SECURE, "cylinder")
        receipts = box("receipts\nidempotency", "#EEF5F8", ASYNC, "cylinder")
        events = box("events\naudit log", "#EEF5F8", ASYNC, "cylinder")
        archive = box("archive\ncompleted", "#EEF5F8", ASYNC, "cylinder")

    with cluster("Public surfaces (no seed, no session details)"):
        public = box("GET /api/state\ncsrf + version + symbols", "#DCEEF7", SOLID)
        spectator = box("GET /api/spectator\naggregate progress", "#DCEEF7", SOLID)

    with cluster("Operator / offline verifier"):
        export = box("Export JSON\n(seed + certificates)", "#FDF3E3", GOLD)
        verify = box("scripts/verify.mjs\nrecompute from seed", "#E6F4F1", SECURE)

    seed >> Edge(color=ERROR, style="dashed", label="never public") >> state
    seed >> Edge(color=SECURE, style="dashed", label="recompute") >> verify
    pw >> Edge(color=SECURE) >> export
    state >> Edge(color=SOLID) >> public
    state >> Edge(color=ASYNC, style="dashed") >> spectator
    contrib >> Edge(color=SECURE) >> verify
    receipts >> Edge(color=ASYNC, style="dashed") >> export
    events >> Edge(color=ASYNC, style="dashed") >> export
    archive >> Edge(color=ASYNC, style="dashed") >> export
    export >> Edge(color=SECURE) >> verify


# ── 4. Operations / recovery lifecycle ─────────────────────────────────────
def diagram_operations():
    running = box("Running\n(WAL + FULL)", "#E6F4F1", CYAN, "ellipse")
    pause = box("Paused\nwrites blocked,\nexpiry clock frozen", "#FDF3E3", GOLD)
    backup = box("Checksummed backup\nintegrity_check", "#E6F4F1", SECURE, "cylinder")
    recovery = box("Recovery\n503 RECOVERY\nno silent reset", "#FBECE8", ERROR)
    restore = box("Restore\nvalidate checksum +\ncertificate chain", "#E6F4F1", SECURE)
    prev = box("Previous DB retained\n.prev-*.sqlite", "#EEF5F8", ASYNC, "cylinder")
    new_event = box("New event\nconfirmation required\narchive previous", "#DCEEF7", SOLID)

    running >> Edge(color=GOLD, label="pause") >> pause
    pause >> Edge(color=SOLID, label="resume") >> running
    running >> Edge(color=ASYNC, style="dashed", label="backup API") >> backup
    backup >> Edge(color=SECURE, label="corrupt / unknown version") >> recovery
    recovery >> Edge(color=SECURE, label="restore (paused)") >> restore
    restore >> Edge(color=ASYNC, style="dashed", label="keeps") >> prev
    restore >> Edge(color=SECURE, label="validated") >> pause
    pause >> Edge(color=SOLID, label="new event") >> new_event
    new_event >> Edge(color=SOLID) >> running


DIAGRAMS = [
    ("01-system-context", "Ninth Signal | 1. System Context", diagram_context),
    ("02-request-flow", "Ninth Signal | 2. Contribution Request Flow", diagram_request_flow),
    ("03-data-trust", "Ninth Signal | 3. Data & Trust Boundaries", diagram_data),
    ("04-operations-recovery", "Ninth Signal | 4. Operations & Recovery", diagram_operations),
]


def build_composite(svgs: list[Path]) -> Path:
    """Render a professional landscape 2x2 board from the four native PNG panels."""
    from PIL import Image, ImageDraw, ImageFont

    images = []
    for svg in svgs:
        png = OUT / f"{svg.stem}.png"
        images.append((svg.stem, Image.open(png).convert("RGB")))

    # Scale typography to canvas size so it stays legible at any panel width.
    unit = max(1.0, (2 * max(img.width for _, img in images) + 144) / 3000.0)
    margin = int(48 * unit)
    gap = int(44 * unit)
    header_h = int(240 * unit)
    footer_h = int(110 * unit)
    cell_w = max(img.width for _, img in images)
    cell_h = max(img.height for _, img in images) + int(80 * unit)  # caption above panel
    w = 2 * cell_w + 3 * margin
    h = header_h + 2 * cell_h + gap + footer_h
    canvas = Image.new("RGB", (w, h), "#080E17")
    draw = ImageDraw.Draw(canvas)

    def font(size, bold=False):
        name = "seguisb.ttf" if bold else "segoeui.ttf"
        path = os.path.join(os.environ.get("WINDIR", r"C:\Windows"), "Fonts", name)
        if os.path.isfile(path):
            return ImageFont.truetype(path, int(size * unit))
        return ImageFont.load_default()

    title_font = font(42, True)
    sub_font = font(20)
    cap_font = font(22, True)
    foot_font = font(15)

    draw.text((margin, int(26 * unit)), "NINTH SIGNAL", fill="#F0F6F8", font=title_font)
    draw.text((margin, int(96 * unit)), "Offline kiosk architecture  ·  9 verifiable contributions  ·  19,683 → 1", fill="#65EFD2", font=sub_font)
    draw.line([(margin, int(155 * unit)), (w - margin, int(155 * unit))], fill="#293B4B", width=max(2, int(2 * unit)))

    labels = {
        "01-system-context": "1  SYSTEM CONTEXT",
        "02-request-flow": "2  CONTRIBUTION REQUEST FLOW",
        "03-data-trust": "3  DATA & TRUST BOUNDARIES",
        "04-operations-recovery": "4  OPERATIONS & RECOVERY",
    }
    for idx, (stem, img) in enumerate(images):
        col, row = idx % 2, idx // 2
        x = margin + col * (cell_w + margin)
        y = header_h + row * (cell_h + gap)
        cap_y = y + int(6 * unit)
        draw.text((x, cap_y), labels.get(stem, stem), fill="#65EFD2", font=cap_font)
        py = y + int(52 * unit)
        draw.rounded_rectangle([x - int(6 * unit), py - int(6 * unit),
                               x + img.width + int(6 * unit), py + img.height + int(6 * unit)],
                              radius=int(12 * unit), fill="#101B28", outline="#293B4B", width=max(2, int(2 * unit)))
        canvas.paste(img, (x, py))

    draw.line([(margin, h - footer_h + int(6 * unit)), (w - margin, h - footer_h + int(6 * unit))],
              fill="#293B4B", width=max(2, int(2 * unit)))
    draw.text((margin, h - footer_h + int(24 * unit)),
              "Edge legend:  #1F4E5F primary request   ·   #7B95A7 polling / async   ·   #0E8F6B auth / verification   ·   #C0563B failure / recovery",
              fill="#A0B2C3", font=foot_font)

    out = OUT / "ninth-signal-architecture-board.png"
    canvas.save(out, optimize=True)
    return out


def main():
    svgs = [render(name, title, fn) for name, title, fn in DIAGRAMS]
    for path in svgs:
        print("SVG:", path)
    board = build_composite(svgs)
    if board:
        print("Composite PNG:", board)


if __name__ == "__main__":
    main()
