import os
import sys
import time
import logging
from datetime import datetime

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AIRTEST_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_DIR = os.path.join(AIRTEST_DIR, "templates")
REPORT_DIR = os.path.join(AIRTEST_DIR, "reports")

COCOS_PREVIEW_URL = "http://localhost:7456"

CONNECT_MODE = os.environ.get("AIRTEST_CONNECT_MODE", "windows")
ANDROID_SERIAL = os.environ.get("ANDROID_SERIAL", "")

GAME_LOAD_TIMEOUT = 60
NAVIGATION_TIMEOUT = 10

DESIGN_W = 720
DESIGN_H = 1280

NAV_ITEMS = [
    {"name": "装备", "key": "equipment"},
    {"name": "背包", "key": "inventory"},
    {"name": "技能", "key": "skill"},
    {"name": "地图", "key": "map"},
    {"name": "副本", "key": "dungeon"},
    {"name": "行会", "key": "guild"},
    {"name": "商城", "key": "shop"},
]

QUICK_ACTIONS = [
    {"name": "铁匠铺订单", "key": "smith"},
    {"name": "魔潮试炼", "key": "tide"},
]

os.makedirs(TEMPLATE_DIR, exist_ok=True)
os.makedirs(REPORT_DIR, exist_ok=True)

log = logging.getLogger("qiji.airtest")


def setup_logging():
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    fh = logging.FileHandler(os.path.join(REPORT_DIR, f"run_{ts}.log"), encoding="utf-8")
    fh.setFormatter(logging.Formatter("%(asctime)s [%(levelname)s] %(message)s"))
    logging.getLogger().addHandler(fh)
    logging.getLogger().setLevel(logging.DEBUG)


def screenshot(name):
    from airtest.core.api import snapshot
    path = os.path.join(REPORT_DIR, f"{name}.png")
    try:
        snapshot(path)
        log.info(f"Screenshot: {path}")
    except Exception as e:
        log.warning(f"Screenshot failed: {e}")
    return path
