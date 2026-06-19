/**
 * 游戏测试运行器 - 执行多Agent测试并生成报告
 */

const { GameTestOrchestrator } = require('./game-test-agents');

// 模拟游戏状态
const gameState = {
  name: "玄铁客",
  level: 1,
  power: 100,
  hp: 100,
  maxHp: 100,
  qi: 100,
  maxQi: 100,
  gold: 1000,
  jade: 50,
  forgeLayer: 1,
  forgeCombo: 0,
  totalKills: 0,
  equipment: [
    { id: "starter_sword", name: "新手铁剑", quality: "white", slot: "weapon", power: 10, equipped: true }
  ],
  inventory: [
    { id: "starter_sword", name: "新手铁剑", quality: "white", slot: "weapon", power: 10, equipped: true }
  ],
  skills: { slash: { unlocked: true, level: 1 } },
  rebirth: 0,
  exp: 0,
  expNext: 100,
  maxUnlockedLayer: 1,
  critBonus: 0,
  classId: "sword",
  element: "fire",
  petId: null,
  wingId: null,
  mountId: null,
  achievements: {},
  dailyQuests: {},
  dungeonRuns: {}
};

// 运行测试
console.log("🚀 启动玄铁战纪游戏测试系统...\n");
console.log("📋 测试目标:");
console.log("  1. 新手玩家体验");
console.log("  2. 装备系统完整性");
console.log("  3. 经济系统平衡性");
console.log("  4. 战斗系统逻辑");
console.log("  5. 任务成就系统");
console.log("  6. UI/UX体验");
console.log("");

const orchestrator = new GameTestOrchestrator();
const report = orchestrator.runAllTests(gameState);

// 生成修复建议
console.log("\n🔧 修复建议优先级:");
console.log("=".repeat(50));

const criticalIssues = report.issues.filter(i => i.severity === "CRITICAL");
const highIssues = report.issues.filter(i => i.severity === "HIGH");

if (criticalIssues.length > 0) {
  console.log("\n1️⃣ 立即修复 (严重问题):");
  criticalIssues.forEach((issue, i) => {
    console.log(`   ${i + 1}. ${issue.description}`);
    console.log(`      → ${issue.suggestion}`);
  });
}

if (highIssues.length > 0) {
  console.log("\n2️⃣ 优先修复 (高级问题):");
  highIssues.forEach((issue, i) => {
    console.log(`   ${i + 1}. ${issue.description}`);
    console.log(`      → ${issue.suggestion}`);
  });
}

console.log("\n" + "=".repeat(50));
console.log("📊 测试完成！共发现 " + report.summary.total + " 个问题。");
console.log("   其中 " + report.summary.critical + " 个严重问题需要立即修复。");

// 保存报告到文件
const fs = require('fs');
const reportPath = './tests/game-test-report.json';
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\n📄 详细报告已保存到: ${reportPath}`);
