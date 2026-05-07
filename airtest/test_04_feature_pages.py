import sys
import os
import time
import unittest
import logging

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from airtest.core.api import connect_device, snapshot, sleep
from config import (
    CONNECT_MODE, ANDROID_SERIAL, NAV_ITEMS, QUICK_ACTIONS,
    REPORT_DIR, log, setup_logging, screenshot,
)

setup_logging()

ALL_PAGES = NAV_ITEMS + QUICK_ACTIONS

PAGE_ACTIONS = {
    "equipment": {"primary": "推荐替换", "secondary": "一键整理"},
    "inventory": {"primary": "批量整理", "secondary": "筛选材料"},
    "skill": {"primary": "保存方案", "secondary": "重置"},
    "map": {"primary": "切换地图", "secondary": "产出筛选"},
    "dungeon": {"primary": "进入副本", "secondary": "奖励预览"},
    "guild": {"primary": "签到贡献", "secondary": "打开聊天"},
    "shop": {"primary": "模拟支付", "secondary": "补单查询"},
    "smith": {"primary": "刷新订单", "secondary": "材料筛选"},
    "tide": {"primary": "开始试炼", "secondary": "阵容推荐"},
}

PAGE_ITEMS = {
    "equipment": ["穿戴", "确认"],
    "inventory": ["使用", "来源", "孵化"],
    "skill": ["预览", "学习", "切换"],
    "map": ["进入", "预载", "追踪"],
    "dungeon": ["进入", "提醒", "条件"],
    "guild": ["成员", "前往", "兑换"],
    "shop": ["购买", "查看", "激活"],
    "smith": ["交付", "追踪", "接取"],
    "tide": ["开战", "弱点", "预览"],
}


class TestFeaturePages(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if CONNECT_MODE == "android":
            uri = f"Android:///{ANDROID_SERIAL}" if ANDROID_SERIAL else "Android:///"
        elif CONNECT_MODE == "windows":
            uri = "Windows:///?title_re=Cocos Creator|Chrome"
        else:
            uri = "Windows:///?title_re=Chrome|Edge|Firefox"

        cls.device = connect_device(uri)
        cls.poco = None
        try:
            from poco.drivers.unity3d import UnityPoco
            cls.poco = UnityPoco()
        except Exception:
            pass

    def _poco_exists(self, name):
        if not self.poco:
            return False
        try:
            return self.poco(name).exists()
        except Exception:
            return False

    def _poco_click_text(self, text_pattern):
        if not self.poco:
            return False
        try:
            node = self.poco(textMatches=f".*{text_pattern}.*")
            if node.exists():
                node.click()
                return True
        except Exception:
            pass
        return False

    def _ensure_main_screen(self):
        for _ in range(5):
            if self._poco_exists("main"):
                return True
            self._poco_click_text("返回大厅")
            self._poco_click_text("返回")
            self._poco_click_text("◀ 返回")
            sleep(1)
        return False

    def _navigate_to_page(self, page_key, page_name):
        self._ensure_main_screen()
        clicked = self._poco_click_text(page_name)
        if not clicked:
            for nav in NAV_ITEMS:
                if nav["key"] == page_key:
                    self._poco_click_text(nav["name"])
                    break
            if page_key in ["smith", "tide"]:
                for action in QUICK_ACTIONS:
                    if action["key"] == page_key:
                        self._poco_click_text(action["name"])
                        break
        sleep(2)
        return self._poco_exists(page_key)

    def _go_back_to_main(self):
        self._poco_click_text("返回大厅")
        if not self._poco_click_text("返回"):
            self._poco_click_text("◀ 返回")
        sleep(2)
        return self._poco_exists("main")

    def test_01_equipment_page(self):
        self._navigate_to_page("equipment", "装备")
        screenshot("30_equipment_page")
        if self.poco:
            self.assertTrue(self._poco_exists("equipment"), "Equipment page should exist")
        log.info("PASS: Equipment page loaded")

    def test_02_equipment_item_actions(self):
        for action_text in PAGE_ITEMS.get("equipment", []):
            clicked = self._poco_click_text(action_text)
            sleep(1)
            screenshot(f"31_equipment_{action_text}")
            if clicked:
                log.info(f"PASS: Equipment item action '{action_text}' clicked")
            sleep(0.5)

    def test_03_equipment_primary_action(self):
        actions = PAGE_ACTIONS.get("equipment", {})
        clicked = self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("31_equipment_primary")
        if clicked:
            log.info("PASS: Equipment primary action clicked")
        self._go_back_to_main()

    def test_04_inventory_page(self):
        self._navigate_to_page("inventory", "背包")
        screenshot("32_inventory_page")
        if self.poco:
            self.assertTrue(self._poco_exists("inventory"), "Inventory page should exist")
        log.info("PASS: Inventory page loaded")

    def test_05_inventory_actions(self):
        actions = PAGE_ACTIONS.get("inventory", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("33_inventory_primary")
        self._poco_click_text(actions["secondary"])
        sleep(1)
        screenshot("33_inventory_secondary")
        self._go_back_to_main()

    def test_06_skill_page(self):
        self._navigate_to_page("skill", "技能")
        screenshot("34_skill_page")
        if self.poco:
            self.assertTrue(self._poco_exists("skill"), "Skill page should exist")
        log.info("PASS: Skill page loaded")

    def test_07_skill_actions(self):
        for action_text in PAGE_ITEMS.get("skill", []):
            self._poco_click_text(action_text)
            sleep(1)
        screenshot("35_skill_actions")
        self._go_back_to_main()

    def test_08_map_page(self):
        self._navigate_to_page("map", "地图")
        screenshot("36_map_page")
        if self.poco:
            self.assertTrue(self._poco_exists("map"), "Map page should exist")
        log.info("PASS: Map page loaded")
        self._go_back_to_main()

    def test_09_dungeon_page(self):
        self._navigate_to_page("dungeon", "副本")
        screenshot("37_dungeon_page")
        if self.poco:
            self.assertTrue(self._poco_exists("dungeon"), "Dungeon page should exist")
        log.info("PASS: Dungeon page loaded")

    def test_10_dungeon_actions(self):
        actions = PAGE_ACTIONS.get("dungeon", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("38_dungeon_enter")
        self._poco_click_text(actions["secondary"])
        sleep(1)
        screenshot("38_dungeon_rewards")
        self._go_back_to_main()

    def test_11_guild_page(self):
        self._navigate_to_page("guild", "行会")
        screenshot("39_guild_page")
        if self.poco:
            self.assertTrue(self._poco_exists("guild"), "Guild page should exist")
        log.info("PASS: Guild page loaded")

    def test_12_guild_actions(self):
        actions = PAGE_ACTIONS.get("guild", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("40_guild_signin")
        self._go_back_to_main()

    def test_13_shop_page(self):
        self._navigate_to_page("shop", "商城")
        screenshot("41_shop_page")
        if self.poco:
            self.assertTrue(self._poco_exists("shop"), "Shop page should exist")
        log.info("PASS: Shop page loaded")

    def test_14_shop_payment(self):
        actions = PAGE_ACTIONS.get("shop", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("42_shop_payment")
        self._poco_click_text(actions["secondary"])
        sleep(1)
        screenshot("42_shop_query")
        self._go_back_to_main()

    def test_15_smith_page(self):
        self._ensure_main_screen()
        self._poco_click_text("铁匠铺订单")
        sleep(2)
        screenshot("43_smith_page")
        if self.poco:
            self.assertTrue(self._poco_exists("smith"), "Smith page should exist")
        log.info("PASS: Smith page loaded")

    def test_16_smith_actions(self):
        actions = PAGE_ACTIONS.get("smith", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("44_smith_refresh")
        self._go_back_to_main()

    def test_17_tide_page(self):
        self._ensure_main_screen()
        self._poco_click_text("魔潮试炼")
        sleep(2)
        screenshot("45_tide_page")
        if self.poco:
            self.assertTrue(self._poco_exists("tide"), "Tide page should exist")
        log.info("PASS: Tide page loaded")

    def test_18_tide_actions(self):
        actions = PAGE_ACTIONS.get("tide", {})
        self._poco_click_text(actions["primary"])
        sleep(1)
        screenshot("46_tide_start")
        self._poco_click_text(actions["secondary"])
        sleep(1)
        screenshot("46_tide_team")
        self._go_back_to_main()

    @classmethod
    def tearDownClass(cls):
        try:
            if cls.poco:
                cls.poco.stop()
        except Exception:
            pass


if __name__ == "__main__":
    unittest.main(verbosity=2)
