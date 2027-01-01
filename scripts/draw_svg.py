#!/usr/bin/env python3
"""
Hand-authored, grid-aligned SVG architecture diagrams for Ninth Signal.

Icons, labels and connectors share a grid across the four views.

Run: python scripts/draw_svg.py
"""
from __future__ import annotations

import argparse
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


def text(x, y, value, size=20, color=TEXT, bold=False, mono=False, anchor="start"):
    family = "Consolas, monospace" if mono else "Segoe UI, Arial, sans-serif"
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" fill="{color}" '
            f'font-family="{family}" font-size="{size}" font-weight="{700 if bold else 400}">'
            f'{esc(value)}</text>')


def box(x, y, w, h, color=LINE, fill=PANEL, radius=16):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" '
            f'fill="{fill}" stroke="{color}" stroke-width="1.5"/>')


def arrow(x, y, end, color=CYAN, dashed=False):
    """Horizontal connector with a fixed-size head at either end."""
    direction = 1 if end > x else -1
    tip = end - 13 * direction
    dash = 'stroke-dasharray="7 6"' if dashed else ''
    return (f'<path d="M{x} {y}H{tip}" stroke="{color}" stroke-width="3" {dash}/>'
            f'<path d="M{end} {y}l{-14*direction} -7v14Z" fill="{color}"/>')


def badge(x, y, name, color):
    return (box(x, y, 54, 54, LINE, BG, 13)
            + f'<g transform="translate({x+3} {y+3})">{icon(name, color)}</g>')


def page(number, title, summary, body, note):
    dots = ''.join(f'<circle cx="{1200+i*22}" cy="48" r="5" '
                   f'fill="{CYAN if i < number else LINE}"/>' for i in range(9))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 780"
 width="1440" height="780" role="img" aria-labelledby="title desc">
<title id="title">{esc(title)}</title>
<desc id="desc">{esc(summary)} {esc(note)}</desc>
<defs>
 <radialGradient id="sky" cx="12%" cy="0%" r="95%">
  <stop stop-color="#113039"/><stop offset="1" stop-color="{BG}"/>
 </radialGradient>
</defs>
<rect width="1440" height="780" fill="url(#sky)"/>
<path d="M52 48l15-15 15 15-15 15Z M61 48l6-6 6 6-6 6Z" stroke="{CYAN}" stroke-width="3" fill="none"/>
{text(98,55,"NINTH SIGNAL",20,TEXT,True)}
{text(277,55,"/   ARCHITECTURE",18,MUTED,False,True)}
{text(1068,55,f"0{number} / 04",19,CYAN,True,True)}
{dots}
{text(52,124,title,50,TEXT,True)}
{text(54,165,summary,23,"#BED0DC")}
{''.join(body)}
<path d="M54 697H1386" stroke="{LINE}" stroke-width="2"/>
<circle cx="65" cy="737" r="6" fill="{CYAN}"/>
{text(88,744,note,21,"#C8D9E2")}
</svg>'''


def row(x, y, w, name, title, detail, color):
    return (box(x, y, w, 122) + badge(x+20, y+34, name, color)
            + text(x+94, y+52, title, 25, color, True)
            + text(x+94, y+85, detail, 19, TEXT))


def heading(x, label, color=MUTED):
    return text(x, 222, label, 18, color, True, True)


def diagram_context():
    body = [heading(54, "BROWSER VIEWS"), heading(566, "LOCAL PROCESS"),
            heading(1040, "ON DISK")]
    for y, name, title, detail, color in [
        (244, "people", "Player kiosk", "Start, ask for hints, answer", CYAN),
        (394, "eye", "Spectator display", "Poll progress every second", BLUE),
        (544, "terminal", "Operator console", "Sign in to manage the kiosk", GOLD),
    ]:
        body += [row(54, y, 388, name, title, detail, color),
                 arrow(450, y+61, 558, color, color == BLUE)]
    body += [box(566, 244, 350, 422, CYAN, "#10272F"),
             badge(594, 272, "server", CYAN),
             text(594, 371, "Node.js server", 32, TEXT, True),
             text(594, 407, "127.0.0.1:4173", 21, CYAN, False, True),
             '<path d="M594 439H888" stroke="#36545E"/>',
             text(594, 480, "HTTP API", 23, TEXT, True),
             text(594, 511, "Checks access and sessions", 19, MUTED),
             text(594, 570, "Puzzle engine", 23, TEXT, True),
             text(594, 601, "Builds and checks puzzles", 19, MUTED)]
    for y, name, title, detail, color in [
        (244, "database", "SQLite", "Mission and receipts", CYAN),
        (394, "backup", "Backups", "Database and checksum", BLUE),
        (544, "file", "JSON export", "Operator download", GOLD),
    ]:
        body += [arrow(924, y+61, 1032, color), row(1040, y, 346, name, title, detail, color)]
    return page(1, "System context", "Three browser views share one mission on a local kiosk.",
                body, "Practice and live events use separate SQLite files. Players need no account or internet connection.")


def stages(steps):
    parts = []
    for i, (name, title, lines, color) in enumerate(steps):
        x = 54 + i * 350
        parts += [box(x, 238, 282, 237), badge(x+20, 259, name, color),
                  text(x+258, 295, f"0{i+1}", 24, color, True, True, "end"),
                  text(x+20, 358, title, 26, TEXT, True)]
        for j, line in enumerate(lines):
            parts.append(text(x+20, 401+30*j, line, 20, "#C2D3DE"))
        if i:
            parts.append(arrow(x-60, 356, x-8))
    return parts


def alternatives(entries):
    parts = []
    for i, (label, first, second, color) in enumerate(entries):
        x = 54 + i*452
        parts += [f'<path d="M{x} 542h428" stroke="{LINE}" stroke-width="2"/>',
                  f'<path d="M{x} 542h48" stroke="{color}" stroke-width="4"/>',
                  text(x, 581, label, 23, color, True),
                  text(x, 619, first, 20), text(x, 648, second, 20)]
    return parts


def diagram_flow():
    body = [heading(54, "POST /api/answer", CYAN), heading(404, "SQLITE   /   BEGIN IMMEDIATE")]
    body += stages([
        ("browser", "Submit an exit", ["Send the choice, session,", "version and retry key."], CYAN),
        ("shield", "Check the request", ["Look up prior receipts.", "Check session and slot."], GOLD),
        ("network", "Solve the puzzle", ["Rebuild from the seed.", "Compare the live exit."], BLUE),
        ("certificate", "Commit the clue", ["Save the certificate,", "receipt and new state."], CYAN),
    ])
    body += alternatives([
        ("Matching retry", "Return the saved receipt for the same", "key, session and choice.", BLUE),
        ("Wrong exit", "Keep the slot open. The player can", "request a hint and try again.", GOLD),
        ("Stale or expired", "A stale version returns HTTP 409.", "An expired session returns HTTP 410.", CORAL),
    ])
    return page(2, "Contribution request flow", "One accepted answer fills one slot, even when a browser retries the request.",
                body, "The server commits the transaction before returning success. A unique mission and slot pair prevents duplicate contributions.")


def diagram_data():
    body = [heading(54, "LOCAL SERVER"), heading(534, "ACCESS RULE"), heading(1014, "RECIPIENT")]
    lanes = [
        ("database", "Mission state", "Symbols and progress", "browser", "Public snapshot", "GET /api/state", "people", "Player kiosk", "No mission seed", CYAN),
        ("database", "Mission state", "Same shared progress", "eye", "Spectator snapshot", "GET /api/spectator", "eye", "Public display", "No session details", BLUE),
        ("key", "Private records", "Seed, archive and events", "shield", "Operator sign-in", "Session cookie required", "file", "JSON export", "Includes mission seeds", GOLD),
    ]
    for i, lane in enumerate(lanes):
        y = 244 + i * 150
        for j in range(3):
            x = 54 + j * 480
            body.append(row(x, y, 372, *lane[j*3:j*3+3], lane[-1]))
            if j:
                body.append(arrow(x-100, y+61, x-8, lane[-1], i == 1))
    return page(3, "Data and trust boundaries", "Public views show progress. Only an authenticated operator can download the full mission record.",
                body, "Keep exports private. The offline verifier uses each seed to rebuild puzzles, check certificates and validate the manifest.")


def diagram_ops():
    body = [heading(54, "OPERATOR CONSOLE   /   PLANNED RESTORE", GOLD)]
    body += stages([
        ("backup", "Create a backup", ["Save a SQLite copy", "and its checksum."], BLUE),
        ("pause", "Pause the kiosk", ["Block new play and", "freeze the idle clock."], GOLD),
        ("shield", "Restore a copy", ["Check integrity and", "the certificate chain."], GOLD),
        ("verify", "Resume play", ["Review the restored", "state, then resume."], CYAN),
    ])
    body += alternatives([
        ("Unreadable state", "Recovery blocks play with HTTP 503.", "The operator can restore directly.", CORAL),
        ("After a restore", "The kiosk stays paused. The previous", "database remains on disk.", GOLD),
        ("Starting a new event", "Confirm to archive the current mission", "and begin a fresh one.", BLUE),
    ])
    return page(4, "Operations and recovery", "Restore a saved mission without losing the previous database.",
                body, "A normal restore requires a paused kiosk. Recovery mode also permits a restore when the current state cannot load.")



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
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--diagrams-only", action="store_true", help="Leave the social artwork untouched")
    args = parser.parse_args()
    diagrams = [
        ("01-system-context", diagram_context()),
        ("02-request-flow", diagram_flow()),
        ("03-data-trust", diagram_data()),
        ("04-operations-recovery", diagram_ops()),
    ]
    for name, content in diagrams:
        (OUT / f"{name}.svg").write_text(content, encoding="utf-8")
        print("SVG:", OUT / f"{name}.svg")

    import cairosvg
    for name, content in diagrams:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=content.encode(), write_to=str(png), scale=3.0)
        print("PNG:", png)
    if args.diagrams_only:
        return

    thumb = OUT / "thumbnail.svg"
    thumb.write_text(thumbnail(), encoding="utf-8")
    print("SVG:", thumb)

    for name, scale in [("thumbnail", 4.0), ("thumbnail-social", 3.0)]:
        png = OUT / f"{name}.png"
        cairosvg.svg2png(bytestring=thumb.read_bytes(), write_to=str(png), scale=scale)
        print("PNG:", png)


if __name__ == "__main__":
    main()
