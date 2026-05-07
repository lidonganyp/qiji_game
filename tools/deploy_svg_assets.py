#!/usr/bin/env python3
"""Remove SVG copies from the runtime generated art folder.

The SVG placeholders under client/assets/resources/art are source references.
Runtime art under client/assets/resources/art/generated must stay raster-only so
Cocos can build unambiguous Texture2D paths such as art/generated/foo/texture.
"""

import os


PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art")
GENERATED_DIR = os.path.join(SVG_DIR, "generated")


def main() -> None:
    removed = 0

    for dirpath, _, filenames in os.walk(GENERATED_DIR):
        for filename in filenames:
            if not (filename.endswith(".svg") or filename.endswith(".svg.meta")):
                continue

            path = os.path.join(dirpath, filename)
            os.remove(path)
            removed += 1
            print(f"removed {os.path.relpath(path, PROJECT_ROOT)}")

    print(f"removed generated SVG runtime files: {removed}")


if __name__ == "__main__":
    main()
