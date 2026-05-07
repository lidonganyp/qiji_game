import sys
import os
import time
import unittest
import logging
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import REPORT_DIR, log, setup_logging

setup_logging()

TEST_MODULES = [
    ("test_01_launch", "TestGameLaunch"),
    ("test_02_main_screen", "TestMainScreen"),
    ("test_03_forge_flow", "TestForgeFlow"),
    ("test_04_feature_pages", "TestFeaturePages"),
    ("test_05_image_recognition", "TestImageRecognition"),
]


def run_all_tests():
    os.makedirs(REPORT_DIR, exist_ok=True)

    loader = unittest.TestLoader()
    suite = unittest.TestSuite()

    for module_name, class_name in TEST_MODULES:
        try:
            __import__(module_name)
            module = sys.modules[module_name]
            test_class = getattr(module, class_name)
            module_suite = loader.loadTestsFromTestCase(test_class)
            suite.addTests(module_suite)
            log.info(f"Loaded test module: {module_name}.{class_name}")
        except Exception as e:
            log.warning(f"Failed to load test module {module_name}.{class_name}: {e}")

    total = suite.countTestCases()
    log.info(f"Total test cases: {total}")

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    report_file = os.path.join(REPORT_DIR, f"test_report_{timestamp}.txt")

    with open(report_file, "w", encoding="utf-8") as f:
        runner = unittest.TextTestRunner(verbosity=2, stream=f)
        log.info(f"Running tests... Report: {report_file}")
        result = runner.run(suite)

    log.info("=" * 60)
    log.info(f"Tests run: {result.testsRun}")
    log.info(f"Failures: {len(result.failures)}")
    log.info(f"Errors: {len(result.errors)}")
    log.info(f"Skipped: {len(result.skipped)}")
    log.info("=" * 60)

    if result.failures:
        log.info("FAILURES:")
        for test, traceback in result.failures:
            log.info(f"  {test}: {traceback[:200]}")

    if result.errors:
        log.info("ERRORS:")
        for test, traceback in result.errors:
            log.info(f"  {test}: {traceback[:200]}")

    print(f"\n{'='*60}")
    print(f"Test Report: {report_file}")
    print(f"Tests run: {result.testsRun}")
    print(f"Failures: {len(result.failures)}")
    print(f"Errors: {len(result.errors)}")
    print(f"Skipped: {len(result.skipped)}")
    print(f"{'='*60}")

    success = result.wasSuccessful()
    if success:
        print("ALL TESTS PASSED!")
    else:
        print("SOME TESTS FAILED - Check report for details")

    return success


if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
