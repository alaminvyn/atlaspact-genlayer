from pathlib import Path
import re
import struct

root = Path(__file__).resolve().parents[1]
submission = (root / "submission-assets" / "FINAL_SUBMISSION.md").read_text()
for title, limit in (("One-liner", 180), ("Description", 1000), ("Expected outcome", 500)):
    text = re.search(rf"^## {title}\n\n(.*?)(?=\n## |\Z)", submission, re.M | re.S).group(1).strip()
    if not 0 < len(text) <= limit:
        raise SystemExit(f"{title}: invalid character count {len(text)} / {limit}")
    print(f"{title}: {len(text)} / {limit} characters")
logo = root / "submission-assets" / "project-logo.png"
png = logo.read_bytes()
assert png[:8] == b"\x89PNG\r\n\x1a\n"
assert png[12:16] == b"IHDR"
assert struct.unpack("!II", png[16:24]) == (1024, 1024)
assert len(png) <= 2_000_000
assert png == (root / "public" / "brand" / "logo.png").read_bytes()
print(f"PNG: 1024 × 1024, {len(png):,} bytes")
