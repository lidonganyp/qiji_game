#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《玄铁战纪》SVG转PNG脚本 - 简化版本
使用svglib和reportlab
"""

import os
import sys
import json
from PIL import Image

try:
    from svglib.svglib import svg2rlg
    from reportlab.graphics import renderPM
    HAS_SVGLIB = True
except ImportError:
    HAS_SVGLIB = False

try:
    import svg2png
    HAS_SVG2PNG = True
except ImportError:
    HAS_SVG2PNG = False

# 项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art")
GENERATED_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art", "generated")

# 素材清单
with open(os.path.join(PROJECT_ROOT, "docs", "assets", "image-generation-manifest.json"), "r", encoding="utf-8") as f:
    MANIFEST = json.load(f)

# 现有SVG文件映射
SVG_MAPPING = {
    "icon_forge.png": "icons/icon_forge.svg",
    "icon_world_tree.png": "icons/icon_world_tree.svg",
    "icon_build_crit.png": "icons/icon_build_crit.svg",
    "icon_build_leech.png": "icons/icon_build_leech.svg",
    "icon_build_fire_rain.png": "icons/icon_build_fire_rain.svg",
    "icon_build_counter.png": "icons/icon_build_counter.svg",
    "icon_legendary_drop.png": "icons/icon_legendary_drop.svg",
    "icon_smith_order.png": "icons/icon_smith_order.svg",
    "icon_tide_trial.png": "icons/icon_tide_trial.svg",
    "icon_world_boss.png": "icons/icon_world_boss.svg",
    "ui_equipment_card.png": "ui/ui_equipment_card.svg",
    "ui_share_card_bg.png": "ui/ui_share_card_bg.svg",
    "map_brave_forest.webp": "maps/map_brave_forest.svg",
    "map_frozen_gorge.webp": "maps/map_frozen_gorge.svg",
    "map_demon_rift.webp": "maps/map_demon_rift.svg",
}


def convert_with_svglib(svg_path, output_path, width, height, opaque=False):
    """使用svglib转换"""
    try:
        drawing = svg2rlg(svg_path)

        # 调整尺寸
        scale_x = width / drawing.width
        scale_y = height / drawing.height
        drawing.width = width
        drawing.height = height
        drawing.scale(scale_x, scale_y)

        # 渲染为PNG
        renderPM.drawToFile(drawing, output_path, fmt="PNG", dpi=300)

        # 处理不透明背景
        if opaque:
            img = Image.open(output_path)
            if img.mode in ('RGBA', 'LA'):
                background = Image.new('RGB', img.size, (45, 45, 55))
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[3])
                else:
                    background.paste(img, mask=img.split()[1])
                background.save(output_path, 'PNG')
            elif img.mode == 'P':
                img = img.convert('RGBA')
                background = Image.new('RGB', img.size, (45, 45, 55))
                background.paste(img, mask=img.split()[3])
                background.save(output_path, 'PNG')

        print(f"✓ 转换: {os.path.basename(svg_path)} -> {os.path.basename(output_path)}")
        return True
    except Exception as e:
        print(f"✗ 转换失败: {svg_path} - {e}")
        return False


def convert_existing_svgs():
    """转换现有的SVG文件"""
    print("=" * 60)
    print("《玄铁战纪》SVG转PNG工具")
    print("=" * 60)
    print()

    # 检查可用的库
    has_lib = HAS_SVGLIB or HAS_SVG2PNG
    if not has_lib:
        print("正在安装 svglib 和 reportlab...")
        import subprocess
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "svglib", "reportlab"])
            from svglib.svglib import svg2rlg
            from reportlab.graphics import renderPM
            has_lib = True
        except Exception as e:
            print(f"安装失败: {e}")
            print("请手动运行: pip install svglib reportlab")
            return

    converted_count = 0

    for item in MANIFEST["items"]:
        filename = item["fileName"]
        directory = item["directory"]
        size_str = item["size"]
        background = item.get("background", "transparent")

        width, height = map(int, size_str.split("x"))
        output_path = os.path.join(GENERATED_DIR, directory, filename)

        # 对于WebP格式，先生成PNG再转换
        actual_output = output_path
        if filename.endswith(".webp"):
            actual_output = output_path.replace(".webp", ".png")

        # 检查是否有对应的SVG
        if filename in SVG_MAPPING:
            svg_path = os.path.join(SVG_DIR, SVG_MAPPING[filename])
            if os.path.exists(svg_path):
                opaque = background == "opaque"
                try:
                    from svglib.svglib import svg2rlg
                    from reportlab.graphics import renderPM
                    if convert_with_svglib(svg_path, actual_output, width, height, opaque):
                        converted_count += 1
                        # 如果是WebP，转换格式
                        if filename.endswith(".webp"):
                            img = Image.open(actual_output)
                            img.save(output_path, "WEBP", quality=85)
                            os.remove(actual_output)
                        continue
                except Exception as e:
                    print(f"✗ 转换失败: {svg_path} - {e}")
                    continue

        print(f"- 跳过: {filename} (无对应SVG)")

    print()
    print(f"成功转换 {converted_count} 个文件！")
    print("=" * 60)


if __name__ == "__main__":
    try:
        convert_existing_svgs()
    except Exception as e:
        print(f"错误: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
