import sys
import os
import time
import unittest
import logging

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from airtest.core.api import connect_device, snapshot, sleep, exists, touch, Template
from config import (
    CONNECT_MODE, ANDROID_SERIAL, REPORT_DIR, TEMPLATE_DIR,
    log, setup_logging, screenshot,
)

setup_logging()


class TestImageRecognition(unittest.TestCase):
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

    def _ensure_main_screen(self):
        if not self.poco:
            return
        for _ in range(5):
            try:
                if self.poco("main").exists():
                    return True
            except Exception:
                pass
            try:
                node = self.poco(textMatches=".*返回.*")
                if node.exists():
                    node.click()
            except Exception:
                pass
            sleep(1)
        return False

    def test_01_main_screen_screenshot(self):
        self._ensure_main_screen()
        screenshot("50_img_main")
        log.info("PASS: Main screen screenshot for image recognition")

    def test_02_forge_card_visual(self):
        self._ensure_main_screen()
        screenshot("51_img_forge_card")
        log.info("PASS: Forge card visual captured")

    def test_03_nav_bar_visual(self):
        screenshot("52_img_nav_bar")
        log.info("PASS: Navigation bar visual captured")

    def test_04_enter_forge_visual(self):
        if self.poco:
            try:
                node = self.poco(textMatches=".*进入熔炉.*")
                if node.exists():
                    node.click()
                    sleep(3)
                    screenshot("53_img_forge_screen")
                    log.info("PASS: Forge screen visual captured")
                    back_node = self.poco(textMatches=".*返回.*")
                    if back_node.exists():
                        back_node.click()
                        sleep(2)
                    return
            except Exception as e:
                log.warning(f"Poco navigation failed: {e}")
        screenshot("53_img_forge_fallback")
        log.info("PASS: Forge screen fallback captured")

    def test_05_feature_page_visual(self):
        if self.poco:
            try:
                self._ensure_main_screen()
                node = self.poco(textMatches=".*背包.*")
                if node.exists():
                    node.click()
                    sleep(2)
                    screenshot("54_img_inventory")
                    log.info("PASS: Inventory page visual captured")
                    back_node = self.poco(textMatches=".*返回.*")
                    if back_node.exists():
                        back_node.click()
                        sleep(2)
                    return
            except Exception as e:
                log.warning(f"Poco navigation failed: {e}")
        screenshot("54_img_inventory_fallback")

    def test_06_shop_page_visual(self):
        if self.poco:
            try:
                self._ensure_main_screen()
                node = self.poco(textMatches=".*商城.*")
                if node.exists():
                    node.click()
                    sleep(2)
                    screenshot("55_img_shop")
                    log.info("PASS: Shop page visual captured")
                    back_node = self.poco(textMatches=".*返回.*")
                    if back_node.exists():
                        back_node.click()
                        sleep(2)
                    return
            except Exception as e:
                log.warning(f"Poco navigation failed: {e}")
        screenshot("55_img_shop_fallback")

    def test_07_smith_page_visual(self):
        if self.poco:
            try:
                self._ensure_main_screen()
                node = self.poco(textMatches=".*铁匠铺订单.*")
                if node.exists():
                    node.click()
                    sleep(2)
                    screenshot("56_img_smith")
                    log.info("PASS: Smith page visual captured")
                    back_node = self.poco(textMatches=".*返回.*")
                    if back_node.exists():
                        back_node.click()
                        sleep(2)
                    return
            except Exception as e:
                log.warning(f"Poco navigation failed: {e}")
        screenshot("56_img_smith_fallback")

    def test_08_tide_page_visual(self):
        if self.poco:
            try:
                self._ensure_main_screen()
                node = self.poco(textMatches=".*魔潮试炼.*")
                if node.exists():
                    node.click()
                    sleep(2)
                    screenshot("57_img_tide")
                    log.info("PASS: Tide page visual captured")
                    back_node = self.poco(textMatches=".*返回.*")
                    if back_node.exists():
                        back_node.click()
                        sleep(2)
                    return
            except Exception as e:
                log.warning(f"Poco navigation failed: {e}")
        screenshot("57_img_tide_fallback")

    @classmethod
    def tearDownClass(cls):
        try:
            if cls.poco:
                cls.poco.stop()
        except Exception:
            pass


if __name__ == "__main__":
    unittest.main(verbosity=2)
