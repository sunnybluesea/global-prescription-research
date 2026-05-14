# 各国处方调研 Skill — 安装与操作手册 v1.0

**作者**: 张海龙 | **更新日期**: 2026-05-14

---

## 目录

1. [Skill 简介](#skill-简介)
2. [前置依赖](#前置依赖)
3. [Claude Code 安装与使用](#1-claude-code-推荐)
4. [Cursor 安装与使用](#2-cursor)
5. [Hermes 安装与使用](#3-hermes)
6. [VS Code + Claude 插件](#4-vs-code--claude-插件)
7. [Claude Desktop / Web](#5-claude-desktop--web)
8. [GitHub Copilot / Cline / 其他](#6-其他主流渠道)
9. [命令行独立运行](#7-命令行独立运行-docx生成)
10. [常见问题](#常见问题)

---

## Skill 简介

本 Skill 是一个**药品处方信息自动调研工具**，基于各国官方药品监管机构数据库（FDA、PMDA、EMA、MHRA等），自动搜索、提取、翻译处方组成与用量信息，生成结构化 Word 报告。

**输入**: 药品英文通用名 (INN) + 剂型 + 规格  
**输出**: DOCX 报告（含原文+中文翻译+链接+未找到标注）

---

## 前置依赖

```bash
# 1. Node.js >= 18 (用于DOCX生成)
node -v

# 2. 克隆仓库并安装依赖
git clone <repo-url>
cd prescription-research
npm install
```

---

## 1. Claude Code（推荐）

Claude Code 是 Anthropic 官方 CLI 工具，Skill 支持最完整。

### 安装 Claude Code

```bash
# macOS / Linux / Windows (WSL)
npm install -g @anthropic-ai/claude-code

# 启动
claude
```

### 安装本 Skill

```bash
# 方式一：将整个目录放到项目 .claude/skills/ 下
cd 你的项目目录
mkdir -p .claude/skills/
cp -r prescription-research .claude/skills/

# 方式二：放到用户全局 skills 目录
mkdir -p ~/.claude/skills/
cp -r prescription-research ~/.claude/skills/
```

### 使用

```bash
# 在项目目录下启动 Claude Code
cd 你的项目目录
claude

# 对话中直接说：
"查 Estradiol 50mcg transdermal patch 各国处方"
"调研 Paracetamol 500mg tablet 处方"
```

Claude Code 会自动识别 `.claude/skills/` 目录下的 Skill 并加载。

### 工作流示意

```
你说: "查 Estriol 1mg/g cream 处方"
    ↓
Skill自动激活 → 确认药品/剂型/规格
    ↓
Claude并行搜索35+国家官网 → 提取处方信息
    ↓
翻译为中文 → 生成 DOCX 报告
    ↓
报告输出到当前目录
```

---

## 2. Cursor

Cursor 支持自定义 Rules 和 Skills。

### 安装

1. 打开 Cursor → Settings → Rules
2. 或者直接在项目根目录创建 `.cursorrules` 文件

### 方式A：通过 .cursorrules（推荐）

将 Skill 核心指令写入 `.cursorrules`：

```markdown
# 各国处方调研

当用户请求处方调研时，遵循以下工作流：
1. 确认药品英文通用名(INN)、剂型、规格
2. 将INN翻译为各当国语言（日/俄/法/德/意/西/葡等）
3. 使用 WebSearch 搜索各国官方药品数据库
4. 提取处方组成和用量信息
5. 翻译为中文
6. 运行 node prescription-research/generate-report.js 生成DOCX
```

### 方式B：通过 Agent 模式

在 Cursor 的 Agent 对话中，直接引用 Skill 文件路径：

```
@.claude/skills/prescription-research/SKILL.md
查 Estradiol 50mcg patch 各国处方
```

### 使用

在 Cursor Chat 或 Composer 中：
```
用 prescription-research skill 查 Metformin 500mg tablet 各国处方
```

---

## 3. Hermes

[HERMES](https://github.com/hermes-ai/hermes) 是一个开源的 AI 编程助手框架，支持自定义工作流。

### 安装

```bash
# 安装 Hermes
npm install -g @anthropic-ai/hermes  # 或 pip install hermes-ai
```

### 集成本 Skill

Hermes 支持加载 Claude Code 格式的 Skill 文件：

```bash
# 方式一：通过 skills 目录
mkdir -p ~/.hermes/skills/prescription-research
cp SKILL.md countries.json generate-report.js ~/.hermes/skills/prescription-research/

# 方式二：通过 hermes.yaml 配置
cat > hermes.yaml << 'EOF'
skills:
  - name: prescription-research
    path: .claude/skills/prescription-research/SKILL.md
    description: 各国处方调研工作流
EOF
```

### 使用

```bash
hermes chat
# 在对话中说:
/skill prescription-research
查 Estradiol transdermal system 各国处方
```

或在配置中设置自动触发关键字：
```yaml
skills:
  - name: prescription-research
    triggers:
      - "处方调研"
      - "查处方"
      - "prescription research"
```

---

## 4. VS Code + Claude 插件

### 安装

1. 安装 VS Code 插件 **"Claude Code"**（Anthropic 官方）
2. 打开项目目录
3. 确保 `.claude/skills/prescription-research/` 存在

### 使用

- 打开 Command Palette → `Claude: Start Chat`
- 或在侧边栏 Claude 面板中直接对话

```
查 Estriol 1mg/g cream 各国处方
```

VS Code 插件会自动发现项目 `.claude/skills/` 下的 Skill。

---

## 5. Claude Desktop / Web

### Claude Desktop 应用

1. 下载 [Claude Desktop](https://claude.ai/download)
2. 打开本项目文件夹（或将 Skill 文件拖入对话上下文）
3. 将 `SKILL.md` 的内容粘贴到对话开头

```
[Skill: prescription-research]
请按照以下工作流处理我的请求：
[粘贴 SKILL.md 核心内容]
---
查 Estradiol 50mcg patch 各国处方
```

### Claude Web (claude.ai)

1. 访问 https://claude.ai
2. 上传 `SKILL.md` 和 `countries.json` 作为附件
3. 输入调研请求

**注意**: Web 版不支持自动加载 Skill，需手动提供上下文。

---

## 6. 其他主流渠道

### GitHub Copilot / Copilot Chat

```bash
# 在 VS Code 中安装 Copilot 插件后
# 用注释形式提供指令：

// @workspace 按照以下处方调研工作流执行:
// 1. 药品: Estradiol 50mcg transdermal patch
// 2. 搜索各国FDA/EMA/PMDA/MHRA官方数据库
// 3. 提取处方组成和用量信息
// 4. 翻译为中文
// 5. 运行 prescription-research/generate-report.js 生成DOCX
```

### Cline (VS Code 插件)

Cline 支持自定义 `.clinerules`：

```bash
# 在项目根目录创建 .clinerules 文件
echo "处方调研时，加载 .claude/skills/prescription-research/SKILL.md" > .clinerules
```

### Continue.dev

在 `~/.continue/config.json` 中添加：

```json
{
  "customCommands": [
    {
      "name": "处方调研",
      "prompt": "加载 prescription-research/SKILL.md 并执行处方调研工作流",
      "description": "各国处方调研"
    }
  ]
}
```

### Aider

```bash
# 在 .aider.conf.yml 中添加
readme: .claude/skills/prescription-research/SKILL.md
```

---

## 7. 命令行独立运行（DOCX生成）

如果只需要生成报告（已有搜索结果），可独立运行脚本：

```bash
# 1. 准备结果文件 results.json
# 2. 运行生成脚本
cd prescription-research
node generate-report.js \
  --drug "Estradiol" \
  --form "Transdermal System" \
  --strength "50mcg/day" \
  --results results.json \
  --output "报告.docx"

# 输出:
# 报告已生成: 报告.docx
# 覆盖国家数: 36
# 已找到: 15
# 未找到: 21
```

### results.json 格式

```json
[
  {
    "country_zh": "美国",
    "country_en": "United States",
    "status": "found",
    "url": "https://dailymed.nlm.nih.gov/...",
    "keyword": "Estradiol transdermal 50mcg",
    "original": ["处方原文第1行", "第2行"],
    "translated": ["处方译文第1行", "第2行"]
  },
  {
    "country_zh": "卢森堡",
    "country_en": "Luxembourg",
    "status": "not_found",
    "url": "https://sante.public.lu/fr.html",
    "keyword": "Estradiol 50µg",
    "note": "仅公布AMM清单，详细SPC在原产国网站"
  }
]
```

---

## 8. 快速测试

```bash
cd prescription-research

# 使用样本数据测试
node generate-report.js \
  --drug "Paracetamol" \
  --form "Tablet" \
  --strength "500mg" \
  --results sample-results.json \
  --output "测试报告.docx"
```

---

## 常见问题

### Q: Skill 没有自动激活？
A: 确保 SKILL.md 在 `.claude/skills/prescription-research/` 目录下，且 frontmatter 中包含正确的 `name` 和 `description` 字段。

### Q: DOCX 生成报错 "Cannot find module 'docx'"？
A: 在 skill 目录下运行 `npm install`。

### Q: 某些国家官网无法访问？
A: 部分国外药品监管机构网站可能需要特殊网络环境。可手动补充搜索结果到 `results.json`，再用脚本生成报告。

### Q: 如何只搜索特定国家？
A: 对话中指定国家列表：
```
查 Estradiol patch 处方，只搜索 美国 日本 英国 德国
```

### Q: 如何添加新国家？
A: 编辑 `countries.json`，按现有格式添加新国家条目，包含 `id`, `name_zh`, `name_en`, `agency`, `databases` 等字段。

### Q: 支持哪些语言关键词搜索？
A: 目前支持 24 种语言：日语、俄语、法语、德语、意大利语、西班牙语、葡萄牙语、荷兰语、芬兰语、瑞典语、丹麦语、挪威语、冰岛语、希腊语、波兰语、捷克语、匈牙利语、罗马尼亚语、保加利亚语、克罗地亚语、斯洛伐克语、斯洛文尼亚语、爱沙尼亚语、拉脱维亚语、立陶宛语。

---

**作者**: 张海龙  
**版本**: 1.0  
**反馈**: 如有问题或建议，请提交 Issue 或联系作者。
