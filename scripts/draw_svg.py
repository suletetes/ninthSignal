#!/usr/bin/env python3
"""
Hand-authored, grid-aligned SVG architecture diagrams for Ninth Signal.

Every node carries a custom vector icon; symbols are vector paths (no font
glyphs). Edges use color-matched arrow markers and dark-backed label pills on
dedicated routing lanes so nothing crosses a node or another label.

Run: python scripts/draw_svg.py
"""
from __future__ import annotations

import math
import os
from pathlib import Path

os.environ["PATH"] = r"C:\Program Files\Graphviz\bin" + os.pathsep + os.environ.get("PATH", "")

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "diagrams"
OUT.mkdir(parents=True, exist_ok=True)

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

SOLID, ASYNC, SECURE, ERROR = CYAN, BLUE, GOLD, CORAL
FONT = "Segoe UI,Helvetica Neue,Arial,sans-serif"
MONO = "Consolas,SFMono-Regular,Menlo,monospace"


def esc(s: str) -> str:
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def icon(name: str, color: str = CYAN) -> str:
    icons = {
        "network": f'''
          <g stroke="{color}" stroke-width="2" fill="none" stroke-linecap="round">
            <path d="M8 12h10M18 12v10M28 12h10M18 22h10M28 22v10M8 32h10M18 32v8M28 32h10"/>
            <path d="M14 9l4 3-4 3M18 18l3 4-3 4M34 19l4 3-4 3M24 28l4 3-4 3" stroke-width="1.6"/>
          </g><g fill="{color}">
            <circle cx="8" cy="12" r="3"/><circle cx="18" cy="12" r="2.5"/><circle cx="28" cy="12" r="2.5"/><circle cx="38" cy="12" r="3"/>
            <circle cx="18" cy="22" r="2.5"/><circle cx="28" cy="22" r="2.5"/><circle cx="8" cy="32" r="3"/><circle cx="18" cy="32" r="2.5"/>
            <circle cx="28" cy="32" r="2.5"/><circle cx="38" cy="32" r="3"/><circle cx="18" cy="40" r="2.5"/></g>''',
        "browser": f'''
          <rect x="5" y="8" width="38" height="31" rx="4" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M5 16h38" stroke="{color}" stroke-width="1.8"/>
          <circle cx="11" cy="12" r="1.6" fill="{color}"/><circle cx="16" cy="12" r="1.6" fill="{color}" opacity=".6"/>
          <path d="M14 24h20M14 30h13" stroke="{color}" stroke-width="2" stroke-linecap="round" opacity=".85"/>''',
        "eye": f'''
          <path d="M5 24c6-9 13-13 19-13s13 4 19 13c-6 9-13 13-19 13S11 33 5 24Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="24" cy="24" r="6" fill="none" stroke="{color}" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="{color}"/>''',
        "terminal": f'''
          <rect x="5" y="7" width="38" height="34" rx="4" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M12 17l5 5-5 5M21 28h12" stroke="{color}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>''',
        "server": f'''
          <rect x="7" y="7" width="34" height="12" rx="3" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="7" y="22" width="34" height="12" rx="3" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="7" y="37" width="34" height="5" rx="2" fill="#0B1823" stroke="{color}" stroke-width="1.6"/>
          <circle cx="13" cy="13" r="1.8" fill="{color}"/><circle cx="13" cy="28" r="1.8" fill="{color}"/>
          <path d="M20 13h16M20 28h16" stroke="{color}" stroke-width="1.8" opacity=".7"/>''',
        "database": f'''
          <ellipse cx="24" cy="11" rx="15" ry="5.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 11v26c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5V11" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 18c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5M9 26c0 3 6.7 5.5 15 5.5s15-2.5 15-5.5" fill="none" stroke="{color}" stroke-width="1.6" opacity=".7"/>''',
        "certificate": f'''
          <path d="M11 6h20l7 7v27a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M31 6v7h7" fill="none" stroke="{color}" stroke-width="2"/>
          <path d="M15 20h4v3h-4zM23 20h4v3h-4zM15 26h4v3h-4zM23 26h4v3h-4zM15 32h12" stroke="{color}" stroke-width="1.8" fill="none"/>
          <circle cx="35" cy="34" r="4" fill="{color}" opacity=".2" stroke="{color}" stroke-width="1.6"/>
          <path d="M33 34l1.5 1.5L37 32" fill="none" stroke="{color}" stroke-width="1.6"/>''',
        "shield": f'''
          <path d="M24 5l15 6v12c0 10-6.5 16-15 20-8.5-4-15-10-15-20V11l15-6Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="17" y="22" width="14" height="11" rx="2" fill="none" stroke="{color}" stroke-width="2"/>
          <path d="M20 22v-4a4 4 0 0 1 8 0v4" fill="none" stroke="{color}" stroke-width="2"/>''',
        "key": f'''
          <circle cx="16" cy="16" r="8" fill="#0B1823" stroke="{color}" stroke-width="2"/><circle cx="16" cy="16" r="2.5" fill="{color}"/>
          <path d="M22 22l14 14M30 30l4-4M34 34l4-4" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>''',
        "backup": f'''
          <ellipse cx="21" cy="12" rx="13" ry="4.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M8 12v24c0 2.5 5.8 4.5 13 4.5s13-2 13-4.5V12" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="35" cy="34" r="9" fill="#101B28" stroke="{color}" stroke-width="2"/>
          <path d="M31 34l2.8 2.8L39 31" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>''',
        "people": f'''
          <circle cx="17" cy="15" r="5.5" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M7 38c0-6 4.5-10 10-10s10 4 10 10" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <circle cx="33" cy="17" r="4.5" fill="#0B1823" stroke="{color}" stroke-width="2" opacity=".8"/>
          <path d="M27 38c0-5 3-8 6-8s6 3 6 8" fill="#0B1823" stroke="{color}" stroke-width="2" opacity=".8"/>''',
        "user": f'''
          <circle cx="24" cy="15" r="7" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M9 41c0-8 6.7-13 15-13s15 5 15 13" fill="#0B1823" stroke="{color}" stroke-width="2"/>''',
        "verify": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M15 24l6 6 12-13" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>''',
        "warning": f'''
          <path d="M24 6L44 40H4L24 6Z" fill="#0B1823" stroke="{color}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M24 18v11M24 34v1.5" stroke="{color}" stroke-width="3" stroke-linecap="round"/>''',
        "clock": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M24 13v11l8 5" fill="none" stroke="{color}" stroke-width="2.4" stroke-linecap="round"/>''',
        "file": f'''
          <path d="M12 5h16l9 9v27a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <path d="M28 5v9h9M16 24h15M16 30h15M16 36h9" stroke="{color}" stroke-width="1.8" fill="none"/>''',
        "pause": f'''
          <circle cx="24" cy="24" r="17" fill="#0B1823" stroke="{color}" stroke-width="2"/>
          <rect x="17" y="16" width="4.5" height="16" rx="1" fill="{color}"/><rect x="26.5" y="16" width="4.5" height="16" rx="1" fill="{color}"/>''',
    }
    return icons.get(name, icons["server"])


def node(x: float, y: float, icon_name: str, title: str, subtitle: str = "",
         color: str = CYAN, w: float = 210, h: float = 104) -> str:
    cx, cy = x + 34, y + h / 2 - 6
    title_y = y + h / 2 - 10 if subtitle else y + h / 2 + 6
    return f'''
    <g class="node">
      <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{PANEL2}" stroke="{color}" stroke-opacity=".78" stroke-width="1.6"/>
      <rect x="{x}" y="{y}" width="4" height="{h}" rx="2" fill="{color}"/>
      <g transform="translate({cx-24},{cy-24})">{icon(icon_name, color)}</g>
      <text x="{x+70}" y="{title_y}" fill="{TEXT}" font-family="{FONT}" font-size="15" font-weight="600">{esc(title)}</text>
      {f'<text x="{x+70}" y="{title_y+20}" fill="{MUTED}" font-family="{MONO}" font-size="11">{esc(subtitle)}</text>' if subtitle else ''}
    </g>'''


def zone(x: float, y: float, w: float, h: float, label: str, color: str = LINE) -> str:
    return f'''
    <g class="zone">
      <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="18" fill="{PANEL}" fill-opacity=".55" stroke="{color}" stroke-width="1.3" stroke-dasharray="6 5"/>
      <text x="{x+18}" y="{y+26}" fill="{color}" font-family="{MONO}" font-size="11" letter-spacing="1.5">{esc(label.upper())}</text>
    </g>'''


def edge(d: str, color: str = SOLID, label: str = "", label_x: float = 0,
         label_y: float = 0, dashed: bool = False, arrow: bool = True) -> str:
    dash = ' stroke-dasharray="6 5"' if dashed else ""
    marker = f' marker-end="url(#arrow-{color.lstrip("#")})"' if arrow else ""
    pill = ""
    if label:
        pw = len(label) * 7.0 + 18
        pill = (f'<rect x="{label_x - pw/2:.1f}" y="{label_y - 14:.1f}" width="{pw:.1f}" height="20" rx="6" '
                f'fill="{BG}" fill-opacity=".96" stroke="{color}" stroke-opacity=".35" stroke-width="1"/>'
                f'<text x="{label_x:.1f}" y="{label_y:.1f}" fill="{color}" font-family="{MONO}" '
                f'font-size="11" text-anchor="middle">{esc(label)}</text>')
    return f'''
    <g class="edge">
      <path d="{d}" fill="none" stroke="{color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"{dash}{marker}/>
      {pill}
    </g>'''


def marker_defs() -> str:
    return "\n".join(
        f'''<marker id="arrow-{c.lstrip("#")}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0 1L9 5L0 9z" fill="{c}"/></marker>'''
        for c in (SOLID, ASYNC, SECURE, ERROR)
    )


def svg_wrap(title: str, eyebrow: str, width: int, height: int, body: str) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="{esc(title)}">
  <defs>
    <radialGradient id="glow" cx="18%" cy="18%" r="70%">
      <stop offset="0%" stop-color="#132C36"/><stop offset="100%" stop-color="{BG}"/>
    </radialGradient>
    <linearGradient id="bar" x1="0" x2="1"><stop offset="0%" stop-color="{CYAN}"/><stop offset="100%" stop-color="{BLUE}"/></linearGradient>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="{LINE}" stroke-opacity=".28" stroke-width="1"/>
    </pattern>
    {marker_defs()}
  </defs>
  <rect width="{width}" height="{height}" fill="url(#glow)"/>
  <rect width="{width}" height="{height}" fill="url(#grid)"/>
  <rect x="0" y="0" width="{width}" height="4" fill="url(#bar)"/>
  <text x="48" y="56" fill="{CYAN}" font-family="{MONO}" font-size="12" letter-spacing="2.5">{esc(eyebrow)}</text>
  <text x="48" y="96" fill="{TEXT}" font-family="{FONT}" font-size="30" font-weight="700">{esc(title)}</text>
  <line x1="48" y1="118" x2="{width-48}" y2="118" stroke="{LINE}" stroke-width="1.2"/>
  {body}
  <line x1="48" y1="{height-58}" x2="{width-48}" y2="{height-58}" stroke="{LINE}" stroke-width="1"/>
  <text x="48" y="{height-28}" fill="{MUTED}" font-family="{MONO}" font-size="11" letter-spacing="1">NINTH SIGNAL  ·  OFFLINE KIOSK ARCHITECTURE  ·  19,683 → 1</text>
</svg>'''


# ── 1. System Context ────────────────────────────────────────────────────────
# Grid: Actors x=70..290 | UIs x=385..595 | API/Spec x=650..1000 | State x=1095..1340
# Horizontal edge lanes: y=222 (top), y=365 (mid), y=505 (bottom)
def diagram_context() -> str:
    W, H = 1440, 780
    b = [
        zone(40, 150, 1360, 565, "Local kiosk machine  ·  127.0.0.1 only  ·  zero network requests", CYAN),
        zone(360, 195, 680, 475, "Browser layer", LINE),
        zone(1060, 195, 295, 475, "Persistent state", GOLD),
        node(70, 255, "people", "Visitors", "9 sequential", CYAN, 220, 105),
        node(70, 445, "user", "Operator", "local password", GOLD, 220, 105),
        node(390, 255, "browser", "Kiosk UI", "public/app.js", CYAN, 205, 105),
        node(390, 445, "terminal", "Operator UI", "public/operator.js", GOLD, 205, 105),
        node(640, 355, "server", "Node HTTP API", "server.mjs", BLUE, 205, 115),
        node(875, 235, "eye", "Spectator UI", "read-only", ASYNC, 150, 100),
        node(1085, 255, "database", "SQLite WAL", "practice / live", GOLD, 245, 105),
        node(1085, 445, "backup", "Backups", "checksummed", GOLD, 245, 105),
        # Actors -> UIs (straight horizontal)
        edge("M290 307 H380", CYAN, "one action", 335, 290),
        edge("M290 497 H380", GOLD, "password + CSRF", 335, 480, dashed=True),
        # UIs -> API (clean L-bends)
        edge("M595 307 H620 V390 H630", CYAN),
        edge("M595 497 H620 V435 H630", GOLD, "", dashed=True),
        # API -> SQLite (upper lane y=200, clear of Spectator UI)
        edge("M845 375 C920 200 1010 200 1075 285", CYAN, "atomic tx", 985, 205),
        # API -> Spectator UI (direct short lane to its bottom)
        edge("M845 400 C870 365 900 355 935 345", ASYNC, "1s snapshot", 900, 385, dashed=True),
        # API -> Backups (lower lane y=560)
        edge("M845 445 C940 560 1020 560 1075 495", GOLD, "backup / export", 970, 575, dashed=True),
        # SQLite -> Backups
        edge("M1205 360 V435", GOLD, "", dashed=True),
    ]
    return svg_wrap("System Context", "01 / WHO TOUCHES THE KIOSK", W, H, "\n".join(b))


# ── 2. Contribution Request Flow ────────────────────────────────────────────
# Straight primary chain on 3 clean rows; failure paths on right column.
def diagram_flow() -> str:
    W, H = 1440, 780
    b = [
        zone(40, 150, 320, 560, "Browser  ·  no authority", CYAN),
        zone(395, 150, 735, 560, "Server  ·  owns answers, clocks, state", BLUE),
        zone(1165, 150, 235, 560, "Failure paths", CORAL),
        node(70, 225, "network", "Attract + graph", "inherited state", CYAN, 260, 105),
        node(70, 445, "certificate", "Choice + key", "idempotency UUID", CYAN, 260, 105),
        node(430, 190, "shield", "Validate", "session · version · key", BLUE, 215, 100),
        node(430, 385, "network", "Pure engine", "puzzle(seed, slot)", BLUE, 215, 100),
        node(710, 190, "server", "BEGIN IMMEDIATE", "unique(mission,slot)", BLUE, 235, 100),
        node(710, 385, "certificate", "Certificate", "SHA-256 prior/result", CYAN, 235, 100),
        node(710, 565, "database", "Receipts", "duplicate replays", ASYNC, 235, 100),
        node(1190, 245, "clock", "Wrong answer", "hint → guided", GOLD, 185, 100),
        node(1190, 475, "warning", "Stale / expired", "409 / 410", CORAL, 185, 100),
        # Browser -> Validate (two horizontal lanes that meet at Validate's left edge)
        edge("M330 277 H420", CYAN, "POST /session", 290, 205),
        edge("M330 497 C370 497 385 240 420 240", CYAN, "POST /answer", 285, 365),
        # Validate -> BEGIN IMMEDIATE
        edge("M645 240 H700", BLUE),
        # Validate -> Pure engine
        edge("M535 290 V375", BLUE),
        # Pure engine -> Certificate
        edge("M645 435 H700", BLUE, "trace", 672, 420),
        # BEGIN IMMEDIATE -> Certificate (correct)
        edge("M825 290 V375", CYAN, "correct", 875, 335),
        # Certificate -> Receipts
        edge("M825 485 V555", ASYNC, "store", 875, 525, dashed=True),
        # Wrong answer path: top lane y=160 (clear of cards)
        edge("M645 205 C800 150 1030 150 1180 270", GOLD, "wrong", 1000, 150, dashed=True),
        # Conflict path: bottom lane y=675 (clear of cards)
        edge("M945 290 C1050 675 1100 675 1180 530", CORAL, "conflict", 1040, 675, dashed=True),
    ]
    return svg_wrap("Contribution Request Flow", "02 / ONE ACCEPTED CLUE, END TO END", W, H, "\n".join(b))


# ── 3. Data & Trust Boundaries ───────────────────────────────────────────────
# Four vertical columns; all cross-column curves use dedicated top/bottom lanes.
def diagram_data() -> str:
    W, H = 1440, 780
    b = [
        zone(40, 150, 285, 560, "Server-only secrets", CORAL),
        zone(360, 150, 395, 560, "SQLite tables", GOLD),
        zone(790, 150, 315, 560, "Public surfaces", BLUE),
        zone(1140, 150, 260, 560, "Operator / offline", CYAN),
        node(70, 245, "key", "Mission seed", "random UUID", CORAL, 225, 105),
        node(70, 455, "key", "Operator password", "local file / env", CORAL, 225, 105),
        node(390, 205, "database", "state", "accepted symbols", GOLD, 330, 88),
        node(390, 312, "database", "contributions", "certificates", GOLD, 330, 88),
        node(390, 419, "database", "receipts · events", "idempotency · audit", ASYNC, 330, 88),
        node(390, 526, "database", "archive", "completed missions", ASYNC, 330, 88),
        node(825, 245, "browser", "GET /api/state", "csrf + version", BLUE, 245, 100),
        node(825, 455, "eye", "GET /api/spectator", "aggregate only", BLUE, 245, 100),
        node(1170, 245, "file", "Export JSON", "seed + certs", GOLD, 205, 100),
        node(1170, 455, "verify", "verify.mjs", "recompute offline", CYAN, 205, 100),
        # Trust boundary marker (no arrow): seed never reaches public surfaces
        edge("M295 297 H385", CORAL, "never public", 340, 282, dashed=True, arrow=False),
        # state -> /api/state
        edge("M720 249 H815", BLUE),
        # receipts/events -> /api/spectator
        edge("M720 463 H815", ASYNC, "", dashed=True),
        # contributions -> Export JSON (top lane y=175)
        edge("M720 356 C900 175 1040 175 1160 275", GOLD, "export", 980, 175, dashed=True),
        # Export JSON -> verify.mjs
        edge("M1272 345 V445", CYAN),
        # Mission seed + Operator password -> verify.mjs (bottom lane y=695)
        edge("M182 560 C200 695 1000 695 1160 510", CYAN, "recompute from seed", 720, 695, dashed=True),
    ]
    return svg_wrap("Data & Trust Boundaries", "03 / WHAT IS STORED AND WHO SEES WHAT", W, H, "\n".join(b))


# ── 4. Operations & Recovery ─────────────────────────────────────────────────
# Clean left-to-right lifecycle with dedicated top/bottom lanes.
def diagram_ops() -> str:
    W, H = 1440, 780
    b = [
        zone(40, 150, 1360, 560, "Operator lifecycle  ·  fail closed, never silent reset", LINE),
        node(80, 370, "verify", "Running", "WAL + FULL", CYAN, 205, 105),
        node(370, 245, "pause", "Paused", "clock frozen", GOLD, 205, 105),
        node(370, 500, "backup", "Backup", "integrity_check", CYAN, 205, 105),
        node(710, 245, "warning", "Recovery", "503 · no reset", CORAL, 205, 105),
        node(710, 500, "shield", "Restore", "validate chain", CYAN, 205, 105),
        node(1050, 245, "backup", "Previous DB", ".prev-*.sqlite", ASYNC, 205, 105),
        node(1050, 500, "server", "New event", "archive + confirm", BLUE, 205, 105),
        # Running -> Paused (upper lane)
        edge("M285 395 C320 310 330 295 360 295", GOLD, "pause", 320, 330),
        # Paused -> Running (lower lane)
        edge("M360 320 C330 405 320 425 285 445", CYAN, "resume", 320, 430),
        # Running -> Backup
        edge("M285 445 C320 500 330 535 360 550", ASYNC, "backup API", 320, 530, dashed=True),
        # Corruption detected -> Recovery (top lane y=185)
        edge("M180 370 C300 165 540 165 700 265", CORAL, "corrupt / unknown", 490, 165, dashed=True),
        # Recovery -> Restore (paused)
        edge("M812 350 V490", CYAN, "restore (paused)", 885, 420),
        # Restore -> Previous DB (keeps)
        edge("M915 550 H1040", ASYNC, "keeps", 980, 535, dashed=True),
        # Restore -> Paused (validated) via upper-middle lane y=205
        edge("M710 545 C650 205 540 205 475 245", CYAN, "validated", 590, 205, dashed=True),
        # Paused -> New event (new event) via bottom lane y=695
        edge("M575 350 C700 695 960 695 1045 555", BLUE, "new event", 810, 695, dashed=True),
    ]
    return svg_wrap("Operations & Recovery", "04 / PAUSE, BACKUP, RESTORE, NEW EVENT", W, H, "\n".join(b))


# ── Thumbnail ────────────────────────────────────────────────────────────────
def symbol_path(symbol: str, x: float, y: float, color: str, size: float = 9) -> str:
    if symbol == "△":
        return f'<path d="M{x} {y-size} L{x+size} {y+size*0.8} L{x-size} {y+size*0.8} Z" fill="none" stroke="{color}" stroke-width="2" stroke-linejoin="round"/>'
    if symbol == "○":
        return f'<circle cx="{x}" cy="{y}" r="{size*0.9}" fill="none" stroke="{color}" stroke-width="2"/>'
    return f'<rect x="{x-size*0.85}" y="{y-size*0.85}" width="{size*1.7}" height="{size*1.7}" rx="1" fill="none" stroke="{color}" stroke-width="2"/>'


def thumbnail() -> str:
    W, H = 1200, 630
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
        (OUT / f"{name}.svg").write_text(content, encoding="utf-8")
        print("SVG:", OUT / f"{name}.svg")

    thumb = OUT / "thumbnail.svg"
    thumb.write_text(thumbnail(), encoding="utf-8")
    print("SVG:", thumb)

    import cairosvg
    for name, content in diagrams:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=content.encode(), write_to=str(png), scale=3.0)
        print("PNG:", png)
    for name, scale in [("thumbnail", 4.0), ("thumbnail-social", 3.0)]:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=thumb.read_bytes(), write_to=str(png), scale=scale)
        print("PNG:", png)


if __name__ == "__main__":
    main()
