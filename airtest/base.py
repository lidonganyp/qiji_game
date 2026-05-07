import os
import time
import logging
from airtest.core.api import (
    connect_device,
    start_app,
    stop_app,
    snapshot,
    touch,
    wait,
    exists,
    sleep,
    keyevent,
    home,
    swipe,
    text,
)
from airtest.core.error import TargetNotFoundError
from airtest.core.helper import G
from poco.drivers.unity3d import UnityPoco

from config import (
    CONNECT_MODE,
    ANDROID_SERIAL,
    COCOS_PREVIEW_URL,
    GAME_LOAD_TIMEOUT,
    TEMPLATE_DIR,
    REPORT_DIR,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
log = logging.getLogger("qiji")


class GameTestBase:
    def __init__(self):
        self.device = None
        self.poco = None

    def connect(self):
        if CONNECT_MODE == "android":
            if not ANDROID_SERIAL:
                raise RuntimeError("ANDROID_SERIAL is required for android mode")
            uri = f"Android:///{ANDROID_SERIAL}"
            self.device = connect_device(uri)
            self.poco = UnityPoco()
        elif CONNECT_MODE == "windows":
            uri = f"Windows:///?title_re=Cocos Creator|Chrome"
            self.device = connect_device(uri)
            self.poco = UnityPoco()
        elif CONNECT_MODE == "browser":
            uri = f"Windows:///?title_re=Chrome|Edge|Firefox"
            self.device = connect_device(uri)
            self.poco = UnityPoco()
        else:
            raise ValueError(f"Unknown CONNECT_MODE: {CONNECT_MODE}")

        log.info(f"Connected via {CONNECT_MODE}, device={self.device}")
        return self.device

    def wait_for_game_loaded(self, timeout=GAME_LOAD_TIMEOUT):
        log.info(f"Waiting for game to load (timeout={timeout}s)...")
        start_time = time.time()
        while time.time() - start_time < timeout:
            try:
                if self.poco and self.poco("root").exists():
                    log.info("Game UI root detected, game loaded!")
                    return True
            except Exception:
                pass
            try:
                snapshot(os.path.join(REPORT_DIR, "loading_check.png"))
            except Exception:
                pass
            sleep(1)

        log.warning(f"Game did not load within {timeout}s")
        return False

    def take_screenshot(self, name):
        path = os.path.join(REPORT_DIR, f"{name}.png")
        try:
            snapshot(path)
            log.info(f"Screenshot saved: {path}")
        except Exception as e:
            log.warning(f"Failed to take screenshot: {e}")
        return path

    def find_and_touch(self, template_name, timeout=10, **kwargs):
        tpl_path = os.path.join(TEMPLATE_DIR, f"{template_name}.png")
        if not os.path.exists(tpl_path):
            log.warning(f"Template not found: {tpl_path}")
            return False
        try:
            pos = wait(Template(tpl_path), timeout=timeout, **kwargs)
            touch(pos)
            log.info(f"Touched template: {template_name}")
            return True
        except TargetNotFoundError:
            log.warning(f"Template not found on screen: {template_name}")
            return False

    def find_text_and_touch(self, text_str, timeout=10):
        if not self.poco:
            log.warning("Poco not initialized, cannot find text")
            return False
        try:
            node = self.poco(textMatches=f".*{text_str}.*")
            if node.exists():
                node.click()
                log.info(f"Touched text node: {text_str}")
                return True
            else:
                log.warning(f"Text not found: {text_str}")
                return False
        except Exception as e:
            log.warning(f"Error finding text '{text_str}': {e}")
            return False

    def assert_screen(self, screen_name, timeout=10):
        log.info(f"Asserting screen: {screen_name}")
        if self.poco:
            try:
                node = self.poco(screen_name)
                if node.exists():
                    log.info(f"Screen '{screen_name}' found via Poco")
                    return True
            except Exception:
                pass

        tpl_path = os.path.join(TEMPLATE_DIR, f"screen_{screen_name}.png")
        if os.path.exists(tpl_path):
            try:
                wait(Template(tpl_path), timeout=timeout)
                log.info(f"Screen '{screen_name}' found via image")
                return True
            except TargetNotFoundError:
                pass

        log.warning(f"Screen '{screen_name}' not found")
        self.take_screenshot(f"assert_fail_{screen_name}")
        return False

    def disconnect(self):
        log.info("Disconnecting from device")
        try:
            if self.poco:
                self.poco.stop()
        except Exception:
            pass


from airtest.core.cv import Template
