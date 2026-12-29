#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
玄铁战纪 - 统一风格占位素材生成器（确定性、离线、零外部依赖网络）

生成内容：
  - 36 张文档缺失图片（PNG / WebP）
  - 游戏数据驱动的占位图（怪物 22 / BOSS 8 / 装备 42 / 消耗品 6 / 材料 10 / 技能 / 宠物 7 / 翅膀 4 / 坐骑 5）
  - 19 个音频（MP3 / AAC，本地合成 + imageio-ffmpeg 编码）
  - 15 个 SVG 占位（docs/assets/asset-manifest.json 中登记的路径）
  - 1 个占位字体（TTF，脚本内构造最小合法字体，仅含 ASCII 方块字形）

同时输出：
  - docs/assets/placeholder-manifest.json   机器可读清单（图→用途、音频→场景）
  - client/src/config/placeholderAssets.js  前端引用清单
  - docs/assets/placeholder-assets.md       人读清单 + 替换说明

用法：python scripts/generate_placeholders.py
重复运行会覆盖同名占位文件；真实素材到位后按同名替换即可，无需改代码。
"""

import hashlib
import json
import math
import os
import random
import shutil
import struct
import subprocess
import tempfile
import wave
from datetime import datetime, timezone

from PIL import Image, ImageDraw, ImageFont, PngImagePlugin

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, 'client', 'assets', 'images')
AUDIO_DIR = os.path.join(ROOT, 'client', 'assets', 'audio')
SVG_DIR = os.path.join(ROOT, 'client', 'assets', 'resources', 'art')
FONT_DIR = os.path.join(ROOT, 'client', 'assets', 'fonts')
DOC_ASSETS = os.path.join(ROOT, 'docs', 'assets')
CLIENT_CONFIG = os.path.join(ROOT, 'client', 'src', 'config')

# 统一色板：深色底 + 鎏金/青蓝，和现有暗色 UI 一致
BG = (13, 15, 24)
PANEL = (22, 26, 38)
LINE = (52, 60, 82)
GOLD = (255, 200, 50)
CYAN = (74, 216, 255)
PURPLE = (154, 107, 255)
WHITE = (232, 236, 246)
MUTED = (140, 150, 172)

TRANSPARENT_KINDS = {'icon', 'item', 'skill', 'guild_banner', 'guild_badge'}

# ==================== 图片规格 ====================
# (key, relative_path, width, height, kind, priority, purpose)
IMAGE_SPECS = [
    # 图标 4
    ('icon_world_tree', 'icons/icon_world_tree.png', 256, 256, 'icon', 'P0', '世界树入口 / A-B 分支图标'),
    ('icon_tide_trial', 'icons/icon_tide_trial.png', 256, 256, 'icon', 'P0', '魔潮试炼入口图标'),
    ('icon_smith_order', 'icons/icon_smith_order.png', 256, 256, 'icon', 'P1', '铁匠铺订单入口图标'),
    ('icon_world_boss', 'icons/icon_world_boss.png', 256, 256, 'icon', 'P1', '世界 BOSS 入口与首杀战报图标'),
    # 道具 6
    ('item_jade_premium', 'items/item_jade_premium.png', 256, 256, 'item', 'P0', '仙玉 / 充值货币，支付结果与商城'),
    ('item_blessing_oil', 'items/item_blessing_oil.png', 256, 256, 'item', 'P0', '淬炼保护材料（淬炼页）'),
    ('item_inherit_stone', 'items/item_inherit_stone.png', 256, 256, 'item', 'P0', '装备继承消耗材料（继承页）'),
    ('item_orange_armor', 'items/item_orange_armor.png', 256, 256, 'item', 'P1', '橙装护甲图标，补全橙装武器/护甲双图标'),
    ('item_wing_shard', 'items/item_wing_shard.png', 256, 256, 'item', 'P1', '翅膀升阶碎片（翅膀入口）'),
    ('item_pet_egg', 'items/item_pet_egg.png', 256, 256, 'item', 'P1', '宠物蛋（宠物入口）'),
    # 技能 2
    ('skill_piercing_arrow', 'skills/skill_piercing_arrow.png', 256, 256, 'skill', 'P0', '弓修三选一技能图标'),
    ('skill_chaos_slash', 'skills/skill_chaos_slash.png', 256, 256, 'skill', 'P0', '魔剑仙三选一技能图标'),
    # UI 2
    ('ui_nav_icons_sheet', 'ui/ui_nav_icons_sheet.png', 1024, 256, 'ui_sheet', 'P0', '底栏 7 个导航图标图集（7×128）'),
    ('ui_refine_success_bg', 'ui/ui_refine_success_bg.png', 900, 600, 'ui_panel', 'P0', '淬炼成功弹窗背景'),
    # 商城 4
    ('store_first_charge_card', 'store/store_first_charge_card.png', 1024, 512, 'card', 'P0', '商城首充卡'),
    ('store_monthly_card', 'store/store_monthly_card.png', 1024, 512, 'card', 'P1', '商城月卡'),
    ('store_battle_pass_card', 'store/store_battle_pass_card.png', 1024, 512, 'card', 'P1', '商城战令卡'),
    ('store_growth_fund_card', 'store/store_growth_fund_card.png', 1024, 512, 'card', 'P1', '商城成长基金卡'),
    # NPC 4
    ('npc_blacksmith', 'npc/npc_blacksmith.png', 768, 1024, 'npc', 'P1', '铁匠 / 淬炼 NPC 立绘'),
    ('npc_merchant', 'npc/npc_merchant.png', 768, 1024, 'npc', 'P1', '商人 / 交易行 NPC 立绘'),
    ('npc_guild_steward', 'npc/npc_guild_steward.png', 768, 1024, 'npc', 'P1', '行会管事 NPC 立绘'),
    ('npc_warehouse_keeper', 'npc/npc_warehouse_keeper.png', 768, 1024, 'npc', 'P1', '仓库管理员 NPC 立绘'),
    # 行会 3
    ('guild_banner_icon', 'guild/guild_banner_icon.png', 512, 512, 'guild_banner', 'P1', '行会旗帜 / 徽章图标'),
    ('guild_season_badge', 'guild/guild_season_badge.png', 512, 512, 'guild_badge', 'P1', '赛季徽章'),
    ('guild_siege_card_bg', 'guild/guild_siege_card_bg.png', 1200, 675, 'wide_card', 'P1', '攻城战卡片背景'),
    # 地图 1
    ('map_underground_mine', 'maps/map_underground_mine.webp', 1280, 720, 'map', 'P1', '地下矿洞地图背景（代码暂无 map key，先登记）'),
    # 买量 Keyart 6
    ('keyart_tide_trial_16x9', 'keyart/keyart_tide_trial_16x9.webp', 1920, 1080, 'keyart', 'P0', '买量主素材：魔潮试炼'),
    ('keyart_forge_loot_16x9', 'keyart/keyart_forge_loot_16x9.webp', 1920, 1080, 'keyart', 'P1', '买量：熔炉刷宝'),
    ('keyart_equipment_build_16x9', 'keyart/keyart_equipment_build_16x9.webp', 1920, 1080, 'keyart', 'P1', '买量：装备构筑'),
    ('keyart_equipment_trade_16x9', 'keyart/keyart_equipment_trade_16x9.webp', 1920, 1080, 'keyart', 'P1', '买量：装备交易'),
    ('keyart_smith_order_16x9', 'keyart/keyart_smith_order_16x9.webp', 1920, 1080, 'keyart', 'P1', '买量：铁匠铺订单'),
    ('keyart_guild_season_16x9', 'keyart/keyart_guild_season_16x9.webp', 1920, 1080, 'keyart', 'P1', '买量：行会赛季'),
    # 买量竖版 4
    ('ad_forge_vertical_9x16', 'ads/ad_forge_vertical_9x16.webp', 1080, 1920, 'ad', 'P1', '竖版广告：熔炉'),
    ('ad_equipment_build_vertical_9x16', 'ads/ad_equipment_build_vertical_9x16.webp', 1080, 1920, 'ad', 'P1', '竖版广告：装备构筑'),
    ('ad_tide_clear_vertical_9x16', 'ads/ad_tide_clear_vertical_9x16.webp', 1080, 1920, 'ad', 'P1', '竖版广告：魔潮通关'),
    ('ad_first_charge_vertical_9x16', 'ads/ad_first_charge_vertical_9x16.webp', 1080, 1920, 'ad', 'P0', '竖版广告：首充'),
]

# ==================== 音频规格 ====================
AUDIO_SPECS = [
    # (key, filename, format, duration_sec, priority, scene, timbre)
    ('sfx_forge_enter', 'sfx_forge_enter_01.mp3', 'mp3', 0.70, 'P0', '进入玄铁熔炉', 'forge'),
    ('sfx_choice_select', 'sfx_choice_select_01.mp3', 'mp3', 0.35, 'P0', '三选一构筑确认', 'select'),
    ('sfx_chop_hit', 'sfx_chop_hit_01.mp3', 'mp3', 0.28, 'P0', '砍树 / 主循环点击命中', 'hit'),
    ('sfx_combo_10', 'sfx_combo_10_01.mp3', 'mp3', 0.55, 'P0', '10 连击提示', 'combo'),
    ('sfx_combo_20', 'sfx_combo_20_01.mp3', 'mp3', 0.80, 'P0', '20 连击提示', 'combo_big'),
    ('sfx_drop_orange', 'sfx_drop_orange_01.mp3', 'mp3', 1.20, 'P0', '橙装掉落', 'loot'),
    ('sfx_equip', 'sfx_equip_01.mp3', 'mp3', 0.45, 'P0', '穿戴装备', 'equip'),
    ('sfx_refine_success', 'sfx_refine_success_01.mp3', 'mp3', 0.85, 'P0', '淬炼成功', 'success'),
    ('sfx_refine_fail', 'sfx_refine_fail_01.mp3', 'mp3', 0.60, 'P0', '淬炼失败', 'fail'),
    ('sfx_reward_claim', 'sfx_reward_claim_01.mp3', 'mp3', 0.65, 'P0', '领取奖励', 'reward'),
    ('sfx_boss_intro', 'sfx_boss_intro_01.mp3', 'mp3', 1.20, 'P1', '世界 BOSS 登场', 'boss_intro'),
    ('sfx_boss_phase', 'sfx_boss_phase_01.mp3', 'mp3', 0.90, 'P1', 'BOSS 阶段切换', 'boss_phase'),
    ('sfx_boss_enrage', 'sfx_boss_enrage_01.mp3', 'mp3', 1.00, 'P1', 'BOSS 狂暴', 'boss_enrage'),
    ('sfx_skill_burst', 'sfx_skill_burst_01.mp3', 'mp3', 0.50, 'P1', '技能爆发', 'burst'),
    ('sfx_tide_start', 'sfx_tide_start_01.mp3', 'mp3', 0.90, 'P1', '魔潮试炼开始', 'tide'),
    ('sfx_order_submit', 'sfx_order_submit_01.mp3', 'mp3', 0.55, 'P1', '铁匠铺订单提交', 'submit'),
    ('sfx_dungeon_clear', 'sfx_dungeon_clear_01.mp3', 'mp3', 1.10, 'P1', '副本通关', 'clear'),
    ('bgm_town_darkstone_loop', 'bgm_town_darkstone_loop.aac', 'aac', 12.0, 'P2', '主城 / 城镇循环 BGM', 'bgm_town'),
    ('bgm_boss_battle_loop', 'bgm_boss_battle_loop.aac', 'aac', 12.0, 'P2', 'BOSS 战循环 BGM', 'bgm_boss'),
]

# ==================== SVG 规格（对齐 docs/assets/asset-manifest.json） ====================
SVG_SPECS = [
    ('icon_forge', 'icons/icon_forge.svg', 256, 256, '熔炉入口图标'),
    ('icon_world_tree', 'icons/icon_world_tree.svg', 256, 256, '世界树入口图标'),
    ('icon_build_crit', 'icons/icon_build_crit.svg', 256, 256, '暴击流派图标'),
    ('icon_build_leech', 'icons/icon_build_leech.svg', 256, 256, '吸血流派图标'),
    ('icon_build_fire_rain', 'icons/icon_build_fire_rain.svg', 256, 256, '火雨流派图标'),
    ('icon_build_counter', 'icons/icon_build_counter.svg', 256, 256, '反击流派图标'),
    ('icon_legendary_drop', 'icons/icon_legendary_drop.svg', 256, 256, '传说掉落图标'),
    ('icon_tide_trial', 'icons/icon_tide_trial.svg', 256, 256, '魔潮试炼图标'),
    ('icon_smith_order', 'icons/icon_smith_order.svg', 256, 256, '铁匠铺订单图标'),
    ('icon_world_boss', 'icons/icon_world_boss.svg', 256, 256, '世界 BOSS 图标'),
    ('ui_equipment_card', 'ui/ui_equipment_card.svg', 1024, 512, '装备卡面板'),
    ('ui_share_card_bg', 'ui/ui_share_card_bg.svg', 900, 500, '分享卡背景'),
    ('map_brave_forest', 'maps/map_brave_forest.svg', 1280, 720, '勇者森林地图剪影'),
    ('map_frozen_gorge', 'maps/map_frozen_gorge.svg', 1280, 720, '冰封峡谷地图剪影'),
    ('map_demon_rift', 'maps/map_demon_rift.svg', 1280, 720, '魔渊裂隙地图剪影'),
]

FONT_SPEC = ('xuantie_placeholder', 'xuantie_placeholder.ttf', 'Xuantie Placeholder', '纯占位字体，仅含 ASCII 方块字形；中文回退系统字体')


def stable_seed(text):
    return int(hashlib.md5(text.encode('utf-8')).hexdigest()[:8], 16)


def ensure_dirs():
    for d in (IMG_DIR, AUDIO_DIR, SVG_DIR, FONT_DIR, DOC_ASSETS, CLIENT_CONFIG):
        os.makedirs(d, exist_ok=True)


def font(size):
    return ImageFont.load_default(size=size)


def base_canvas(w, h, transparent, seed):
    if transparent:
        img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    else:
        img = Image.new('RGB', (w, h), BG)
    return img


def draw_backdrop(d, w, h, transparent, seed, accent):
    rnd = random.Random(seed)
    if transparent:
        # 透明素材：只画一个半透明暗色圆角面板，留出 alpha
        pad = int(min(w, h) * 0.06)
        d.rounded_rectangle([pad, pad, w - pad, h - pad], radius=int(min(w, h) * 0.12),
                            fill=(*PANEL, 210), outline=(*accent, 220), width=max(2, int(min(w, h) * 0.02)))
        return
    # 不透明背景：深色底 + 斜向色带 + 细网格，统一风格
    for i in range(0, w, max(8, w // 64)):
        d.line([(i, 0), (i, h)], fill=(*LINE, ), width=1)
    for j in range(0, h, max(8, h // 64)):
        d.line([(0, j), (w, j)], fill=(*LINE, ), width=1)
    for k in range(3):
        x = rnd.randint(-w // 3, w)
        y = rnd.randint(-h // 4, h)
        d.line([(x, y), (x + w, y + h // 3)], fill=(*PANEL, ), width=max(10, w // 40))


def draw_emblem(d, w, h, kind, seed, accent):
    rnd = random.Random(seed)
    cx, cy = w // 2, int(h * 0.46)
    s = min(w, h)
    if kind in ('icon', 'item', 'skill'):
        r = int(s * 0.26)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(*accent, 255), width=max(2, s // 90))
        if kind == 'icon':
            d.polygon([(cx, cy - r * 0.8), (cx + r * 0.5, cy), (cx, cy + r * 0.8), (cx - r * 0.5, cy)],
                      fill=(*accent, 255))
        elif kind == 'item':
            d.rounded_rectangle([cx - r * 0.55, cy - r * 0.55, cx + r * 0.55, cy + r * 0.55],
                                radius=int(r * 0.18), fill=(*accent, 255))
        else:
            d.line([(cx - r * 0.6, cy + r * 0.6), (cx + r * 0.6, cy - r * 0.6)], fill=(*accent, 255),
                   width=max(4, s // 40))
            d.line([(cx - r * 0.6, cy - r * 0.6), (cx + r * 0.6, cy + r * 0.6)], fill=(*GOLD, 255),
                   width=max(2, s // 70))
    elif kind == 'npc':
        r = int(s * 0.16)
        d.ellipse([cx - r, cy - r * 1.6, cx + r, cy + r * 0.4], fill=(*accent, 255))
        d.polygon([(cx - r * 1.8, cy + s * 0.36), (cx + r * 1.8, cy + s * 0.36), (cx + r * 1.2, cy + r * 0.4),
                   (cx - r * 1.2, cy + r * 0.4)], fill=(*PANEL, 255), outline=(*accent, 255))
    elif kind in ('map', 'keyart', 'ad'):
        horizon = int(h * 0.62)
        d.rectangle([0, horizon, w, h], fill=(*PANEL, ))
        for i in range(5):
            bx = int(w * (i / 5.0)) + rnd.randint(-w // 20, w // 20)
            bw = rnd.randint(w // 8, w // 3)
            bh = rnd.randint(h // 10, h // 4)
            d.polygon([(bx, horizon), (bx + bw // 2, horizon - bh), (bx + bw, horizon)], fill=(*LINE, ))
        mr = int(s * 0.09)
        mx = int(w * 0.78)
        d.ellipse([mx - mr, int(h * 0.18) - mr, mx + mr, int(h * 0.18) + mr], fill=(*accent, 255))
    elif kind in ('card', 'wide_card', 'ui_panel', 'ui_sheet'):
        d.rounded_rectangle([int(w * 0.08), int(h * 0.12), int(w * 0.92), int(h * 0.88)],
                            radius=int(min(w, h) * 0.06), outline=(*accent, 255), width=max(3, s // 80))
        d.line([(int(w * 0.12), int(h * 0.30)), (int(w * 0.88), int(h * 0.30))], fill=(*GOLD, 255),
               width=max(2, s // 120))
    elif kind == 'guild_banner':
        d.polygon([(cx, int(h * 0.12)), (int(w * 0.82), int(h * 0.26)), (int(w * 0.82), int(h * 0.74)),
                   (cx, int(h * 0.90)), (int(w * 0.18), int(h * 0.74)), (int(w * 0.18), int(h * 0.26))],
                  fill=(*PANEL, ), outline=(*accent, 255))
    elif kind == 'guild_badge':
        r = int(s * 0.32)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(*PANEL, ), outline=(*accent, 255),
                  width=max(3, s // 70))
        d.ellipse([cx - r * 0.55, cy - r * 0.55, cx + r * 0.55, cy + r * 0.55], outline=(*GOLD, 255),
                  width=max(2, s // 100))


def draw_label(d, w, h, key, kind, transparent):
    s = min(w, h)
    size = max(12, int(s * 0.055))
    f = font(size)
    tag = 'PLACEHOLDER / ' + kind.upper()
    tw = d.textlength(tag, font=f)
    x = (w - tw) / 2
    y = int(h * 0.80)
    color = (255, 200, 50, 255) if transparent else GOLD
    d.text((x, y), tag, font=f, fill=color)
    size2 = max(10, int(s * 0.040))
    f2 = font(size2)
    tw2 = d.textlength(key, font=f2)
    color2 = (200, 208, 224, 255) if transparent else MUTED
    d.text(((w - tw2) / 2, y + size * 1.25), key, font=f2, fill=color2)


def generate_images():
    outputs = []
    for key, rel, w, h, kind, priority, purpose in IMAGE_SPECS:
        transparent = kind in TRANSPARENT_KINDS
        accent = [GOLD, CYAN, PURPLE][stable_seed(key) % 3]
        img = base_canvas(w, h, transparent, stable_seed(key))
        d = ImageDraw.Draw(img)
        draw_backdrop(d, w, h, transparent, stable_seed(key), accent)
        draw_emblem(d, w, h, kind, stable_seed(key), accent)
        draw_label(d, w, h, key, kind, transparent)
        rel_path = os.path.join('images', rel)
        out = os.path.join(ROOT, 'client', 'assets', rel_path)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if rel.endswith('.webp'):
            if transparent and img.mode != 'RGBA':
                img = img.convert('RGBA')
            img.save(out, 'WEBP', quality=62, method=6)
        else:
            img.save(out, 'PNG', optimize=True)
        outputs.append({
            'key': key,
            'type': 'image',
            'path': rel_path.replace(os.sep, '/'),
            'url': './' + rel_path.replace(os.sep, '/'),
            'category': rel.split('/')[0],
            'width': w,
            'height': h,
            'format': 'webp' if rel.endswith('.webp') else 'png',
            'transparent': transparent,
            'priority': priority,
            'purpose': purpose,
            'placeholder': True,
            'sizeBytes': os.path.getsize(out),
        })
    return outputs


def generate_svgs():
    outputs = []
    for key, rel, w, h, purpose in SVG_SPECS:
        accent = ['#ffc832', '#4ad8ff', '#9a6bff'][stable_seed(key) % 3]
        rx = min(w, h) * 0.08
        body = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="PLACEHOLDER {key}">
  <rect width="{w}" height="{h}" fill="#0d0f18"/>
  <rect x="{w*0.06}" y="{h*0.06}" width="{w*0.88}" height="{h*0.88}" rx="{rx}" fill="#161a26" stroke="{accent}" stroke-width="{max(2, min(w,h)//90)}"/>
  <circle cx="{w/2}" cy="{h*0.44}" r="{min(w,h)*0.22}" fill="none" stroke="{accent}" stroke-width="{max(2, min(w,h)//80)}"/>
  <path d="M {w/2-min(w,h)*0.14} {h*0.44} L {w/2+min(w,h)*0.14} {h*0.44}" stroke="{accent}" stroke-width="{max(2, min(w,h)//90)}"/>
  <path d="M {w/2} {h*0.44-min(w,h)*0.14} L {w/2} {h*0.44+min(w,h)*0.14}" stroke="{accent}" stroke-width="{max(2, min(w,h)//90)}"/>
  <text x="{w/2}" y="{h*0.72}" fill="#ffc832" font-family="monospace" font-size="{max(12, int(min(w,h)*0.055))}" text-anchor="middle">PLACEHOLDER / SVG</text>
  <text x="{w/2}" y="{h*0.72+max(14, int(min(w,h)*0.070))}" fill="#8c96ac" font-family="monospace" font-size="{max(10, int(min(w,h)*0.040))}" text-anchor="middle">{key}</text>
</svg>
'''
        rel_path = os.path.join('resources', 'art', rel)
        out = os.path.join(ROOT, 'client', 'assets', rel_path)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as fh:
            fh.write(body)
        outputs.append({
            'key': key,
            'type': 'svg',
            'path': rel_path.replace(os.sep, '/'),
            'url': './' + rel_path.replace(os.sep, '/'),
            'width': int(w),
            'height': int(h),
            'purpose': purpose,
            'placeholder': True,
            'sizeBytes': os.path.getsize(out),
        })
    return outputs


# ==================== 音频合成 ====================
def synth_samples(timbre, duration, sr):
    n = int(duration * sr)
    rnd = random.Random(stable_seed(timbre))
    samples = []
    # 每个音色用固定参数，保证确定性
    if timbre == 'bgm_town':
        base = 110.0
        for i in range(n):
            t = i / sr
            fade = min(1.0, t / 1.2, (duration - t) / 1.2)
            v = (math.sin(2 * math.pi * base * t) * 0.28
                 + math.sin(2 * math.pi * base * 1.5 * t) * 0.14
                 + math.sin(2 * math.pi * base * 2.0 * t + math.sin(2 * math.pi * 0.25 * t)) * 0.10)
            v *= 0.5 + 0.5 * math.sin(2 * math.pi * 0.2 * t)
            samples.append(v * fade * 0.7)
        return samples
    if timbre == 'bgm_boss':
        base = 82.0
        for i in range(n):
            t = i / sr
            fade = min(1.0, t / 1.0, (duration - t) / 1.0)
            pulse = 0.5 + 0.5 * math.sin(2 * math.pi * 1.6 * t)
            v = (math.sin(2 * math.pi * base * t) * 0.30
                 + math.sin(2 * math.pi * (base * 1.25) * t + 0.5 * pulse) * 0.18
                 + math.sin(2 * math.pi * (base * 2.4) * t) * 0.10 * pulse)
            samples.append(v * fade * 0.75)
        return samples

    mapping = {
        'forge': (340, 0.75, 180),
        'select': (660, 0.35, 990),
        'hit': (520, 0.25, 260),
        'combo': (760, 0.45, 1040),
        'combo_big': (620, 0.55, 1240),
        'loot': (880, 0.60, 1480),
        'equip': (440, 0.30, 700),
        'success': (520, 0.50, 1040),
        'fail': (300, 0.20, 160),
        'reward': (700, 0.40, 1120),
        'boss_intro': (180, 0.30, 90),
        'boss_phase': (260, 0.25, 520),
        'boss_enrage': (200, 0.40, 640),
        'burst': (900, 0.40, 300),
        'tide': (240, 0.35, 720),
        'submit': (480, 0.25, 600),
        'clear': (600, 0.50, 1200),
    }
    f0, decay, f1 = mapping.get(timbre, (440, 0.4, 880))
    for i in range(n):
        t = i / sr
        p = t / duration
        freq = f0 + (f1 - f0) * p
        env = math.exp(-decay * t * 8) * min(1.0, t / 0.01)
        v = math.sin(2 * math.pi * freq * t) * 0.7
        if timbre in ('loot', 'success', 'clear'):
            v += math.sin(2 * math.pi * freq * 2.02 * t) * 0.35
            v += math.sin(2 * math.pi * freq * 3.01 * t) * 0.18
        elif timbre in ('fail', 'boss_intro'):
            v += math.sin(2 * math.pi * freq * 0.5 * t) * 0.4
        else:
            v += math.sin(2 * math.pi * freq * 1.5 * t) * 0.2
        samples.append(v * env * 0.8)
        _ = rnd  # 保留固定种子，方便后续扩展噪声层
    return samples


def write_wav(path, samples, sr):
    with wave.open(path, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s))
            frames.extend(struct.pack('<h', int(v * 32767)))
        wf.writeframes(bytes(frames))


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which('ffmpeg')


def generate_audio():
    sr = 44100
    ff = ffmpeg_exe()
    if not ff:
        raise RuntimeError('未找到 ffmpeg：请安装 imageio-ffmpeg 或将 ffmpeg 加入 PATH')
    outputs = []
    tmpdir = tempfile.mkdtemp(prefix='qiji_audio_')
    try:
        for key, filename, fmt, duration, priority, scene, timbre in AUDIO_SPECS:
            samples = synth_samples(timbre, duration, sr)
            wav_path = os.path.join(tmpdir, key + '.wav')
            write_wav(wav_path, samples, sr)
            out = os.path.join(AUDIO_DIR, filename)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            if fmt == 'mp3':
                cmd = [ff, '-y', '-hide_banner', '-loglevel', 'error', '-f', 'wav', '-i', wav_path,
                       '-codec:a', 'libmp3lame', '-b:a', '64k', '-ar', str(sr), '-ac', '1', out]
            else:
                cmd = [ff, '-y', '-hide_banner', '-loglevel', 'error', '-f', 'wav', '-i', wav_path,
                       '-codec:a', 'aac', '-b:a', '64k', '-ar', str(sr), '-ac', '1', '-f', 'adts', out]
            subprocess.run(cmd, check=True)
            outputs.append({
                'key': key,
                'type': 'audio',
                'path': 'audio/' + filename,
                'url': './audio/' + filename,
                'format': fmt,
                'durationSec': duration,
                'priority': priority,
                'scene': scene,
                'placeholder': True,
                'sizeBytes': os.path.getsize(out),
            })
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return outputs


# ==================== 最小 TTF 字体构造 ====================
def _cs(data):
    pad = (4 - len(data) % 4) % 4
    data = data + b'\0' * pad
    return sum(struct.unpack('>%dI' % (len(data) // 4), data)) & 0xFFFFFFFF


def _rect_contour(x0, y0, x1, y1):
    # TrueType 外轮廓顺时针：左下 -> 左上 -> 右上 -> 右下
    pts = [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]
    return pts


def _glyph_from_contours(contours):
    if not contours:
        return struct.pack('>hhhhh', 0, 0, 0, 0, 0)
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    data = struct.pack('>hhhhh', len(contours), min(xs), min(ys), max(xs), max(ys))
    end = -1
    ends = []
    for c in contours:
        end += len(c)
        ends.append(end)
    data += struct.pack('>%dH' % len(ends), *ends)
    data += struct.pack('>H', 0)  # instructionLength

    flags = []
    xbytes = []
    ybytes = []
    prev = (0, 0)
    for c in contours:
        for (x, y) in c:
            dx, dy = x - prev[0], y - prev[1]
            prev = (x, y)
            flags.append(0x01)  # on-curve，坐标全部用 int16
            xbytes.append(struct.pack('>h', dx))
            ybytes.append(struct.pack('>h', dy))
    data += struct.pack('>%dB' % len(flags), *flags)
    data += b''.join(xbytes) + b''.join(ybytes)
    return data


def _glyph_for_code(cp):
    if cp == 32:
        return _glyph_from_contours([])
    rnd = random.Random(cp * 7919)
    left = 90 + rnd.randint(0, 40)
    right = 710 - rnd.randint(0, 40)
    top = 800 - rnd.randint(0, 30)
    bottom = 120 + rnd.randint(0, 30)
    mid = (top + bottom) // 2
    th = 70
    contours = [
        _rect_contour(left, bottom, left + th, top),
        _rect_contour(right - th, bottom, right, top),
    ]
    if cp % 3 == 0:
        contours.append(_rect_contour(left, top - th, right, top))
    if cp % 3 == 1:
        contours.append(_rect_contour(left, mid - th // 2, right, mid + th // 2))
    if cp % 3 == 2:
        contours.append(_rect_contour(left, bottom, right, bottom + th))
    return _glyph_from_contours(contours)


def build_placeholder_font(family):
    cps = list(range(32, 127))
    glyphs = [_glyph_from_contours([
        _rect_contour(80, 80, 720, 760),
    ])]  # .notdef
    for cp in cps:
        glyphs.append(_glyph_for_code(cp))

    units = 1000
    asc, desc = 820, -200

    # loca / glyf
    glyf = b''
    offsets = [0]
    for g in glyphs:
        glyf += g
        if len(glyf) % 4:
            glyf += b'\0' * (4 - len(glyf) % 4)
        offsets.append(len(glyf))
    loca = b''.join(struct.pack('>I', o) for o in offsets)

    # hmtx
    hmtx = b''.join(struct.pack('>Hh', 800, 0) for _ in glyphs)

    # maxp
    maxp = struct.pack('>I', 0x00010000) + struct.pack(
        '>14H', len(glyphs), 12, 3, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)

    # hhea
    hhea = struct.pack('>I', 0x00010000)
    hhea += struct.pack('>hhh', asc, desc, 0)
    hhea += struct.pack('>H', 800)
    hhea += struct.pack('>hh', 0, 0)
    hhea += struct.pack('>h', 800)
    hhea += struct.pack('>hhh', 1, 0, 0)
    hhea += struct.pack('>hhhh', 0, 0, 0, 0)
    hhea += struct.pack('>h', 0)
    hhea += struct.pack('>H', len(glyphs))

    # cmap format 4
    seg_count = 2
    end_codes = [126, 0xFFFF]
    start_codes = [32, 0xFFFF]
    id_deltas = [0xFFE1, 0x0001]  # 32..126 -> glyph 1..95；0xFFFF -> glyph 0
    id_range_offsets = [0, 0]
    search_range = 2
    while search_range * 2 <= seg_count * 2:
        search_range *= 2
    search_range = 2 * (2 ** int(math.floor(math.log2(seg_count))))
    entry_selector = int(math.log2(seg_count))
    range_shift = 2 * seg_count - search_range
    sub = struct.pack('>HHHHHHH', 4, 16 + 8 * seg_count, 0, seg_count * 2,
                      search_range, entry_selector, range_shift)
    sub += struct.pack('>%dH' % seg_count, *end_codes)
    sub += struct.pack('>H', 0)
    sub += struct.pack('>%dH' % seg_count, *start_codes)
    sub += struct.pack('>%dH' % seg_count, *id_deltas)
    sub += struct.pack('>%dH' % seg_count, *id_range_offsets)
    cmap = struct.pack('>HH', 0, 1) + struct.pack('>HHI', 3, 1, 12) + sub

    # name
    names = {
        1: family,
        2: 'Regular',
        3: family + ' Regular',
        4: family,
        5: 'Version 1.000 (placeholder)',
        6: family.replace(' ', '') + '-Regular',
    }
    records = []
    strings = b''
    for nid, text in names.items():
        raw = text.encode('utf-16-be')
        records.append((3, 1, 0x409, nid, len(raw), 6 + 12 * len(names) + len(strings)))
        strings += raw
    name = struct.pack('>HHH', 0, len(records), 6 + 12 * len(records))
    for rec in records:
        name += struct.pack('>HHHHHH', *rec)
    name += strings

    # post 3.0
    post = struct.pack('>I', 0x00030000) + struct.pack('>ihh', 0, -100, 50)
    post += struct.pack('>IIIII', 0, 0, 0, 0, 0)

    # OS/2 v1
    os2 = struct.pack('>HhHHH', 1, 700, 400, 5, 0)
    os2 += struct.pack('>hhhhhhhhhhh', 650, 600, 0, 75, 650, 600, 0, 350, 50, 250, 0)
    os2 += bytes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    os2 += struct.pack('>IIII', 0x00000003, 0, 0, 0)
    os2 += b'XTPL'
    os2 += struct.pack('>HHHhhhHH', 0x40, 32, 126, asc, desc, 0, asc, -desc)
    os2 += struct.pack('>II', 1, 0)

    # head
    epoch = datetime(2026, 1, 1, tzinfo=timezone.utc)
    ts = int((epoch - datetime(1904, 1, 1, tzinfo=timezone.utc)).total_seconds())
    head = struct.pack('>I', 0x00010000)
    head += struct.pack('>I', 0x00010000)
    head += struct.pack('>I', 0)  # checkSumAdjustment
    head += struct.pack('>I', 0x5F0F3CF5)
    head += struct.pack('>HH', 0x0003, units)
    head += struct.pack('>IIII', ts, ts, 0, 0)
    head += struct.pack('>hhhh', 0, -200, 800, 820)
    head += struct.pack('>HHhhh', 0, 8, 2, 1, 0)

    tables = {
        'OS/2': os2,
        'cmap': cmap,
        'glyf': glyf,
        'head': head,
        'hhea': hhea,
        'hmtx': hmtx,
        'loca': loca,
        'maxp': maxp,
        'name': name,
        'post': post,
    }
    tags = sorted(tables.keys())
    n = len(tags)
    search_range = 16 * (2 ** int(math.floor(math.log2(n))))
    entry_selector = int(math.floor(math.log2(n)))
    range_shift = 16 * n - search_range

    header = struct.pack('>IHHHH', 0x00010000, n, search_range, entry_selector, range_shift)
    offset = 12 + 16 * n
    directory = b''
    body = b''
    head_offset = None
    for tag in tags:
        data = tables[tag]
        if tag == 'head':
            head_offset = offset
        directory += struct.pack('>4sIII', tag.encode('ascii'), _cs(data), offset, len(data))
        padded = data + b'\0' * ((4 - len(data) % 4) % 4)
        body += padded
        offset += len(padded)

    font_bytes = header + directory + body
    # 计算 checkSumAdjustment
    total = _cs(font_bytes)
    adjust = (0xB1B0AFBA - total) & 0xFFFFFFFF
    font_bytes = font_bytes[:head_offset + 8] + struct.pack('>I', adjust) + font_bytes[head_offset + 12:]
    return font_bytes


def generate_font():
    key, filename, family, note = FONT_SPEC
    os.makedirs(FONT_DIR, exist_ok=True)
    data = build_placeholder_font(family)
    out = os.path.join(FONT_DIR, filename)
    with open(out, 'wb') as fh:
        fh.write(data)
    # 用 PIL/FreeType 验证字体可解析
    try:
        ImageFont.truetype(out, 40)
        valid = True
    except Exception:
        valid = False
    return {
        'key': key,
        'type': 'font',
        'path': 'fonts/' + filename,
        'url': './fonts/' + filename,
        'family': family,
        'note': note + ('（PIL 解析校验通过）' if valid else '（PIL 解析校验失败）'),
        'placeholder': True,
        'sizeBytes': os.path.getsize(out),
    }


# ==================== 游戏数据驱动的占位图 ====================
# 怪物 / BOSS / 装备 / 道具 / 技能 / 宠物 / 翅膀 / 坐骑：从 client/src/config/data.js 读取数据，
# 生成本地确定性占位图（按品质/元素上色 + 稳定剪影 + ASCII 标签 + 可选中文名）。
CLIENT_DIR = os.path.join(ROOT, 'client')

QUALITY_COLORS = {
    'white': (200, 206, 220),
    'green': (86, 214, 120),
    'blue': (74, 160, 255),
    'purple': (154, 107, 255),
    'orange': (255, 146, 48),
    'gold': (255, 200, 50),
}

ELEMENT_COLORS = {
    'fire': (255, 96, 64),
    'ice': (120, 220, 255),
    'thunder': (250, 214, 72),
    'wind': (120, 232, 190),
    'dark': (140, 104, 220),
    'holy': (255, 232, 150),
    'earth': (190, 150, 96),
    'water': (64, 150, 255),
}

ITEM_ACCENTS = (GOLD, CYAN, PURPLE, (232, 96, 96), (96, 220, 140))

CJK_FONT_CANDIDATES = (
    r'C:\Windows\Fonts\msyh.ttc',
    r'C:\Windows\Fonts\simhei.ttf',
    r'C:\Windows\Fonts\simsun.ttc',
    r'C:\Windows\Fonts\Deng.ttf',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-microhei.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
)

_CJK_STATE = {'checked': False, 'path': None}


def cjk_font(size):
    """尽力拿到可渲染中文的字体；拿不到返回 None（调用方退化为纯 ASCII 标签）。"""
    if not _CJK_STATE['checked']:
        _CJK_STATE['checked'] = True
        for path in CJK_FONT_CANDIDATES:
            if not os.path.exists(path):
                continue
            try:
                ImageFont.truetype(path, 20)
                _CJK_STATE['path'] = path
                break
            except Exception:
                continue
    if not _CJK_STATE['path']:
        return None
    try:
        return ImageFont.truetype(_CJK_STATE['path'], size)
    except Exception:
        return None


def lighten(color, k=0.45):
    return tuple(int(v + (255 - v) * k) for v in color)


def draw_centered_text(d, cx, y, text, size, fill, max_width, use_cjk=False):
    """居中绘制一行文字，超宽自动缩小；失败返回 False，绝不抛异常。"""
    if not text:
        return False
    f = None
    cur = size
    try:
        while cur >= 8:
            f = cjk_font(cur) if use_cjk else font(cur)
            if f is None:
                return False
            if d.textlength(text, font=f) <= max_width:
                break
            cur -= 1
        tw = d.textlength(text, font=f)
        d.text((cx - tw / 2, y), text, font=f, fill=fill)
        return True
    except Exception:
        return False


def draw_pips(d, cx, y, s, count, fill):
    """阶数标记：count 个小菱形。"""
    n = max(0, min(int(count), 8))
    gap = s * 0.11
    r = s * 0.035
    for i in range(n):
        px = cx + (i - (n - 1) / 2.0) * gap
        d.polygon([(px, y - r), (px + r, y), (px, y + r), (px - r, y)], fill=fill)


# ---------- 剪影（全部落在 cx±0.5s / cy±0.5s 的方框内） ----------
def shape_beast(d, cx, cy, s, rnd, fill, edge, boss=False, saddle=False):
    bw = s * (0.24 + 0.06 * rnd.random())
    bh = s * (0.15 + 0.05 * rnd.random())
    hr = s * (0.10 + 0.03 * rnd.random())
    lw = max(2, int(s * 0.014))
    d.ellipse([cx - bw, cy - bh * 0.4, cx + bw, cy + bh], fill=fill, outline=edge, width=lw)
    hx = cx + bw * 0.72
    hy = cy - bh * 0.55
    spikes = 2 + rnd.randint(0, 2) + (2 if boss else 0)
    for i in range(spikes):
        ang = -math.pi / 2 + (i - (spikes - 1) / 2.0) * 0.35
        x0 = hx + math.cos(ang) * hr * 0.7
        y0 = hy + math.sin(ang) * hr * 0.7
        x1 = hx + math.cos(ang) * hr * 1.9
        y1 = hy + math.sin(ang) * hr * 1.9
        px = -math.sin(ang) * hr * 0.28
        py = math.cos(ang) * hr * 0.28
        d.polygon([(x0 - px, y0 - py), (x1, y1), (x0 + px, y0 + py)], fill=edge)
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=fill, outline=edge, width=lw)
    for i in range(4):
        lx = cx - bw * 0.75 + (bw * 1.5) * (i / 3.0)
        lw2 = s * 0.035
        d.rectangle([lx - lw2, cy + bh * 0.5, lx + lw2, cy + bh * 1.6], fill=fill, outline=edge, width=lw)
    d.line([(cx - bw * 0.95, cy), (cx - bw * 1.45, cy - bh * 0.7), (cx - bw * 1.3, cy + bh * 0.2)],
           fill=edge, width=max(3, int(s * 0.02)), joint='curve')
    er = max(2, int(s * 0.02))
    d.ellipse([hx + hr * 0.15 - er, hy - hr * 0.15 - er, hx + hr * 0.15 + er, hy - hr * 0.15 + er], fill=edge)
    if saddle:
        d.rounded_rectangle([cx - bw * 0.45, cy - bh * 0.80, cx + bw * 0.35, cy - bh * 0.25],
                            radius=max(2, int(s * 0.02)), fill=edge)
    if boss:
        d.ellipse([cx - s * 0.47, cy - s * 0.44, cx + s * 0.47, cy + s * 0.44],
                  outline=edge, width=max(2, int(s * 0.012)))


def shape_slot_weapon(d, cx, cy, s, rnd, fill, edge):
    bw = s * 0.07
    base = (cx - s * 0.18, cy + s * 0.18)
    tip = (cx + s * 0.38, cy - s * 0.38)
    nx, ny = -0.7071, -0.7071
    d.polygon([
        (base[0] + nx * bw, base[1] + ny * bw),
        (tip[0] + nx * bw * 0.6, tip[1] + ny * bw * 0.6),
        tip,
        (tip[0] - nx * bw * 0.6, tip[1] - ny * bw * 0.6),
        (base[0] - nx * bw, base[1] - ny * bw),
    ], fill=fill, outline=edge)
    d.line([(base[0] + nx * s * 0.20, base[1] + ny * s * 0.20), (base[0] - nx * s * 0.20, base[1] - ny * s * 0.20)],
           fill=edge, width=max(3, int(s * 0.04)))
    d.line([base, (base[0] - 0.7071 * s * 0.18, base[1] + 0.7071 * s * 0.18)],
           fill=edge, width=max(3, int(s * 0.035)))


def shape_slot_armor(d, cx, cy, s, rnd, fill, edge):
    w = s * 0.30
    top = cy - s * 0.34
    d.polygon([
        (cx - w, top), (cx - w * 0.45, top - s * 0.04), (cx, top + s * 0.06),
        (cx + w * 0.45, top - s * 0.04), (cx + w, top),
        (cx + w, cy + s * 0.05), (cx, cy + s * 0.40), (cx - w, cy + s * 0.05),
    ], fill=fill, outline=edge)
    d.line([(cx, top + s * 0.06), (cx, cy + s * 0.36)], fill=edge, width=max(2, int(s * 0.015)))


def shape_slot_helmet(d, cx, cy, s, rnd, fill, edge):
    r = s * 0.30
    d.pieslice([cx - r, cy - r, cx + r, cy + r], 180, 360, fill=fill, outline=edge)
    d.rectangle([cx - r, cy - s * 0.02, cx + r, cy + s * 0.22], fill=fill, outline=edge)
    d.rectangle([cx - r * 0.6, cy + s * 0.03, cx + r * 0.6, cy + s * 0.10], fill=(*BG, 255))
    d.polygon([(cx, cy - r - s * 0.10), (cx + s * 0.05, cy - r * 0.88), (cx - s * 0.05, cy - r * 0.88)], fill=edge)


def shape_slot_gloves(d, cx, cy, s, rnd, fill, edge):
    w = s * 0.26
    d.rounded_rectangle([cx - w, cy - s * 0.12, cx + w, cy + s * 0.36], radius=max(2, int(s * 0.06)),
                        fill=fill, outline=edge)
    for i in range(4):
        fx = cx - w + (2 * w) * (i + 0.5) / 4.0
        d.rounded_rectangle([fx - w * 0.18, cy - s * 0.36, fx + w * 0.18, cy - s * 0.08],
                            radius=max(2, int(s * 0.03)), fill=fill, outline=edge)
    d.rounded_rectangle([cx + w, cy - s * 0.02, cx + w * 1.5, cy + s * 0.16], radius=max(2, int(s * 0.04)),
                        fill=fill, outline=edge)


def shape_slot_boots(d, cx, cy, s, rnd, fill, edge):
    d.polygon([
        (cx - s * 0.18, cy - s * 0.36), (cx + s * 0.06, cy - s * 0.36), (cx + s * 0.06, cy + s * 0.12),
        (cx + s * 0.36, cy + s * 0.16), (cx + s * 0.36, cy + s * 0.36), (cx - s * 0.18, cy + s * 0.36),
    ], fill=fill, outline=edge)
    d.line([(cx - s * 0.18, cy - s * 0.22), (cx + s * 0.06, cy - s * 0.22)], fill=edge, width=max(2, int(s * 0.02)))


def shape_slot_leggings(d, cx, cy, s, rnd, fill, edge):
    d.polygon([
        (cx - s * 0.24, cy - s * 0.36), (cx + s * 0.24, cy - s * 0.36), (cx + s * 0.30, cy + s * 0.38),
        (cx + s * 0.06, cy + s * 0.38), (cx, cy - s * 0.02), (cx - s * 0.06, cy + s * 0.38),
        (cx - s * 0.30, cy + s * 0.38),
    ], fill=fill, outline=edge)


def shape_slot_ring(d, cx, cy, s, rnd, fill, edge):
    r = s * 0.26
    d.ellipse([cx - r, cy - r * 0.8, cx + r, cy + r * 1.1], outline=fill, width=max(4, int(s * 0.07)))
    d.polygon([(cx, cy - r * 1.35), (cx + s * 0.09, cy - r * 0.95), (cx, cy - r * 0.55), (cx - s * 0.09, cy - r * 0.95)],
              fill=edge, outline=edge)


def shape_slot_necklace(d, cx, cy, s, rnd, fill, edge):
    r = s * 0.28
    d.arc([cx - r, cy - r * 1.1, cx + r, cy + r * 0.7], 20, 160, fill=fill, width=max(3, int(s * 0.035)))
    d.polygon([(cx, cy + r * 0.55), (cx + s * 0.09, cy + r * 0.85), (cx, cy + r * 1.25), (cx - s * 0.09, cy + r * 0.85)],
              fill=edge, outline=edge)


def shape_potion(d, cx, cy, s, rnd, fill, edge):
    r = s * 0.24
    d.ellipse([cx - r, cy - r * 0.6, cx + r, cy + r * 1.3], fill=fill, outline=edge, width=max(2, int(s * 0.02)))
    d.rectangle([cx - s * 0.07, cy - s * 0.36, cx + s * 0.07, cy - r * 0.4], fill=fill, outline=edge)
    d.rectangle([cx - s * 0.10, cy - s * 0.40, cx + s * 0.10, cy - s * 0.32], fill=edge)


def shape_gem(d, cx, cy, s, rnd, fill, edge, sides=6):
    n = max(4, min(int(sides), 8))
    pts = []
    for i in range(n):
        ang = -math.pi / 2 + 2 * math.pi * i / n
        pts.append((cx + math.cos(ang) * s * 0.36, cy + math.sin(ang) * s * 0.36))
    d.polygon(pts, fill=fill, outline=edge)
    d.ellipse([cx - s * 0.10, cy - s * 0.10, cx + s * 0.10, cy + s * 0.10], outline=edge, width=max(2, int(s * 0.015)))


def shape_skill(d, cx, cy, s, rnd, fill, edge):
    rays = 6 + 2 * rnd.randint(0, 2)
    r_out = s * 0.36
    r_in = s * 0.15
    pts = []
    for i in range(rays * 2):
        ang = math.pi * i / rays - math.pi / 2
        rr = r_out if i % 2 == 0 else r_in
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    d.polygon(pts, fill=fill, outline=edge)
    d.ellipse([cx - s * 0.08, cy - s * 0.08, cx + s * 0.08, cy + s * 0.08], fill=edge)


def shape_wing(d, cx, cy, s, rnd, fill, edge, tiers=1):
    n = 3 + max(1, int(tiers))
    for side in (-1, 1):
        for i in range(n):
            t = i / float(max(1, n - 1))
            ang = math.radians(-70 + t * 110)
            length = s * (0.42 - 0.12 * t)
            x1 = cx + side * math.cos(ang) * length
            y1 = cy + math.sin(ang) * length
            half = s * 0.05
            px = -math.sin(ang) * half
            py = math.cos(ang) * half
            d.polygon([
                (cx + side * s * 0.03, cy - py * 0.5),
                (x1 + px, y1 + py),
                (x1 + side * s * 0.04, y1),
                (x1 - px, y1 - py),
                (cx + side * s * 0.03, cy + py * 0.5),
            ], fill=fill, outline=edge)
    d.ellipse([cx - s * 0.05, cy - s * 0.05, cx + s * 0.05, cy + s * 0.05], fill=edge)


SHAPE_FUNCS = {
    'beast': shape_beast,
    'slot_weapon': shape_slot_weapon,
    'slot_armor': shape_slot_armor,
    'slot_helmet': shape_slot_helmet,
    'slot_gloves': shape_slot_gloves,
    'slot_boots': shape_slot_boots,
    'slot_leggings': shape_slot_leggings,
    'slot_ring': shape_slot_ring,
    'slot_necklace': shape_slot_necklace,
    'potion': shape_potion,
    'gem': shape_gem,
    'skill': shape_skill,
    'wing': shape_wing,
}


def draw_entity(d, w, h, spec, seed):
    """透明底面板 + 剪影 + 三行标签（ASCII 标签 / 中文名或 key / key）。"""
    accent = spec['accent']
    s = min(w, h)
    box = int(s * 0.54)
    cx = w // 2
    cy = int(h * 0.38)
    rnd = random.Random(seed)
    fill = (*accent, 255)
    edge = (*lighten(accent), 255)
    func = SHAPE_FUNCS.get(spec['shape'], SHAPE_FUNCS['beast'])
    args = dict(spec.get('shapeArgs', {}))
    pips = args.pop('pips', None)
    func(d, cx, cy, box, rnd, fill, edge, **args)
    if pips:
        draw_pips(d, cx, cy - box * 0.46, box, pips, edge)
    max_w = int(w * 0.84)
    draw_centered_text(d, cx, int(h * 0.70), spec['tag'], max(11, int(s * 0.05)), (*GOLD, 255), max_w)
    name = spec.get('cn') or ''
    if not draw_centered_text(d, cx, int(h * 0.775), name, max(14, int(s * 0.075)), (*WHITE, 255), max_w,
                              use_cjk=True):
        draw_centered_text(d, cx, int(h * 0.775), spec['key'], max(12, int(s * 0.05)), (*WHITE, 255), max_w)
    draw_centered_text(d, cx, int(h * 0.87), spec['key'], max(10, int(s * 0.04)), (*MUTED, 255), max_w)


def load_game_data():
    """用 node 读取 data.js 导出（data.js 无副作用），返回纯 JSON。"""
    code = (
        "import * as d from './src/config/data.js';"
        "const pick = (arr, fields) => arr.map((x) => Object.fromEntries(fields.map((f) => [f, x[f]])));"
        "process.stdout.write(JSON.stringify({"
        "monsters: pick(d.M_DATA, ['name', 'element', 'map', 'level', 'baseHp', 'basePower']),"
        "equips: pick(d.E_POOL, ['name', 'slot', 'quality', 'tier', 'setName', 'basePower']),"
        "skills: Object.keys(d.SKILLS).map((k) => ({ id: k, name: d.SKILLS[k].name })),"
        "pets: pick(d.PETS, ['id', 'name', 'quality']),"
        "wings: pick(d.WING_TIERS, ['tier', 'quality']),"
        "mounts: pick(d.MOUNTS, ['id', 'name', 'quality']),"
        "worldBosses: pick(d.WORLD_BOSSES, ['id', 'name', 'element', 'level']),"
        "stageBosses: pick(d.STAGE_BOSSES, ['id', 'name', 'element', 'stage']),"
        "consumables: Object.keys(d.CONSUMABLES).map((k) => ({ key: k, name: d.CONSUMABLES[k].name })),"
        "materials: Object.keys(d.MATERIALS).map((k) => ({ key: k, name: d.MATERIALS[k].name })),"
        "}));"
    )
    proc = subprocess.run(['node', '--input-type=module', '-e', code], cwd=CLIENT_DIR,
                          capture_output=True, text=True, encoding='utf-8')
    if proc.returncode != 0:
        raise RuntimeError('读取 client/src/config/data.js 失败（需要本机有 node）：\n' + (proc.stderr or '').strip()[:800])
    return json.loads(proc.stdout)


def build_entity_specs(data):
    specs = []
    for i, m in enumerate(data['monsters']):
        key = 'monster_%02d' % i
        specs.append({
            'key': key,
            'rel': 'monsters/%s.png' % key,
            'w': 256, 'h': 256,
            'shape': 'beast',
            'shapeArgs': {},
            'accent': ELEMENT_COLORS.get(m.get('element'), GOLD),
            'tag': 'MONSTER %02d' % i,
            'cn': m.get('name', ''),
            'priority': 'P1',
            'purpose': '怪物占位图 #%02d：%s（%s / Lv%s）' % (
                i, m.get('name', ''), m.get('element', '-'), m.get('level', '-')),
        })

    for b in list(data['worldBosses']) + list(data['stageBosses']):
        specs.append({
            'key': b['id'],
            'rel': 'bosses/%s.png' % b['id'],
            'w': 512, 'h': 512,
            'shape': 'beast',
            'shapeArgs': {'boss': True},
            'accent': ELEMENT_COLORS.get(b.get('element'), GOLD),
            'tag': 'BOSS',
            'cn': b.get('name', ''),
            'priority': 'P0',
            'purpose': 'BOSS 占位图：%s（%s）' % (b.get('name', ''), b.get('element', '-')),
        })

    counters = {}
    for e in data['equips']:
        group = '%s_%s' % (e.get('slot'), e.get('quality'))
        counters[group] = counters.get(group, 0) + 1
        slug = 'equip_%s_%s_%d' % (e.get('slot'), e.get('quality'), counters[group])
        specs.append({
            'key': slug,
            'rel': 'items/equip/%s.png' % slug,
            'w': 256, 'h': 256,
            'shape': 'slot_%s' % e.get('slot'),
            'shapeArgs': {'pips': int(e.get('tier') or 1)},
            'accent': QUALITY_COLORS.get(e.get('quality'), GOLD),
            'tag': 'EQUIP T%s' % e.get('tier'),
            'cn': e.get('name', ''),
            'priority': 'P1',
            'purpose': '装备占位图：%s（%s / %s / T%s）' % (
                e.get('name', ''), e.get('slot'), e.get('quality'), e.get('tier')),
        })

    for c in data['consumables']:
        key = 'item_%s' % c['key']
        specs.append({
            'key': key,
            'rel': 'items/%s.png' % key,
            'w': 256, 'h': 256,
            'shape': 'potion',
            'shapeArgs': {},
            'accent': ITEM_ACCENTS[stable_seed(key) % len(ITEM_ACCENTS)],
            'tag': 'ITEM',
            'cn': c.get('name', ''),
            'priority': 'P1',
            'purpose': '消耗品占位图：%s（%s）' % (c.get('name', ''), c['key']),
        })

    for m in data['materials']:
        key = 'item_%s' % m['key']
        specs.append({
            'key': key,
            'rel': 'items/%s.png' % key,
            'w': 256, 'h': 256,
            'shape': 'gem',
            'shapeArgs': {'sides': 4 if m['key'].endswith('Shards') else 6},
            'accent': ITEM_ACCENTS[stable_seed(key) % len(ITEM_ACCENTS)],
            'tag': 'MATERIAL',
            'cn': m.get('name', ''),
            'priority': 'P1',
            'purpose': '材料占位图：%s（%s）' % (m.get('name', ''), m['key']),
        })

    for s in data['skills']:
        key = 'skill_%s' % s['id']
        specs.append({
            'key': key,
            'rel': 'skills/%s.png' % key,
            'w': 256, 'h': 256,
            'shape': 'skill',
            'shapeArgs': {},
            'accent': ITEM_ACCENTS[stable_seed(key) % len(ITEM_ACCENTS)],
            'tag': 'SKILL',
            'cn': s.get('name', ''),
            'priority': 'P0',
            'purpose': '技能占位图：%s（%s）' % (s.get('name', ''), s['id']),
        })

    for p in data['pets']:
        specs.append({
            'key': p['id'],
            'rel': 'pets/%s.png' % p['id'],
            'w': 256, 'h': 256,
            'shape': 'beast',
            'shapeArgs': {},
            'accent': QUALITY_COLORS.get(p.get('quality'), GOLD),
            'tag': 'PET',
            'cn': p.get('name', ''),
            'priority': 'P1',
            'purpose': '宠物占位图：%s（%s）' % (p.get('name', ''), p.get('quality', '-')),
        })

    for w in data['wings']:
        tier = w.get('tier')
        key = 'wing_tier_%s' % tier
        specs.append({
            'key': key,
            'rel': 'wings/%s.png' % key,
            'w': 256, 'h': 256,
            'shape': 'wing',
            'shapeArgs': {'tiers': int(tier or 1), 'pips': int(tier or 1)},
            'accent': QUALITY_COLORS.get(w.get('quality'), GOLD),
            'tag': 'WING T%s' % tier,
            'cn': '第%s阶翅膀' % tier,
            'priority': 'P1',
            'purpose': '翅膀占位图：第%s阶（%s）' % (tier, w.get('quality', '-')),
        })

    for mo in data['mounts']:
        specs.append({
            'key': mo['id'],
            'rel': 'mounts/%s.png' % mo['id'],
            'w': 256, 'h': 256,
            'shape': 'beast',
            'shapeArgs': {'saddle': True},
            'accent': QUALITY_COLORS.get(mo.get('quality'), GOLD),
            'tag': 'MOUNT',
            'cn': mo.get('name', ''),
            'priority': 'P1',
            'purpose': '坐骑占位图：%s（%s）' % (mo.get('name', ''), mo.get('quality', '-')),
        })

    return specs


def load_owned_paths():
    """上次清单里登记过的路径 = 脚本产物，可安全覆盖。"""
    owned = set()
    path = os.path.join(DOC_ASSETS, 'placeholder-manifest.json')
    if not os.path.exists(path):
        return owned
    try:
        with open(path, encoding='utf-8') as fh:
            manifest = json.load(fh)
        for section in ('images', 'svgs', 'audio', 'fonts'):
            for it in manifest.get(section, []):
                if it.get('path'):
                    owned.add(it['path'])
    except Exception:
        pass
    return owned


GENERATOR_TAG = 'scripts/generate_placeholders.py'


def is_script_owned(path):
    """PNG 内带本脚本标记的才算脚本产物，可安全覆盖；真实美术一律保护。"""
    try:
        with Image.open(path) as im:
            return im.info.get('Generator') == GENERATOR_TAG
    except Exception:
        return False


def save_entity_png(img, out):
    info = PngImagePlugin.PngInfo()
    info.add_text('Generator', GENERATOR_TAG)
    img.save(out, 'PNG', optimize=True, pnginfo=info)


def generate_entity_images(owned_paths):
    data = load_game_data()
    specs = build_entity_specs(data)
    outputs = []
    seen = set()
    for spec in specs:
        key = spec['key']
        if key in seen:
            raise RuntimeError('占位图 key 重复：%s' % key)
        seen.add(key)
        rel_path = 'images/' + spec['rel']
        out = os.path.join(ROOT, 'client', 'assets', *rel_path.split('/'))
        if os.path.exists(out) and rel_path not in owned_paths and not is_script_owned(out):
            print('skip（已存在非脚本产物，保留原图）: %s' % rel_path)
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        w, h = spec['w'], spec['h']
        seed = stable_seed(key)
        img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        draw_backdrop(d, w, h, True, seed, spec['accent'])
        draw_entity(d, w, h, spec, seed)
        save_entity_png(img, out)
        outputs.append({
            'key': key,
            'type': 'image',
            'path': rel_path,
            'url': './' + rel_path,
            'category': spec['rel'].split('/')[0],
            'width': w,
            'height': h,
            'format': 'png',
            'transparent': True,
            'priority': spec['priority'],
            'purpose': spec['purpose'],
            'placeholder': True,
            'sizeBytes': os.path.getsize(out),
        })
    return outputs


# ==================== 清单输出 ====================
def write_manifests(images, svgs, audio, font):
    manifest = {
        'version': '2026-11-01-placeholder',
        'placeholder': True,
        'notice': '本清单内所有文件均为脚本生成的占位资源，不是最终美术/音频；真实素材到位后按同路径同名替换即可，无需改代码。',
        'generator': 'scripts/generate_placeholders.py',
        'images': images,
        'svgs': svgs,
        'audio': audio,
        'fonts': [font],
    }
    os.makedirs(DOC_ASSETS, exist_ok=True)
    with open(os.path.join(DOC_ASSETS, 'placeholder-manifest.json'), 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)

    def js_obj(items, fields):
        rows = []
        for it in items:
            parts = []
            for f in fields:
                v = it[f]
                if isinstance(v, bool):
                    s = 'true' if v else 'false'
                elif isinstance(v, (int, float)):
                    s = str(v)
                else:
                    s = "'" + str(v).replace('\\', '\\\\').replace("'", "\\'") + "'"
                parts.append('%s: %s' % (f, s))
            rows.append('  { ' + ', '.join(parts) + ' },')
        return '\n'.join(rows)

    img_fields = ['key', 'path', 'url', 'category', 'width', 'height', 'format', 'transparent', 'priority', 'purpose', 'placeholder']
    svg_fields = ['key', 'path', 'url', 'width', 'height', 'purpose', 'placeholder']
    aud_fields = ['key', 'path', 'url', 'format', 'durationSec', 'priority', 'scene', 'placeholder']
    font_fields = ['key', 'path', 'url', 'family', 'note', 'placeholder']

    js = '''/**
 * 占位素材引用清单（自动生成，勿手工编辑）
 * 生成脚本：scripts/generate_placeholders.py
 * 说明：所有条目均为占位资源；真实素材到位后按 path 同名替换即可，本文件与业务代码都无需改动。
 */

export const PLACEHOLDER_NOTICE = '占位资源：同名替换真实素材后无需改代码';

export const IMAGE_ASSETS = [
%s
];

export const SVG_ASSETS = [
%s
];

export const AUDIO_ASSETS = [
%s
];

export const FONT_ASSETS = [
%s
];

export const IMAGE_PATHS = Object.fromEntries(IMAGE_ASSETS.map((a) => [a.key, a.url]));
export const AUDIO_PATHS = Object.fromEntries(AUDIO_ASSETS.map((a) => [a.key, a.url]));
export const SVG_PATHS = Object.fromEntries(SVG_ASSETS.map((a) => [a.key, a.url]));
''' % (js_obj(images, img_fields), js_obj(svgs, svg_fields), js_obj(audio, aud_fields), js_obj([font], font_fields))

    with open(os.path.join(CLIENT_CONFIG, 'placeholderAssets.js'), 'w', encoding='utf-8') as fh:
        fh.write(js)

    # 人读清单
    lines = [
        '# 《玄铁战纪》占位素材清单',
        '',
        '> 自动生成：`scripts/generate_placeholders.py`。全部为占位资源，**不是最终美术/音频**。',
        '> 替换方式：真实素材到位后按“路径”同路径同名覆盖即可，代码与清单无需修改。',
        '',
        '## 图片（%d）' % len(images),
        '',
        '| 路径 | 尺寸 | 格式 | 优先级 | 用途 |',
        '|---|---|---|---|---|',
    ]
    for it in images:
        lines.append('| `client/assets/%s` | %dx%d | %s | %s | %s |' % (
            it['path'], it['width'], it['height'], it['format'].upper(), it['priority'], it['purpose']))
    lines += ['', '## 音频（%d）' % len(audio), '', '| 路径 | 格式 | 时长 | 优先级 | 场景 |', '|---|---|---|---|---|']
    for it in audio:
        lines.append('| `client/assets/%s` | %s | %.2fs | %s | %s |' % (
            it['path'], it['format'].upper(), it['durationSec'], it['priority'], it['scene']))
    lines += ['', '## SVG（%d）' % len(svgs), '', '| 路径 | 尺寸 | 用途 |', '|---|---|---|']
    for it in svgs:
        lines.append('| `client/assets/%s` | %dx%d | %s |' % (it['path'], it['width'], it['height'], it['purpose']))
    lines += ['', '## 字体（1）', '', '| 路径 | 字族 | 说明 |', '|---|---|---|',
              '| `client/assets/%s` | %s | %s |' % (font['path'], font['family'], font['note'])]
    lines += ['', '## 统计', '']
    total = sum(x['sizeBytes'] for x in images + svgs + audio + [font])
    lines.append('- 文件数：%d（图 %d / SVG %d / 音频 %d / 字体 1）' % (
        len(images) + len(svgs) + len(audio) + 1, len(images), len(svgs), len(audio)))
    lines.append('- 合计体积：%.2f MB' % (total / 1024 / 1024))
    with open(os.path.join(DOC_ASSETS, 'placeholder-assets.md'), 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(lines) + '\n')


def main():
    ensure_dirs()
    owned = load_owned_paths()
    images = generate_images()
    entity_images = generate_entity_images(owned)
    images += entity_images
    svgs = generate_svgs()
    audio = generate_audio()
    font = generate_font()
    write_manifests(images, svgs, audio, font)
    total = sum(x['sizeBytes'] for x in images + svgs + audio + [font])
    print('images: %d (game-data placeholders: %d), svgs: %d, audio: %d, fonts: 1' % (
        len(images), len(entity_images), len(svgs), len(audio)))
    print('cjk font: %s' % (_CJK_STATE['path'] or '未找到（仅 ASCII 标签）'))
    print('total size: %.2f MB' % (total / 1024 / 1024))
    print('manifest: docs/assets/placeholder-manifest.json')
    print('client:   client/src/config/placeholderAssets.js')


if __name__ == '__main__':
    main()
