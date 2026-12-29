import os, glob
from PIL import Image

files = sorted(glob.glob('client/assets/images/**/*.*', recursive=True) +
               glob.glob('client/assets/resources/**/*.*', recursive=True))
tot = 0.0
for p in files:
    try:
        im = Image.open(p)
        s = os.path.getsize(p) / 1048576
        tot += s
        rel = p.replace('\\', '/')
        print('%-58s %-5s %-5s %sx%-5s %.2fMB' % (rel, im.format, im.mode, im.size[0], im.size[1], s))
    except Exception as e:
        print(p, 'ERR', e)
print('TOTAL %.1f MB in %d files' % (tot, len(files)))
