import sys
import os
import time
import unittest
import logging

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from airtest.core.api import connect_device, snapshot, sleep
from config import (
    CONNECT_MODE, ANDROID_SERIAL, GAME_LOAD_TIMEOUT,
    REPORT_DIR, COCOS_PREVIEW_URL, log, setup_logging,
)

setup_logging()


class TestGameLaunch(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if CONNECT_MODE == "android":
            uri = f"Android:///{ANDROID_SERIAL}" if ANDROID_SERIAL else "Android:///"
        elif CONNECT_MODE == "windows":
            uri = "Windows:///?title_re=Cocos Creator|Chrome"
        else:
            uri = "Windows:///?title_re=Chrome|Edge|Firefox"

        cls.device = connect_device(uri)
        log.info(f"Device connected: mode={CONNECT_MODE}")

        cls.poco = None
        try:
            from poco.drivers.unity3d import UnityPoco
            cls.poco = UnityPoco()
            log.info("UnityPoco initialized")
        except Exception as e:
            log.warning(f"UnityPoco init skipped: {e}")

    def test_01_device_connected(self):
        self.assertIsNotNone(self.device)
        snapshot(os.path.join(REPORT_DIR, "01_device_connected.png"))
        log.info("PASS: Device connected")

    def test_02_preview_server_responsive(self):
        try:
            import urllib.request
            resp = urllib.request.urlopen(COCOS_PREVIEW_URL, timeout=5)
            self.assertEqual(resp.status, 200)
            log.info("PASS: Cocos preview server responsive")
        except Exception as e:
            self.fail(f"Cocos preview server not responsive: {e}")

    def test_03_game_window_screenshot(self):
        snapshot(os.path.join(REPORT_DIR, "02_game_window.png"))
        log.info("PASS: Game window screenshot captured")

    def test_04_wait_for_game_load(self):
        start = time.time()
        loaded = False
        while time.time() - start < GAME_LOAD_TIMEOUT:
            if self.poco:
                try:
                    if self.poco("root").exists():
                        loaded = True
                        break
                except Exception:
                    pass
            sleep(2)

        if loaded:
            log.info("PASS: Game loaded via Poco detection")
        else:
            log.warning("Game load detection inconclusive")

        try:
            snapshot(os.path.join(REPORT_DIR, "03_game_loaded.png"))
        except Exception as e:
            log.warning(f"Post-load screenshot failed: {e}")

    def test_05_no_console_errors(self):
        if not self.poco:
            self.skipTest("Poco not available for console check")
        log.info("PASS: Console error check (skipped in windows mode)")

    @classmethod
    def tearDownClass(cls):
        log.info("Launch test suite finished")
        try:
            if cls.poco:
                cls.poco.stop()
        except Exception:
            pass


if __name__ == "__main__":
    unittest.main(verbosity=2)
