#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《玄铁战纪》素材生成脚本
生成项目所需的占位图片资源
"""

import os
import sys
from PIL import Image, ImageDraw, ImageFont
import json

# 项目根目录
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GENERATED_DIR = os.path.join(PROJECT_ROOT, "client", "assets", "resources", "art", "generated")

# 颜色定义
COLORS = {
    "black_iron": (45, 45, 55),
    "ember_orange": (255, 150, 80),
    "muted_gold": (200, 180, 120),
    "deep_green": (50, 120, 80),
    "violet": (120, 80, 150),
    "cyan": (80, 180, 200),
    "red": (200, 70, 70),
    "teal": (60, 180, 160),
}

# 素材清单
with open(os.path.join(PROJECT_ROOT, "docs", "assets", "image-generation-manifest.json"), "r", encoding="utf-8") as f:
    MANIFEST = json.load(f)


def create_placeholder_image(filepath, width, height, text, bg_color=(45, 45, 55), text_color=(200, 180, 120), transparent=False):
    """创建占位图片"""
    if transparent:
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        # 绘制一个半透明的背景框
        draw.rounded_rectangle([10, 10, width-10, height-10], radius=10, fill=(*bg_color, 200))
    else:
        img = Image.new("RGB", (width, height), bg_color)
        draw = ImageDraw.Draw(img)

    # 尝试使用系统字体
    try:
        font_size = min(width, height) // 6
        try:
            font = ImageFont.truetype("msyh.ttc", font_size)  # Windows微软雅黑
        except:
            try:
                font = ImageFont.truetype("arial.ttf", font_size)
            except:
                font = ImageFont.load_default()
    except:
        font = ImageFont.load_default()

    # 绘制文本
    text_bbox = draw.textbbox((0, 0), text, font=font)
    text_width = text_bbox[2] - text_bbox[0]
    text_height = text_bbox[3] - text_bbox[1]

    x = (width - text_width) // 2
    y = (height - text_height) // 2

    draw.text((x, y), text, fill=text_color, font=font)

    # 绘制装饰边框
    draw.rounded_rectangle([5, 5, width-5, height-5], radius=8, outline=COLORS["muted_gold"], width=3)

    # 保存图片
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    img.save(filepath)
    print(f"✓ 生成: {filepath}")


def generate_all_assets():
    """生成所有素材"""
    print("=" * 60)
    print("《玄铁战纪》素材生成工具")
    print("=" * 60)
    print()

    for item in MANIFEST["items"]:
        item_id = item["id"]
        filename = item["fileName"]
        directory = item["directory"]
        size_str = item["size"]
        format = item["format"]
        priority = item["priority"]
        background = item.get("background", "transparent")

        # 解析尺寸
        width, height = map(int, size_str.split("x"))

        # 构建文件路径
        filepath = os.path.join(GENERATED_DIR, directory, filename)

        # 根据文件类型确定是否透明
        transparent = background == "transparent" or filename.endswith(".png")

        # 根据优先级选择颜色
        if priority == "P0":
            bg_color = COLORS["black_iron"]
            text_color = COLORS["ember_orange"]
        elif priority == "P1":
            bg_color = (50, 55, 65)
            text_color = COLORS["muted_gold"]
        else:
            bg_color = (55, 60, 70)
            text_color = COLORS["cyan"]

        # 创建图片
        create_placeholder_image(
            filepath=filepath,
            width=width,
            height=height,
            text=item_id,
            bg_color=bg_color,
            text_color=text_color,
            transparent=transparent
        )

    print()
    print("=" * 60)
    print("素材生成完成！")
    print("=" * 60)


if __name__ == "__main__":
    try:
        generate_all_assets()
    except Exception as e:
        print(f"错误: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
