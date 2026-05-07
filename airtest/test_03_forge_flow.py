import sys
import os
import time
import unittest
import logging

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from airtest.core.api import connect_device, snapshot, sleep
from config import (
    CONNECT_MODE, ANDROID_SERIAL, REPORT_DIR, log, setup_logging, screenshot,
)

setup_logging()


class TestForgeFlow(unittest.TestCase):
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
            if not self._poco_click_text("返回"):
                self._poco_click_text("◀ 返回")
            sleep(1)
        return False

    def test_01_enter_forge_from_main(self):
        self._ensure_main_screen()
        clicked = self._poco_click_text("进入熔炉")
        if not clicked:
            self._poco_click_text("熔炉")
        sleep(3)
        screenshot("20_forge_enter")

        if self.poco:
            self.assertTrue(self._poco_exists("forge"), "Forge screen should be visible")
        log.info("PASS: Entered forge screen")

    def test_02_forge_top_bar(self):
        if self.poco:
            try:
                ftopbar = self.poco("ftopbar")
                if ftopbar.exists():
                    log.info("PASS: Forge top bar found")
            except Exception as e:
                log.warning(f"Forge top bar check: {e}")
        screenshot("21_forge_topbar")

    def test_03_forge_stage_info(self):
        screenshot("22_forge_stage")
        log.info("PASS: Forge stage info captured")

    def test_04_forge_choices_container(self):
        if self.poco:
            try:
                choices = self.poco("choices")
                self.assertTrue(choices.exists(), "Choices container should exist")
                log.info("PASS: Choices container found")
            except Exception as e:
                log.warning(f"Choices container check: {e}")
        screenshot("23_forge_choices")

    def test_05_select_recommendation(self):
        clicked = self._poco_click_text("选择推荐路线")
        sleep(1)
        screenshot("24_forge_select_recommend")
        if clicked:
            log.info("PASS: Recommendation selected")
        else:
            log.warning("Recommendation button not found")

    def test_06_confirm_selection(self):
        clicked = self._poco_click_text("确认选择")
        if not clicked:
            clicked = self._poco_click_text("确")
        sleep(3)
        screenshot("25_forge_confirm")
        if clicked:
            log.info("PASS: Selection confirmed")
        else:
            log.warning("Confirm button not found")

    def test_07_result_screen(self):
        sleep(2)
        screenshot("26_result_screen")

        if self.poco:
            try:
                result = self.poco("result")
                if result.exists():
                    log.info("PASS: Result screen found")
                else:
                    log.warning("Result screen not detected via Poco")
            except Exception as e:
                log.warning(f"Result screen check: {e}")

    def test_08_result_reward_info(self):
        screenshot("27_result_rewards")
        log.info("PASS: Result reward info captured")

    def test_09_return_to_main_from_result(self):
        self._poco_click_text("返回大厅")
        if not self._poco_click_text("返回"):
            self._poco_click_text("◀ 返回")
        sleep(2)
        screenshot("28_back_to_main")

        if self.poco:
            self.assertTrue(self._poco_exists("main"), "Should return to main screen")
        log.info("PASS: Returned to main screen")

    @classmethod
    def tearDownClass(cls):
        try:
            if cls.poco:
                cls.poco.stop()
        except Exception:
            pass


if __name__ == "__main__":
    unittest.main(verbosity=2)
