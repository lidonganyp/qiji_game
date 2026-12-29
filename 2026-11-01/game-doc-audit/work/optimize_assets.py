import os, glob, shutil
from PIL import Image

SRC = 'client/assets'
BACKUP = '2026-11-01/game-doc-audit/work/asset-originals'

# 目标尺寸策略：按用途分类，不超过实际渲染需求的 2 倍
RULES = [
    ('images/icons/',      128, 128, 'WEBP', 84),
    ('images/items/',      128, 128, 'WEBP', 84),
    ('images/skills/',     192, 192, 'WEBP', 84),
    ('images/characters/', 384, 576, 'WEBP', 82),
    ('images/bosses/',     768, 512, 'WEBP', 82),
    ('images/maps/',      1024, 683, 'WEBP', 78),
    ('images/ui/',         750, 500, 'WEBP', 82),
    ('resources/art/',     128, 128, 'WEBP', 84),
]

def rule_for(rel):
    for pref, w, h, fmt, q in RULES:
        if pref in rel:
            return w, h, fmt, q
    return None

os.makedirs(BACKUP, exist_ok=True)

files = sorted(glob.glob(os.path.join(SRC, '**', '*.*'), recursive=True))
report = []
for p in files:
    if not p.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
        continue
    rel = p.replace('\\', '/').replace(SRC + '/', '')
    rul = rule_for(rel)
    if not rul:
        continue
    w, h, fmt, q = rul
    before = os.path.getsize(p)

    # 备份原始文件（保留原扩展名结构）
    bak = os.path.join(BACKUP, rel)
    os.makedirs(os.path.dirname(bak), exist_ok=True)
    if not os.path.exists(bak):
        shutil.copy2(p, bak)

    im = Image.open(p)
    # 等比缩放并居中裁切到目标比例
    tw, th = w, h
    scale = max(tw / im.width, th / im.height)
    nw, nh = int(im.width * scale + 0.5), int(im.height * scale + 0.5)
    im2 = im.convert('RGB').resize((nw, nh), Image.LANCZOS)
    left = (nw - tw) // 2
    top = (nh - th) // 2
    im2 = im2.crop((left, top, left + tw, top + th))

    # 按原扩展名写出，但内容用 WebP（PNG 扩展名会被浏览器按内容识别）
    out_fmt = 'WEBP'
    im2.save(p, out_fmt, quality=q, method=6)
    after = os.path.getsize(p)
    report.append((rel, before, after, f'{im.size[0]}x{im.size[1]}', f'{tw}x{th}'))

tb = sum(r[1] for r in report) / 1048576
ta = sum(r[2] for r in report) / 1048576
for rel, b, a, src, dst in report:
    print('%-52s %7.2fMB -> %6.1fKB  %s -> %s' % (rel, b / 1048576, a / 1024, src, dst))
print('\nTOTAL %.1f MB -> %.2f MB  (%d files)' % (tb, ta, len(report)))
