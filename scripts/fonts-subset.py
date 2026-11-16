"""
Subsets the two shared typefaces (Yatra One, Mukta 400/500/700; D40, docs/12 §5) to the Hindi the
product can show, so /app and / self-host them within 90 KB together; the public pages' grain faces
(Bakbak One, Akshar 500/700; D44) have their own 100 KB budget.

Why shaping, not a character range: the whole Devanagari block keeps ~1,300 conjunct glyphs per
face (276 KB for the four files). This script shapes every Hindi word in the code and reference
data with HarfBuzz, keeps every glyph any shaping stage touches (so multi-step conjuncts still
form), plus printable ASCII, the rupee sign and a few marks, and then checks that every word shapes
identically in the subset and in the full font.

Corpus: every Devanagari word in src/**/*.ts(x) and drizzle/**/*.ts, test files excluded. Its hash
is written to src/ui/brand/fonts/subset.json; src/ui/brand/fonts.test.ts fails when the code's
Hindi changes and this script has not been re-run.

Run (Python 3.11+, outside the project's dependencies):
    python -m venv .venv-fonts && .venv-fonts/Scripts/pip install fonttools brotli uharfbuzz
    .venv-fonts/Scripts/python scripts/fonts-subset.py        (bin/ instead of Scripts/ on Linux/macOS)
Sources are the OFL TTFs from github.com/google/fonts, downloaded to .cache/fonts on first run.
"""
import hashlib
import io
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "ui" / "brand" / "fonts"
CACHE = ROOT / ".cache" / "fonts"
GOOGLE_FONTS = "https://github.com/google/fonts/raw/main/ofl"
FACES = {
    "YatraOne-Regular": "yatraone/YatraOne-Regular.ttf",
    "Mukta-Regular": "mukta/Mukta-Regular.ttf",
    "Mukta-Medium": "mukta/Mukta-Medium.ttf",
    "Mukta-Bold": "mukta/Mukta-Bold.ttf",
}
# The grain identity of the public pages (D44): Bakbak One for display and the grain words, Akshar
# for text. Akshar ships as one variable font; static instances at the two weights used are smaller.
SITE_FACES = {
    "BakbakOne-Regular": ("bakbakone/BakbakOne-Regular.ttf", None),
    "Akshar-Medium": ("akshar/Akshar[CTRS,wght].ttf", {"wght": 500, "CTRS": None}),
    "Akshar-Bold": ("akshar/Akshar[CTRS,wght].ttf", {"wght": 700, "CTRS": None}),
}
LICENCES = {"OFL-YatraOne.txt": "yatraone/OFL.txt", "OFL-Mukta.txt": "mukta/OFL.txt",
            "OFL-BakbakOne.txt": "bakbakone/OFL.txt", "OFL-Akshar.txt": "akshar/OFL.txt"}
EXTRA = "".join(chr(c) for c in range(0x20, 0x7F)) + " –—‘’“”…₹◌"
FEATURES = "akhn,rphf,blwf,half,pstf,vatu,cjct,pres,abvs,blws,psts,haln,ccmp,locl,nukt,rkrf,abvm,blwm,mark,mkmk,dist,kern"
BUDGET = 90 * 1024
SITE_BUDGET = 100 * 1024
WORD = re.compile(r"[ऀ-ॿ]+")


def corpus_files():
    files = [*ROOT.glob("src/**/*.ts"), *ROOT.glob("src/**/*.tsx"), *ROOT.glob("drizzle/**/*.ts")]
    return sorted(f for f in files if ".test." not in f.name)


def corpus_words():
    words = set()
    for f in corpus_files():
        words.update(WORD.findall(f.read_text(encoding="utf8")))
    return sorted(words)


def fetch(rel: str) -> Path:
    path = CACHE / rel.replace("/", "_").replace("[", "_").replace("]", "_").replace(",", "_")
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(f"{GOOGLE_FONTS}/{urllib.parse.quote(rel)}", path)
    return path


def instance(src: Path, axes: dict) -> Path:
    """A static instance of a variable font at the given axis values (None keeps the default)."""
    from fontTools.varLib import instancer
    out = src.with_name(src.stem + "_" + "_".join(f"{k}{v}" for k, v in axes.items()) + ".ttf")
    if not out.exists():
        font = TTFont(src)
        defaults = {a.axisTag: a.defaultValue for a in font["fvar"].axes}
        loc = {k: (defaults[k] if v is None else v) for k, v in axes.items()}
        instancer.instantiateVariableFont(font, loc, inplace=True, updateFontNames=False)
        font.save(out)
    return out


def shaper(data: bytes):
    tt = TTFont(io.BytesIO(data))
    tt.flavor = None
    plain = io.BytesIO()
    tt.save(plain)
    font = hb.Font(hb.Face(hb.Blob(plain.getvalue())))
    order = tt.getGlyphOrder()

    def shape(text, trace=None):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        if trace is not None:
            def message(msg, buf=buf):
                # Between lookups the buffer holds glyph ids; earlier stages still hold code points.
                if msg.startswith("start lookup") or msg.startswith("end lookup"):
                    trace.update(i.codepoint for i in buf.glyph_infos)
                return True
            buf.set_message_func(message)
        hb.shape(font, buf, {})
        if trace is not None:
            trace.update(i.codepoint for i in buf.glyph_infos)
        return [(order[i.codepoint], p.x_advance, p.x_offset, p.y_offset) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]

    return shape, order


def subset(name: str, src: Path, words: list[str]) -> int:
    shape, order = shaper(src.read_bytes())
    used: set[int] = set()
    for w in [*words, *EXTRA]:
        shape(w, used)
    glyphs = OUT / f"{name}.glyphs.txt"
    text = OUT / f"{name}.text.txt"
    glyphs.write_text(",".join(sorted(order[g] for g in used)), encoding="utf8")
    text.write_text(" ".join(words), encoding="utf8")
    out = OUT / f"{name}.woff2"
    try:
        subprocess.run([sys.executable, "-m", "fontTools.subset", str(src), f"--glyphs-file={glyphs}", f"--text-file={text}",
                        "--unicodes=U+0020-007E,U+00A0,U+200C-200D,U+2013-2014,U+2018-2019,U+201C-201D,U+2026,U+20B9,U+25CC",
                        "--no-layout-closure", f"--layout-features={FEATURES}", "--glyph-names", "--no-hinting",
                        "--desubroutinize", "--flavor=woff2", f"--output-file={out}"], check=True)
    finally:
        glyphs.unlink(missing_ok=True)
        text.unlink(missing_ok=True)
    full, _ = shaper(src.read_bytes())
    part, _ = shaper(out.read_bytes())
    bad = [w for w in [*words, *EXTRA] if full(w) != part(w)]
    if bad:
        raise SystemExit(f"{name}: {len(bad)} words shape differently in the subset, e.g. {bad[:3]}")
    size = out.stat().st_size
    print(f"{name}: {len(used)} glyphs, {size / 1024:.1f} KB, {len(words)} words shape identically")
    return size


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    words = corpus_words()
    total = sum(subset(name, fetch(rel), words) for name, rel in FACES.items())
    site = sum(subset(name, instance(fetch(rel), axes) if axes else fetch(rel), words) for name, (rel, axes) in SITE_FACES.items())
    for out, rel in LICENCES.items():
        (OUT / out).write_bytes(fetch(rel).read_bytes())
    digest = hashlib.sha256("\n".join(words).encode("utf8")).hexdigest()
    (OUT / "subset.json").write_text(json.dumps({"corpusSha256": digest, "words": len(words), "totalBytes": total, "siteBytes": site}, indent=2) + "\n", encoding="utf8")
    print(f"app faces {total / 1024:.1f} KB (budget {BUDGET // 1024} KB), site faces {site / 1024:.1f} KB (budget {SITE_BUDGET // 1024} KB)")
    if total > BUDGET or site > SITE_BUDGET:
        raise SystemExit("over the font budget")


if __name__ == "__main__":
    main()
