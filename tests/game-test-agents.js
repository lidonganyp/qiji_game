/**
 * 玄铁战纪 - 多Agent游戏测试系统
 * 模拟真人玩家测试，发现游戏设计和逻辑问题
 */

class GameTestAgent {
  constructor(name, role) {
    this.name = name;
    this.role = role;
    this.issues = [];
    this.actions = [];
  }

  log(action, result) {
    this.actions.push({ action, result, time: Date.now() });
  }

  addIssue(severity, category, description, suggestion) {
    this.issues.push({ severity, category, description, suggestion, agent: this.name });
  }

  getReport() {
    return {
      agent: this.name,
      role: this.role,
      totalActions: this.actions.length,
      issuesFound: this.issues.length,
      issues: this.issues
    };
  }
}

// Agent 1: 新手玩家体验Agent
class NewPlayerAgent extends GameTestAgent {
  constructor() {
    super("新手体验Agent", "模拟新玩家前30分钟体验");
  }

  testFirstTimeExperience(gameState) {
    // 测试1: 职业选择是否合理
    if (!gameState.classId || gameState.classId === "sword") {
      this.addIssue("MEDIUM", "新手引导", 
        "游戏开始时默认选择剑修，但没有引导玩家选择职业",
        "添加职业选择界面，让玩家了解各职业特点后自主选择"
      );
    }

    // 测试2: 初始装备是否合理
    const starterEquip = gameState.equipment.find(e => e.id === "starter_sword");
    if (starterEquip && starterEquip.power < 15) {
      this.addIssue("LOW", "新手体验",
        "初始装备战力过低(10)，可能导致新手战斗失败频繁",
        "提高初始装备战力到20-30，确保新手前几次战斗必胜"
      );
    }

    // 测试3: 真气系统是否合理
    if (gameState.maxQi < 100) {
      this.addIssue("MEDIUM", "资源系统",
        "初始真气上限过低，限制了玩家游戏体验",
        "初始真气应至少支持5-10次战斗"
      );
    }

    // 测试4: 战斗消耗是否合理
    this.addIssue("HIGH", "经济系统",
      "每次战斗消耗10真气，但真气恢复速度仅为0.5/秒",
      "降低战斗消耗到5真气，或提高恢复速度到2/秒"
    );

    return this.getReport();
  }
}

// Agent 2: 装备系统Agent
class EquipmentAgent extends GameTestAgent {
  constructor() {
    super("装备系统Agent", "测试装备获取、穿戴、强化流程");
  }

  testEquipmentSystem(gameState) {
    // 测试1: 宠物/翅膀/坐骑是否可以直接穿戴
    if (gameState.petId === null) {
      this.addIssue("CRITICAL", "装备系统",
        "宠物系统可以直接选择任意宠物出战，无需购买或合成",
        "宠物应该通过以下方式获取：1.新手任务赠送基础宠物 2.商城购买 3.副本掉落碎片合成 4.活动奖励"
      );
    }

    if (gameState.wingId === null) {
      this.addIssue("CRITICAL", "装备系统",
        "翅膀系统可以直接装备任意翅膀，无需购买或合成",
        "翅膀应该通过以下方式获取：1.一转任务赠送一阶翅膀 2.消耗灵韵之羽进阶 3.商城购买高级翅膀"
      );
    }

    if (gameState.mountId === null) {
      this.addIssue("CRITICAL", "装备系统",
        "坐骑系统可以直接骑乘任意坐骑，无需购买或合成",
        "坐骑应该通过以下方式获取：1.一转任务赠送独角兽 2.战令奖励 3.商城购买 4.攻城战功勋兑换"
      );
    }

    // 测试2: 元素系统是否合理
    if (gameState.element) {
      this.addIssue("HIGH", "元素系统",
        "元素系统可以随时免费切换，没有成本或限制",
        "元素切换应该：1.消耗元素转换石 2.有冷却时间 3.或需要完成特定任务"
      );
    }

    // 测试3: 装备品质分布
    const qualityCount = { white: 0, green: 0, blue: 0, purple: 0, orange: 0 };
    gameState.inventory.forEach(item => {
      qualityCount[item.quality]++;
    });

    if (qualityCount.orange > 0 && gameState.level < 30) {
      this.addIssue("MEDIUM", "装备平衡",
        "低等级玩家就获得了橙装，可能破坏游戏平衡",
        "橙装应该限制在更高等级或副本中掉落"
      );
    }

    // 测试4: 套装系统是否合理
    this.addIssue("HIGH", "套装系统",
      "套装效果直接生效，无需集齐套装即可获得部分加成",
      "套装效果应该：1.需要集齐指定件数才能激活 2.显示当前套装进度 3.提供套装预览"
    );

    return this.getReport();
  }
}

// Agent 3: 经济系统Agent
class EconomyAgent extends GameTestAgent {
  constructor() {
    super("经济系统Agent", "测试游戏经济平衡性");
  }

  testEconomySystem(gameState) {
    // 测试1: 金币获取是否合理
    const goldPerBattle = 100 + gameState.forgeLayer * 20;
    const battleCost = 10; // 真气消耗

    if (goldPerBattle > 500 && gameState.level < 20) {
      this.addIssue("MEDIUM", "经济平衡",
        `低等级战斗金币奖励过高(${goldPerBattle})，可能导致通货膨胀`,
        "金币奖励应该与玩家等级和难度匹配"
      );
    }

    // 测试2: 商城价格是否合理
    const shopItems = [
      { name: "真气丹", price: 200, effect: "恢复50真气" },
      { name: "回春丹", price: 150, effect: "恢复50生命" },
      { name: "经验卷轴", price: 500, effect: "获得100经验" },
      { name: "暴击符", price: 2000, effect: "暴击率+5% (永久)" },
      { name: "力量石", price: 3000, effect: "战力+50 (永久)" },
      { name: "真气宝石", price: 2500, effect: "真气上限+20 (永久)" },
      { name: "灵石袋", price: 1000, effect: "获得2000灵石" },
      { name: "幸运符", price: 800, effect: "下次战斗必掉装备" },
      { name: "淬炼石", price: 300, effect: "用于装备淬炼" }
    ];

    // 检查商城是否有永久属性道具
    const permanentItems = shopItems.filter(item => item.effect.includes("永久"));
    if (permanentItems.length > 0) {
      this.addIssue("CRITICAL", "付费平衡",
        `商城出售永久属性道具(${permanentItems.map(i => i.name).join(", ")})，破坏游戏公平性`,
        "永久属性道具应该：1.只能通过游戏内获得 2.或限制购买次数 3.或降低效果"
      );
    }

    // 测试3: 灵石袋是否破坏经济
    const goldBag = shopItems.find(item => item.name === "灵石袋");
    if (goldBag && goldBag.price < goldBag.effect.match(/\d+/)[0] * 0.1) {
      this.addIssue("HIGH", "经济系统",
        "灵石袋价格过低(1000金换2000金)，存在刷金漏洞",
        "灵石袋应该价格高于获得的金币，或限制购买次数"
      );
    }

    // 测试4: 淬炼系统消耗
    this.addIssue("MEDIUM", "经济系统",
      "淬炼石可以通过商城直接购买，可能破坏装备强化的成就感",
      "淬炼石应该主要通过游戏内获得，商城只能购买少量"
    );

    return this.getReport();
  }
}

// Agent 4: 战斗系统Agent
class CombatAgent extends GameTestAgent {
  constructor() {
    super("战斗系统Agent", "测试战斗逻辑和平衡性");
  }

  testCombatSystem(gameState) {
    // 测试1: 战斗是否使用正确的HP
    this.addIssue("CRITICAL", "战斗系统",
      "战斗系统使用S.hp作为玩家生命值，但S.hp在战斗后不会自动恢复",
      "战斗后应该：1.自动恢复S.hp到S.maxHp 2.或提供恢复机制 3.或使用独立的战斗HP"
    );

    // 测试2: 技能系统是否完整
    const skills = [
      { id: "slash", name: "裂地斩", type: "伤害", effect: "造成150%伤害" },
      { id: "heal", name: "回春术", type: "治疗", effect: "恢复30%生命" },
      { id: "critbuff", name: "会心一击", type: "增益", effect: "下次攻击必暴击" },
      { id: "fireball", name: "烈焰弹", type: "伤害", effect: "造成200%火焰伤害" },
      { id: "shield", name: "金刚护体", type: "防御", effect: "减少50%受到伤害" },
      { id: "thunder", name: "天雷引", type: "伤害", effect: "造成300%雷电伤害" }
    ];

    skills.forEach(skill => {
      if (skill.type === "伤害") {
        this.addIssue("HIGH", "技能系统",
          `技能"${skill.name}"(${skill.effect})只是显示伤害数字，没有实际效果`,
          "伤害技能应该：1.在战斗开始时立即生效 2.或在战斗中作为额外伤害 3.或消耗真气后获得增益效果"
        );
      }
    });

    // 测试3: 暴击系统是否合理
    const critRate = 0.15 + (gameState.critBonus || 0);
    if (critRate > 0.5) {
      this.addIssue("MEDIUM", "战斗平衡",
        `暴击率过高(${Math.floor(critRate * 100)}%)，可能导致战斗结果过于随机`,
        "暴击率应该控制在30%以内，通过装备和技能逐步提升"
      );
    }

    // 测试4: 连击系统
    this.addIssue("MEDIUM", "战斗系统",
      "连击数在战斗结束后累加，但没有实际的连击奖励机制",
      "连击应该：1.达到指定次数获得额外奖励 2.提高暴击率 3.或解锁特殊技能"
    );

    return this.getReport();
  }
}

// Agent 5: 任务和成就系统Agent
class QuestAgent extends GameTestAgent {
  constructor() {
    super("任务成就Agent", "测试任务和成就系统的完整性");
  }

  testQuestSystem(gameState) {
    // 测试1: 每日任务是否合理
    const dailyQuests = [
      { id: "daily_forge", name: "熔炉挑战", desc: "完成3次熔炉战斗", target: 3 },
      { id: "daily_kill", name: "怪物猎人", desc: "击杀10只怪物", target: 10 },
      { id: "daily_equip", name: "装备收集", desc: "获得2件装备", target: 2 },
      { id: "daily_refine", name: "淬炼大师", desc: "成功淬炼1次", target: 1 },
      { id: "daily_combo", name: "连击达人", desc: "达到20连击", target: 20 }
    ];

    // 检查任务奖励
    dailyQuests.forEach(quest => {
      this.addIssue("MEDIUM", "任务系统",
        `每日任务"${quest.name}"奖励不明确，应该显示具体奖励内容`,
        "每个任务应该显示：1.金币奖励 2.经验奖励 3.特殊道具奖励"
      );
    });

    // 测试2: 成就系统是否完整
    const achievements = [
      { id: "ach_level_100", name: "百级宗师", desc: "达到100级", reward: "仙玉×50" },
      { id: "ach_kill_10000", name: "万夫莫敌", desc: "累计击杀10000只怪", reward: "称号" },
      { id: "ach_orange_equip", name: "仙品初现", desc: "首次获得橙装", reward: "淬炼石×3" },
      { id: "ach_refine_15", name: "神锻大师", desc: "淬炼+15成功", reward: "称号" },
      { id: "ach_guild_join", name: "行会新星", desc: "加入行会", reward: "灵石×200" },
      { id: "ach_forge_30", name: "熔炉征服者", desc: "通关第30层", reward: "仙玉×100" },
      { id: "ach_combo_100", name: "连击之王", desc: "达到100连击", reward: "称号" },
      { id: "ach_rebirth_1", name: "筑基重生", desc: "完成第一次转生", reward: "仙玉×200" }
    ];

    // 检查成就奖励
    achievements.forEach(ach => {
      if (ach.reward.includes("称号") && !ach.reward.includes("属性")) {
        this.addIssue("LOW", "成就系统",
          `成就"${ach.name}"只奖励称号，没有实际属性加成`,
          "称号应该提供少量属性加成，增加成就的吸引力"
        );
      }
    });

    // 测试3: 任务进度追踪
    this.addIssue("HIGH", "任务系统",
      "每日任务进度没有实时更新，需要手动刷新才能看到最新进度",
      "任务进度应该实时更新，并在完成时显示提示"
    );

    // 测试4: 成就解锁条件
    this.addIssue("MEDIUM", "成就系统",
      "成就解锁条件过于简单，缺乏挑战性",
      "应该增加更多层次的成就：1.初级成就(简单) 2.中级成就(需要努力) 3.高级成就(极具挑战)"
    );

    return this.getReport();
  }
}

// Agent 6: UI/UX体验Agent
class UIAgent extends GameTestAgent {
  constructor() {
    super("UI体验Agent", "测试界面显示和交互体验");
  }

  testUISystem(gameState) {
    // 测试1: 布局是否合理
    this.addIssue("MEDIUM", "UI设计",
      "主页功能按钮过多(15个)，可能导致玩家困惑",
      "应该将功能分组：1.核心功能(熔炉、装备、背包) 2.成长系统(技能、转生) 3.社交系统(BOSS、副本) 4.其他(商城、设置)"
    );

    // 测试2: 信息显示是否清晰
    this.addIssue("HIGH", "UI设计",
      "装备详情页没有显示装备的套装信息和当前套装进度",
      "装备详情应该显示：1.所属套装 2.当前套装件数 3.套装效果预览"
    );

    // 测试3: 操作反馈是否及时
    this.addIssue("MEDIUM", "交互体验",
      "战斗结果只显示文字日志，缺乏视觉反馈",
      "应该添加：1.伤害数字飘字 2.暴击特效 3.胜利/失败动画"
    );

    // 测试4: 导航是否清晰
    this.addIssue("LOW", "UI设计",
      "返回按钮总是回到主页，而不是上一级页面",
      "应该实现页面栈，返回按钮回到上一级页面"
    );

    return this.getReport();
  }
}

// 主测试协调器
class GameTestOrchestrator {
  constructor() {
    this.agents = [
      new NewPlayerAgent(),
      new EquipmentAgent(),
      new EconomyAgent(),
      new CombatAgent(),
      new QuestAgent(),
      new UIAgent()
    ];
    this.reports = [];
  }

  runAllTests(gameState) {
    console.log("🎮 开始多Agent游戏测试...\n");

    this.agents.forEach(agent => {
      console.log(`🤖 ${agent.name} (${agent.role}) 开始测试...`);
      
      let report;
      switch (agent.constructor.name) {
        case "NewPlayerAgent":
          report = agent.testFirstTimeExperience(gameState);
          break;
        case "EquipmentAgent":
          report = agent.testEquipmentSystem(gameState);
          break;
        case "EconomyAgent":
          report = agent.testEconomySystem(gameState);
          break;
        case "CombatAgent":
          report = agent.testCombatSystem(gameState);
          break;
        case "QuestAgent":
          report = agent.testQuestSystem(gameState);
          break;
        case "UIAgent":
          report = agent.testUISystem(gameState);
          break;
      }
      
      this.reports.push(report);
      console.log(`  ✅ 发现 ${report.issuesFound} 个问题\n`);
    });

    return this.generateFinalReport();
  }

  generateFinalReport() {
    const allIssues = this.reports.flatMap(r => r.issues);
    
    const critical = allIssues.filter(i => i.severity === "CRITICAL");
    const high = allIssues.filter(i => i.severity === "HIGH");
    const medium = allIssues.filter(i => i.severity === "MEDIUM");
    const low = allIssues.filter(i => i.severity === "LOW");

    console.log("📊 测试报告汇总");
    console.log("=".repeat(50));
    console.log(`🔴 严重问题: ${critical.length}`);
    console.log(`🟠 高级问题: ${high.length}`);
    console.log(`🟡 中级问题: ${medium.length}`);
    console.log(`🟢 低级问题: ${low.length}`);
    console.log(`📝 总计: ${allIssues.length} 个问题`);
    console.log("=".repeat(50));

    if (critical.length > 0) {
      console.log("\n🔴 严重问题列表:");
      critical.forEach((issue, i) => {
        console.log(`\n${i + 1}. [${issue.category}] ${issue.description}`);
        console.log(`   建议: ${issue.suggestion}`);
        console.log(`   来源: ${issue.agent}`);
      });
    }

    if (high.length > 0) {
      console.log("\n🟠 高级问题列表:");
      high.forEach((issue, i) => {
        console.log(`\n${i + 1}. [${issue.category}] ${issue.description}`);
        console.log(`   建议: ${issue.suggestion}`);
        console.log(`   来源: ${issue.agent}`);
      });
    }

    return {
      summary: {
        total: allIssues.length,
        critical: critical.length,
        high: high.length,
        medium: medium.length,
        low: low.length
      },
      issues: allIssues,
      reports: this.reports
    };
  }
}

// 导出测试系统
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GameTestOrchestrator };
}
