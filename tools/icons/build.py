"""Build the local icon font + codepoint map used by the app.

Downloads (once) the upstream Material Symbols Rounded variable font, then
instances it at fixed axis coordinates and subsets it down to only the icons the
app actually references. The result is two tiny static TTFs that live inside the
APK, so the UI never touches the network for glyphs.

Run:  python tools/icons/build.py
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SRC = HERE / "src"
REGISTRY = HERE / "icons.json"
FONT_OUT = ROOT / "android" / "app" / "src" / "main" / "assets" / "fonts"
TS_OUT = ROOT / "src" / "theme" / "icons" / "glyphMap.ts"

VF_URL = (
    "https://raw.githubusercontent.com/google/material-design-icons/master/"
    "variablefont/MaterialSymbolsRounded%5BFILL,GRAD,opsz,wght%5D.ttf"
)
CP_URL = (
    "https://raw.githubusercontent.com/google/material-design-icons/master/"
    "variablefont/MaterialSymbolsRounded%5BFILL,GRAD,opsz,wght%5D.codepoints"
)


def fetch() -> tuple[Path, Path]:
    SRC.mkdir(parents=True, exist_ok=True)
    vf, cp = SRC / "MaterialSymbolsRounded-VF.ttf", SRC / "MaterialSymbolsRounded.codepoints"
    for url, dest in ((VF_URL, vf), (CP_URL, cp)):
        if not dest.exists() or dest.stat().st_size < 1024:
            print(f"downloading {url}")
            subprocess.run(
                ["curl", "-sSL", "-o", str(dest), url], check=True
            )
    return vf, cp


def read_codepoints(path: Path) -> dict[str, str]:
    table: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        name, cp = line.split()
        table[name] = cp
    return table


def run(*args: str) -> None:
    subprocess.run(list(args), check=True)


def rename(path: Path, family: str) -> None:
    """Point the font's name table at `family` so Android matches it."""
    from fontTools.ttLib import TTFont

    font = TTFont(path)
    name = font["name"]
    for record in list(name.names):
        if record.nameID in (1, 3, 4, 6, 16, 17):
            name.removeNames(record.nameID, record.platformID, record.platEncID, record.langID)
    full = f"{family} Regular"
    ps = f"{family}-Regular"
    for name_id, value in ((1, family), (2, "Regular"), (3, f"{family};gymtracker"), (4, full), (6, ps)):
        name.setName(value, name_id, 3, 1, 0x409)
        name.setName(value, name_id, 1, 0, 0)
    font.save(path)


def verify(path: Path, wanted: set[int], variant: str) -> None:
    """Fail loudly if any icon glyph is missing from the generated font."""
    from fontTools.ttLib import TTFont

    covered = set(TTFont(path).getBestCmap())
    missing = sorted(wanted - covered)
    if missing:
        hexes = ", ".join(f"U+{cp:04X}" for cp in missing)
        print(
            f"!! {variant} font is missing {len(missing)} icon glyphs: {hexes}",
            file=sys.stderr,
        )
        raise SystemExit(1)
    print(f"         verified {len(wanted)} icon glyphs in the subset")


def main() -> int:
    vf_path, cp_path = fetch()
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    upstream = read_codepoints(cp_path)

    resolved: dict[str, str] = {}
    for app_name, symbol_name in registry["icons"].items():
        if symbol_name not in upstream:
            print(f"!! unknown Material Symbol: {symbol_name}", file=sys.stderr)
            return 1
        resolved[app_name] = upstream[symbol_name]

    # `resolved` holds codepoints as hex strings ("e145"). Subsetting needs the
    # actual characters, otherwise the text passed to fontTools is the literal
    # hex digits and the font ships without a single icon glyph.
    wanted = {int(cp, 16) for cp in resolved.values()}
    text = "".join(chr(cp) for cp in sorted(wanted))
    FONT_OUT.mkdir(parents=True, exist_ok=True)

    for variant, axes in registry["variants"].items():
        instanced = SRC / f"instanced-{variant}.ttf"
        axis_args = [f"{key}={axes[key]}" for key in ("FILL", "GRAD", "opsz", "wght")]
        run(
            sys.executable, "-m", "fontTools.varLib.instancer",
            str(vf_path), *axis_args, "-o", str(instanced),
        )
        out = FONT_OUT / axes["file"]
        run(
            sys.executable, "-m", "fontTools.subset", str(instanced),
            f"--text={text}",
            "--output-file=" + str(out),
            "--no-hinting",
            "--desubroutinize",
            "--name-IDs=*",
            "--drop-tables+=DSIG",
            "--layout-features=kern,liga,clig,calt",
            "--recalc-bounds",
        )
        instanced.unlink()
        # The family name must match the file stem: `Icon.tsx` requests
        # "MaterialSymbolsRounded" / "MaterialSymbolsRounded-Filled" and Android
        # resolves asset fonts by family name.
        family = Path(axes["file"]).stem
        rename(out, family)
        verify(out, wanted, variant)
        print(f"{variant:8s} -> {out.relative_to(ROOT)} ({out.stat().st_size / 1024:.1f} KiB)")

    lines = [
        "// AUTO-GENERATED by tools/icons/build.py - do not edit by hand.",
        "// Source: Material Symbols Rounded (Apache-2.0).",
        "",
        f"export const iconCount = {len(resolved)};",
        "",
        "export const glyphMap = {",
    ]
    for name in sorted(resolved):
        lines.append(f"  '{name}': '\\u{resolved[name]}',")
    lines.append("} as const;")
    lines.append("")
    lines.append("export type IconName = keyof typeof glyphMap;")
    lines.append("")
    TS_OUT.parent.mkdir(parents=True, exist_ok=True)
    TS_OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"glyph map -> {TS_OUT.relative_to(ROOT)} ({len(resolved)} icons)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
