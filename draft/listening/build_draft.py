"""Bangun draft/listening/comprehension.draft.md dari conversation_qa.json dan transkrip kanji.txt.

Jalankan dari root repo:  python3 draft/listening/build_draft.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
AUDIO = ROOT / "notes" / "Minna no Nihongo 1" / "Listening"
HERE = pathlib.Path(__file__).resolve().parent

catalog = json.loads((AUDIO / "listening.json").read_text(encoding="utf-8"))["tracks"]
qa = json.loads((HERE / "conversation_qa.json").read_text(encoding="utf-8"))["tracks"]

out = [
    "# Draft soal pemahaman & kunci jawaban — Minna no Nihongo Shokyu I, Listening",
    "",
    "> DRAFT. Sumber: transkrip `*.kanji.txt` di `notes/Minna no Nihongo 1/Listening/`, bukan audio.",
    "> Penulis tidak bisa mendengar audio, jadi setiap kunci harus dicek dengan telinga sebelum dipakai.",
    "> Trek `exercise` (もんだい) hanya punya pertanyaan yang dibacakan di transkrip; jawaban mahasiswa ada di audio,",
    "> sehingga kuncinya belum bisa dibuat dan ditandai `perlu audio`.",
    "",
    "## Percakapan (kunci dari teks)",
    "",
]

for track in sorted(qa):
    meta = catalog[track]
    out.append(f"### {track} — Pelajaran {meta['lesson']} ({meta['title'].get('id', '')})")
    out.append("")
    for i, item in enumerate(qa[track], 1):
        out.append(f"{i}. {item['q']}")
        out.append(f"   - Kunci: {item['a']}")
        out.append(f"   - Sumber: 「{item['src']}」")
        if item.get("flag"):
            out.append(f"   - ⚠️ {item['flag']}")
    out.append("")

out += ["## Latihan (もんだい) — kunci perlu audio", ""]
for track in sorted(catalog):
    meta = catalog[track]
    if meta["section"] != "exercise":
        continue
    tr = AUDIO / track / f"{track}.kanji.txt"
    lines = [l.strip() for l in tr.read_text(encoding="utf-8").splitlines() if l.strip()]
    out.append(f"### {track} — Pelajaran {meta['lesson']} ({meta['title'].get('id', '')})")
    for line in lines[1:]:
        out.append(f"- {line}")
    out.append("- Kunci: **perlu audio**")
    out.append("")

(HERE / "comprehension.draft.md").write_text("\n".join(out), encoding="utf-8")
print("ok", len(out), "baris")
