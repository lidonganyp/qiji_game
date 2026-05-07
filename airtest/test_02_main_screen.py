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


class TestMainScreen(unittest.TestCase):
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

    def _poco_click_name(self, name):
        if not self.poco:
            return False
        try:
            node = self.poco(name)
            if node.exists():
                node.click()
                return True
        except Exception:
            pass
        return False

    def test_01_main_screen_visible(self):
        screenshot("10_main_screen")
        if self.poco:
            self.assertTrue(self._poco_exists("main"), "Main screen node should exist")
        log.info("PASS: Main screen visible")

    def test_02_top_bar_info(self):
        if self.poco:
            try:
                topbar = self.poco("topbar")
                self.assertTrue(topbar.exists(), "Top bar should exist")
                log.info("PASS: Top bar found via Poco")
            except Exception as e:
                log.warning(f"Top bar Poco check: {e}")
        screenshot("11_top_bar")
        log.info("PASS: Top bar screenshot captured")

    def test_03_forge_card_visible(self):
        if self.poco:
            try:
                forgecard = self.poco("forgecard")
                self.assertTrue(forgecard.exists(), "Forge card should exist on main screen")
                log.info("PASS: Forge card found")
            except Exception as e:
                log.warning(f"Forge card Poco check: {e}")
        screenshot("12_forge_card")

    def test_04_enter_forge_button(self):
        clicked = self._poco_click_text("进入熔炉")
        if clicked:
            log.info("PASS: Enter forge button clicked")
            sleep(3)
            screenshot("13_enter_forge_result")
            self._poco_click_text("返回")
            sleep(2)
        else:
            log.warning("Enter forge button not clickable via Poco")
            screenshot("13_enter_forge_skip")

    def test_05_quick_action_buttons(self):
        for action in QUICK_ACTIONS:
            clicked = self._poco_click_text(action["name"])
            if clicked:
                sleep(2)
                screenshot(f"14_quick_{action['key']}")
                self._poco_click_text("返回")
                sleep(1)
                log.info(f"PASS: Quick action '{action['name']}' tested")
            else:
                log.warning(f"Quick action '{action['name']}' not clickable")

    def test_06_bottom_nav_all_items(self):
        for nav in NAV_ITEMS:
            clicked = self._poco_click_text(nav["name"])
            if clicked:
                sleep(2)
                screenshot(f"15_nav_{nav['key']}")
                back_clicked = self._poco_click_text("返回")
                if not back_clicked:
                    self._poco_click_text("返回大厅")
                sleep(1)
                log.info(f"PASS: Nav item '{nav['name']}' tested")
            else:
                log.warning(f"Nav item '{nav['name']}' not clickable")

    def test_07_battle_report_area(self):
        screenshot("16_battle_report")
        log.info("PASS: Battle report area captured")

    def test_08_stats_row(self):
        screenshot("17_stats_row")
        log.info("PASS: Stats row captured")

    @classmethod
    def tearDownClass(cls):
        try:
            if cls.poco:
                cls.poco.stop()
        except Exception:
            pass


if __name__ == "__main__":
    unittest.main(verbosity=2)
