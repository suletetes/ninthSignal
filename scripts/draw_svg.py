#!/usr/bin/env python3
"""
Hand-authored SVG architecture diagrams for Ninth Signal.

Every node uses a custom-drawn vector icon (not a generic box), in the project's
dark signal-laboratory palette. Outputs standalone portable SVGs + a high-DPI
thumbnail PNG rendered directly from SVG via cairosvg.

Run: python scripts/draw_svg.py
"""
from __future__ import annotations

import os
from pathlib import Path

os.environ["PATH"] = r"C:\Program Files\Graphviz\bin" + os.pathsep + os.environ.get("PATH", "")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "diagrams"
OUT.mkdir(parents=True, exist_ok=True)

# ── Palette (DESIGN.md) ──────────────────────────────────────────────────────
BG = "#080E17"
PANEL = "#101B28"
PANEL2 = "#142331"
LINE = "#293B4B"
TEXT = "#F0F6F8"
MUTED = "#A0B2C3"
CYAN = "#65EFD2"
GOLD = "#F4C77B"
CORAL = "#FF9C9C"
BLUE = "#55D9F4"

SOLID = CYAN
ASYNC = BLUE
SECURE = GOLD
ERROR = CORAL

FONT = "Segoe UI,Helvetica Neue,Arial,sans-serif"
MONO = "Consolas,SFMono-Regular,Menlo,monospace"


def esc(s: str) -> str:
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


# ── Custom vector icons (viewBox 0 0 48 48) ─────────────────────────────────
def icon(name: str, color: str = CYAN) -> str:
    icons = {
        # 4x4 directed signal lattice
        "network": f'''
          <g stroke="{color}" stroke-width="2" fill="none" stroke-linecap="round">
            <path d="M8 12h10M18 12v10M28 12h10M18 22h10M28 22v10M8 32h10M18 32v8M28 32h10"/>
            <path d="M14 9l4 3-4 3M18 18l3 4-3 4M34 19l4 3-4 3M24 28l4 3-4 3" stroke-width="1.6"/>
          </g>
          <g fill="{color}">
            <circle cx="8" cy="12" r="3"/><circle cx="18" cy="12" r="2.5"/>
            <circle cx="28" cy="12" r="2.5"/><circle cx="38" cy="12" r="3"/>
            <circle cx="18" cy="22" r="2.5"/><circle cx="28" cy="22" r="2.5"/>
            <circle cx="8" cy="32" r="3"/><circle cx="18" cy="32" r="2.5"/>
            <circle cx="28" cy="32" r="2.5"/><circle cx="38" cy="32" r="3"/>
            <circle cx="18" cy="40" r="2.5"/>
          </g>''',
        # browser / kiosk window
        "browser": f'''
          <rect x="5" y="8" width="38" height="31" rx="4" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M5 16h38" stroke="{color}" stroke-width="1.8"/>
          <circle cx="11" cy="12" r="1.6" fill="{color}"/><circle cx="16" cy="12" r="1.6" fill="{color}" opacity=".6"/>
          <circle cx="21" cy="12" r="1.6" fill="{color}" opacity=".3"/>
          <path d="M14 24h20M14 30h13" stroke="{color}" stroke-width="2" stroke-linecap="round" opacity=".85"/>''',
        # spectator screen / eye
        "eye": f'''
          <path d="M5 24c6-9 13-13 19-13s13 4 19 13c-6 9-13 13-19 13S11 33 5 24Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="24" cy="24" r="6" fill="none" stroke="{color}" stroke-width="2"/>
          <circle cx="24" cy="24" r="2.5" fill="{color}"/>''',
        # operator terminal / sliders
        "terminal": f'''
          <rect x="5" y="7" width="38" height="34" rx="4" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M12 17l5 5-5 5M21 28h12" stroke="{color}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>''',
        # server / API core
        "server": f'''
          <rect x="7" y="7" width="34" height="12" rx="3" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="7" y="22" width="34" height="12" rx="3" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="7" y="37" width="34" height="5" rx="2" fill="#0B1823" stroke="{color}" stroke-width="1.6"/>
          <circle cx="13" cy="13" r="1.8" fill="{color}"/><circle cx="13" cy="28" r="1.8" fill="{color}"/>
          <path d="M20 13h16M20 28h16" stroke="{color}" stroke-width="1.8" opacity=".7"/>''',
        # database cylinder
        "database": f'''
          <ellipse cx="24" cy="11" rx="15" ry="5.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 11v26c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5V11" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 18c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5M9 26c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5" fill="none" stroke="{color}" stroke-width="1.6" opacity=".7"/>''',
        # hash / certificate
        "certificate": f'''
          <path d="M11 6h20l7 7v27a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M31 6v7h7" fill="none" stroke="{color}" stroke-width="2"/>
          <path d="M15 20h4v3h-4zM23 20h4v3h-4zM15 26h4v3h-4zM23 26h4v3h-4zM15 32h12" stroke="{color}" stroke-width="1.8" fill="none"/>
          <circle cx="35" cy="34" r="4" fill="{color}" opacity=".2" stroke="{color}" stroke-width="1.6"/>
          <path d="M33 34l1.5 1.5L37 32" fill="none" stroke="{color}" stroke-width="1.6"/>''',
        # shield / lock
        "shield": f'''
          <path d="M24 5l15 6v12c0 10-6.5 16-15 20-8.5-4-15-10-15-20V11l15-6Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="17" y="22" width="14" height="11" rx="2" fill="none" stroke="{color}" stroke-width="2"/>
          <path d="M20 22v-4a4 4 0 0 1 8 0v4" fill="none" stroke="{color}" stroke-width="2"/>''',
        # key (seed / secret)
        "key": f'''
          <circle cx="16" cy="16" r="8" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="16" cy="16" r="2.5" fill="{color}"/>
          <path d="M22 22l14 14M30 30l4-4M34 34l4-4" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>''',
        # archive / backup cylinder + check
        "backup": f'''
          <ellipse cx="21" cy="12" rx="13" ry="4.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M8 12v24c0 2.5 5.8 4.5 13 4.5s13-2 13-4.5V12" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="35" cy="34" r="9" fill="#101B28" stroke="{color}" stroke-width="2"/>
          <path d="M31 34l2.8 2.8L39 31" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>''',
        # visitors / people
        "people": f'''
          <circle cx="17" cy="15" r="5.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M7 38c0-6 4.5-10 10-10s10 4 10 10" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="33" cy="17" r="4.5" fill="#0B1823" stroke="{color}" stroke-width="2" opacity=".8"/>
          <path d="M27 38c0-5 3-8 6-8s6 3 6 8" fill="#0B1823" stroke="{color}" stroke-width="2" opacity=".8"/>''',
        # user / operator
        "user": f'''
          <circle cx="24" cy="15" r="7" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 41c0-8 6.7-13 15-13s15 5 15 13" fill="#0B1823" stroke="{color}" stroke-width="2"/>''',
        # check / verify
        "verify": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M15 24l6 6 12-13" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>''',
        # warning / recovery
        "warning": f'''
          <path d="M24 6L44 40H4L24 6Z" fill="#0B1823" stroke="{color}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M24 18v11M24 34v1.5" stroke="{color}" stroke-width="3" stroke-linecap="round"/>''',
        # clock / expiry
        "clock": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M24 13v11l8 5" fill="none" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>''',
        # file / export
        "file": f'''
          <path d="M12 5h16l9 9v27a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M28 5v9h9M16 24h15M16 30h15M16 36h9" stroke="{color}" stroke-width="1.8" fill="none"/>''',
        # pause / play
        "pause": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="17" y="16" width="4.5" height="16" rx="1" fill="{color}"/>
          <rect x="26.5" y="16" width="4.5" height="16" rx="1" fill="{color}"/>''',
    }
    return icons.get(name, icons["server"])


def node(x: float, y: float, icon_name: str, title: str, subtitle: str = "",
         color: str = CYAN, w: float = 196, h: float = 104) -> str:
    """Card with custom vector icon, title and optional monospace subtitle."""
    cx, cy = x + 36, y + h / 2 - 6
    title_y = y + h / 2 - 10 if subtitle else y + h / 2 + 6
    return f'''
    <g class="node">
      <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{PANEL2}" stroke="{color}" stroke-opacity=".75" stroke-width="1.6"/>
      <rect x="{x}" y="{y}" width="4" height="{h}" rx="2" fill="{color}"/>
      <g transform="translate({cx-24},{cy-24}) scale(1)">{icon(icon_name, color)}</g>
      <text x="{x+70}" y="{title_y}" fill="{TEXT}" font-family="{FONT}" font-size="15" font-weight="600">{esc(title)}</text>
      {f'<text x="{x+70}" y="{title_y+20}" fill="{MUTED}" font-family="{MONO}" font-size="11">{esc(subtitle)}</text>' if subtitle else ''}
    </g>'''


def zone(x: float, y: float, w: float, h: float, label: str, color: str = LINE) -> str:
    return f'''
    <g class="zone">
      <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{PANEL}" fill-opacity=".62" stroke="{color}" stroke-width="1.4" stroke-dasharray="6 5"/>
      <text x="{x+18}" y="{y+26}" fill="{color}" font-family="{MONO}" font-size="11" letter-spacing="1.6">{esc(label.upper())}</text>
    </g>'''


def edge(d: str, color: str = SOLID, label: str = "", label_x: float = 0,
         label_y: float = 0, dashed: bool = False, arrow: bool = True) -> str:
    dash = ' stroke-dasharray="6 5"' if dashed else ""
    marker = ' marker-end="url(#arrow)"' if arrow else ""
    return f'''
    <g class="edge">
      <path d="{d}" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round"{dash}{marker}/>
      {f'<text x="{label_x}" y="{label_y}" fill="{color}" font-family="{MONO}" font-size="11" text-anchor="middle">{esc(label)}</text>' if label else ''}
    </g>'''


def svg_wrap(title: str, eyebrow: str, width: int, height: int, body: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{esc(title)}">
  <defs>
    <radialGradient id="glow" cx="18%" cy="18%" r="70%">
      <stop offset="0%" stop-color="#132C36"/><stop offset="100%" stop-color="{BG}"/>
    </radialGradient>
    <linearGradient id="bar" x1="0" x2="1">
      <stop offset="0%" stop-color="{CYAN}"/><stop offset="100%" stop-color="{BLUE}"/>
    </linearGradient>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 1L9 5L0 9z" fill="{CYAN}"/>
    </marker>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="{LINE}" stroke-opacity=".28" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="{width}" height="{height}" fill="url(#glow)"/>
  <rect width="{width}" height="{height}" fill="url(#grid)"/>
  <rect x="0" y="0" width="{width}" height="4" fill="url(#bar)"/>
  <text x="48" y="56" fill="{CYAN}" font-family="{MONO}" font-size="12" letter-spacing="2.5">{esc(eyebrow)}</text>
  <text x="48" y="96" fill="{TEXT}" font-family="{FONT}" font-size="30" font-weight="700">{esc(title)}</text>
  <line x1="48" y1="118" x2="{width-48}" y2="118" stroke="{LINE}" stroke-width="1.2"/>
  {body}
  <text x="48" y="{height-28}" fill="{MUTED}" font-family="{MONO}" font-size="11" letter-spacing="1">NINTH SIGNAL  ·  OFFLINE KIOSK ARCHITECTURE  ·  19,683 → 1</text>
</svg>'''


# ── 1. System context ────────────────────────────────────────────────────────
def diagram_context() -> str:
    W, H = 1440, 760
    b = [
        zone(40, 150, 1360, 480, "Local kiosk machine  ·  127.0.0.1 only  ·  zero network requests", CYAN),
        zone(360, 200, 660, 330, "Browser layer", LINE),
        zone(1060, 200, 290, 390, "Persistent state", GOLD),
        node(70, 240, "people", "Visitors", "9 sequential", CYAN, 220, 110),
        node(70, 420, "user", "Operator", "local password", GOLD, 220, 110),
        node(400, 260, "browser", "Kiosk UI", "public/app.js", CYAN, 190, 105),
        node(400, 410, "terminal", "Operator UI", "public/operator.js", GOLD, 190, 105),
        node(650, 330, "server", "Node HTTP API", "server.mjs", BLUE, 210, 115),
        node(885, 235, "eye", "Spectator UI", "read-only", ASYNC, 180, 100),
        node(1090, 260, "database", "SQLite WAL", "practice / live", GOLD, 225, 105),
        node(1090, 420, "backup", "Backups", "checksummed", GOLD, 225, 105),
        edge("M290 295 H390", CYAN, "one action", 340, 282),
        edge("M290 475 H390", GOLD, "login + CSRF", 340, 462, dashed=True),
        edge("M590 312 H640", CYAN),
        edge("M590 462 H640", GOLD, "", dashed=True),
        edge("M860 360 C920 250 950 230 975 240", ASYNC, "1s snapshot", 945, 205, dashed=True),
        edge("M860 350 C960 150 1030 210 1085 290", CYAN, "atomic tx", 990, 175),
        edge("M860 420 C960 480 1010 490 1080 470", GOLD, "backup / export", 970, 515, dashed=True),
        edge("M1200 365 V410", GOLD, "", dashed=True),
    ]
    return svg_wrap("System Context", "01 / WHO TOUCHES THE KIOSK", W, H, "\n".join(b))


# ── 2. Contribution request flow ─────────────────────────────────────────────
def diagram_flow() -> str:
    W, H = 1440, 760
    b = [
        zone(40, 150, 330, 480, "Browser  ·  no authority", CYAN),
        zone(410, 150, 700, 480, "Server  ·  owns answers, clocks, state", BLUE),
        zone(1150, 150, 250, 480, "Failure paths", CORAL),
        node(70, 215, "network", "Attract + graph", "inherited state", CYAN, 270, 105),
        node(70, 395, "certificate", "Choice + key", "idempotency UUID", CYAN, 270, 105),
        node(450, 195, "shield", "Validate", "session · version · key", BLUE, 220, 100),
        node(450, 345, "network", "Pure engine", "puzzle(seed, slot)", BLUE, 220, 100),
        node(720, 195, "server", "BEGIN IMMEDIATE", "unique(mission,slot)", BLUE, 230, 100),
        node(720, 345, "certificate", "Certificate", "SHA-256 prior/result", CYAN, 230, 100),
        node(720, 495, "database", "Receipts", "duplicate replays", ASYNC, 230, 100),
        node(1180, 230, "clock", "Wrong answer", "hint → guided", GOLD, 190, 100),
        node(1180, 420, "warning", "Stale / expired", "409 / 410", CORAL, 190, 100),
        edge("M340 265 H440", CYAN, "POST /session", 390, 250),
        edge("M340 445 C385 445 395 245 440 245", CYAN, "POST /answer", 390, 360),
        edge("M670 245 H710", BLUE),
        edge("M560 445 C610 445 650 395 710 395", BLUE, "trace", 635, 435),
        edge("M835 295 V335", CYAN, "correct", 875, 318),
        edge("M950 395 V485", ASYNC, "store", 985, 445, dashed=True),
        edge("M670 205 C820 135 1050 180 1170 265", GOLD, "wrong", 1050, 145, dashed=True),
        edge("M670 295 C800 480 1000 550 1170 470", CORAL, "conflict", 1020, 560, dashed=True),
    ]
    return svg_wrap("Contribution Request Flow", "02 / ONE ACCEPTED CLUE, END TO END", W, H, "\n".join(b))


# ── 3. Data & trust boundaries ───────────────────────────────────────────────
def diagram_data() -> str:
    W, H = 1440, 760
    b = [
        zone(40, 150, 310, 480, "Server-only secrets", CORAL),
        zone(390, 150, 390, 480, "SQLite tables", GOLD),
        zone(820, 150, 300, 480, "Public surfaces", BLUE),
        zone(1160, 150, 240, 480, "Operator / offline", CYAN),
        node(75, 230, "key", "Mission seed", "random UUID", CORAL, 240, 105),
        node(75, 420, "key", "Operator password", "local file / env", CORAL, 240, 105),
        node(430, 200, "database", "state", "accepted symbols", GOLD, 310, 88),
        node(430, 305, "database", "contributions", "certificates", GOLD, 310, 88),
        node(430, 410, "database", "receipts · events", "idempotency · audit", ASYNC, 310, 88),
        node(430, 515, "database", "archive", "completed missions", ASYNC, 310, 88),
        node(855, 245, "browser", "GET /api/state", "csrf + version", BLUE, 230, 100),
        node(855, 430, "eye", "GET /api/spectator", "aggregate only", BLUE, 230, 100),
        node(1185, 245, "file", "Export JSON", "seed + certs", GOLD, 190, 100),
        node(1185, 430, "verify", "verify.mjs", "recompute offline", CYAN, 190, 100),
        edge("M315 282 H408", CORAL, "never public", 362, 268, dashed=True, arrow=False),
        edge("M740 245 H845", BLUE),
        edge("M740 470 C790 470 800 480 845 480", ASYNC, "", dashed=True),
        edge("M315 470 C330 660 1000 680 1180 480", CYAN, "recompute from seed", 780, 695, dashed=True),
        edge("M740 350 C900 350 1040 350 1175 285", GOLD, "export", 1030, 325, dashed=True),
        edge("M1280 345 V420", CYAN),
    ]
    return svg_wrap("Data & Trust Boundaries", "03 / WHAT IS STORED AND WHO SEES WHAT", W, H, "\n".join(b))


# ── 4. Operations & recovery ─────────────────────────────────────────────────
def diagram_ops() -> str:
    W, H = 1440, 760
    b = [
        zone(40, 150, 1360, 480, "Operator lifecycle  ·  fail closed, never silent reset", LINE),
        node(80, 330, "verify", "Running", "WAL + FULL", CYAN, 200, 110),
        node(360, 220, "pause", "Paused", "clock frozen", GOLD, 200, 110),
        node(360, 450, "backup", "Backup", "integrity_check", CYAN, 200, 110),
        node(700, 220, "warning", "Recovery", "503 · no reset", CORAL, 200, 110),
        node(700, 450, "shield", "Restore", "validate chain", CYAN, 200, 110),
        node(1040, 220, "backup", "Previous DB", ".prev-*.sqlite", ASYNC, 200, 110),
        node(1040, 450, "server", "New event", "archive + confirm", BLUE, 200, 110),
        edge("M190 440 C240 300 280 250 350 275", GOLD, "pause", 240, 320),
        edge("M350 320 C290 380 250 420 190 400", CYAN, "resume", 250, 425),
        edge("M280 410 C310 450 325 485 350 500", ASYNC, "backup API", 315, 480, dashed=True),
        edge("M190 330 C300 150 540 150 690 260", CORAL, "corrupt / unknown", 440, 145, dashed=True),
        edge("M800 330 V440", CYAN, "restore (paused)", 875, 385),
        edge("M900 505 H1030", ASYNC, "keeps", 965, 490, dashed=True),
        edge("M560 505 C650 620 950 620 1030 505", BLUE, "new event", 800, 635, dashed=True),
        edge("M700 450 C620 430 560 380 560 330", CYAN, "validated", 575, 395, dashed=True),
    ]
    return svg_wrap("Operations & Recovery", "04 / PAUSE, BACKUP, RESTORE, NEW EVENT", W, H, "\n".join(b))


# ── Thumbnail: original "nine signals" hero artwork ────────────────────────
def symbol_path(symbol: str, x: float, y: float, color: str, size: float = 9) -> str:
    """Draw △ / ○ / □ as vector paths so no font glyph dependency exists."""
    if symbol == "△":
        return f'<path d="M{x} {y-size} L{x+size} {y+size*0.8} L{x-size} {y+size*0.8} Z" fill="none" stroke="{color}" stroke-width="2" stroke-linejoin="round"/>'
    if symbol == "○":
        return f'<circle cx="{x}" cy="{y}" r="{size*0.9}" fill="none" stroke="{color}" stroke-width="2"/>'
    return f'<rect x="{x-size*0.85}" y="{y-size*0.85}" width="{size*1.7}" height="{size*1.7}" rx="1" fill="none" stroke="{color}" stroke-width="2"/>'


def thumbnail() -> str:
    W, H = 1200, 630  # 1.905:1 — ideal for Devpost / social cards
    import math
    cx, cy, r = 600, 315, 205
    pts = [(cx + r * math.cos(i * 2 * math.pi / 9 - math.pi / 2),
            cy + r * math.sin(i * 2 * math.pi / 9 - math.pi / 2)) for i in range(9)]
    symbols = ['△', '○', '□', '○', '△', '△', '□', '○', '○']
    spokes = []
    for i, (x, y) in enumerate(pts):
        lit = i < 7
        spokes.append(f'<line x1="{cx}" y1="{cy}" x2="{x:.1f}" y2="{y:.1f}" stroke="{CYAN if lit else LINE}" stroke-width="{2.4 if lit else 1.2}" stroke-opacity="{.8 if lit else .7}" stroke-dasharray="{"none" if lit else "4 6"}"/>')
        spokes.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="24" fill="{"#163C3B" if lit else PANEL}" stroke="{CYAN if lit else GOLD if i == 7 else LINE}" stroke-width="{2 if i == 7 else 1.5}"/>')
        spokes.append(symbol_path(symbols[i], x, y, CYAN if lit else TEXT, 9)
                      if lit else f'<text x="{x:.1f}" y="{y+6:.1f}" text-anchor="middle" fill="{TEXT}" font-family="{MONO}" font-size="17" font-weight="700">{str(i+1).zfill(2)}</text>')
    # decorative signal lattice at right
    lattice = []
    for row in range(4):
        for col in range(4):
            x, y = 940 + col * 48, 190 + row * 48
            lattice.append(f'<circle cx="{x}" cy="{y}" r="7" fill="{PANEL2}" stroke="{CYAN}" stroke-opacity=".35" stroke-width="1.2"/>')
    for a, b in [(0,1),(1,5),(5,9),(4,8),(8,12),(12,13),(13,14),(14,15),(2,6),(10,11)]:
        ac, ar, bc, br = a%4, a//4, b%4, b//4
        lattice.append(f'<line x1="{940+ac*48}" y1="{190+ar*48}" x2="{940+bc*48}" y2="{190+br*48}" stroke="{BLUE}" stroke-opacity=".55" stroke-width="2"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="Ninth Signal thumbnail">
  <defs>
    <radialGradient id="bg" cx="48%" cy="50%" r="65%">
      <stop offset="0%" stop-color="#14313A"/><stop offset="60%" stop-color="#0A1623"/><stop offset="100%" stop-color="{BG}"/>
    </radialGradient>
    <linearGradient id="accent" x1="0" x2="1"><stop offset="0%" stop-color="{CYAN}"/><stop offset="100%" stop-color="{BLUE}"/></linearGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="12" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="{LINE}" stroke-opacity=".22" stroke-width="1"/></pattern>
  </defs>
  <rect width="{W}" height="{H}" fill="url(#bg)"/>
  <rect width="{W}" height="{H}" fill="url(#grid)"/>
  <rect x="0" y="0" width="{W}" height="5" fill="url(#accent)"/>
  <circle cx="{cx}" cy="{cy}" r="205" fill="none" stroke="{LINE}" stroke-width="1.5" stroke-dasharray="3 8"/>
  {''.join(spokes)}
  <circle cx="{cx}" cy="{cy}" r="68" fill="#0B1823" stroke="{CYAN}" stroke-width="2" filter="url(#glow)"/>
  <text x="{cx}" y="{cy-6}" text-anchor="middle" fill="{CYAN}" font-family="{MONO}" font-size="15" letter-spacing="3">CORE</text>
  <text x="{cx}" y="{cy+20}" text-anchor="middle" fill="{MUTED}" font-family="{MONO}" font-size="14">07 / 09</text>
  {''.join(lattice)}
  <text x="56" y="74" fill="{CYAN}" font-family="{MONO}" font-size="13" letter-spacing="3">CLOUD9 × JETBRAINS  ·  CATEGORY 3</text>
  <text x="56" y="150" fill="{TEXT}" font-family="{FONT}" font-size="56" font-weight="800" letter-spacing="-2">NINTH</text>
  <text x="56" y="212" fill="{CYAN}" font-family="{FONT}" font-size="56" font-weight="800" letter-spacing="-2">SIGNAL</text>
  <text x="56" y="540" fill="{TEXT}" font-family="{FONT}" font-size="22" font-weight="600">Nine strangers. Nine signals.</text>
  <text x="56" y="572" fill="{MUTED}" font-family="{MONO}" font-size="14" letter-spacing="1">19,683 → 1  ·  VERIFIABLE OFFLINE KIOSK</text>
  <rect x="56" y="602" width="1088" height="1" fill="{LINE}"/>
</svg>'''


def main():
    diagrams = [
        ("01-system-context", diagram_context()),
        ("02-request-flow", diagram_flow()),
        ("03-data-trust", diagram_data()),
        ("04-operations-recovery", diagram_ops()),
    ]
    for name, content in diagrams:
        path = OUT / f"{name}.svg"
        path.write_text(content, encoding="utf-8")
        print("SVG:", path)

    thumb = OUT / "thumbnail.svg"
    thumb.write_text(thumbnail(), encoding="utf-8")
    print("SVG:", thumb)

    # High-quality PNGs rendered directly from SVG at 2x / 3x scale.
    import cairosvg
    for name, content in diagrams:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=content.encode(), write_to=str(png), scale=2.0)
        print("PNG:", png)
    for name, scale in [("thumbnail", 3.0), ("thumbnail-social", 2.0)]:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=thumb.read_bytes(), write_to=str(png), scale=scale)
        print("PNG:", png)


if __name__ == "__main__":
    main()
