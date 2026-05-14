# 各国处方调研 Skill v1.0

[![Version](https://img.shields.io/badge/version-1.0-blue)](package.json)
[![Author](https://img.shields.io/badge/author-张海龙-orange)](#)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](#)

> Prescription Research Workflow — 输入药品英文通用名，自动搜索美/日/俄/欧等 35+ 国家官方药品数据库，提取处方组成与用量，生成结构化 Word 报告。

---

## 功能介绍

| 功能 | 说明 |
|---|---|
| 多国覆盖 | 美国 FDA、日本 PMDA、英国 MHRA、德国 BfArM、法国 ANSM、意大利 AIFA、西班牙 AEMPS、俄罗斯 GRLS、澳大利亚 TGA、阿根廷 ANMAT... 共 35+ 国家/地区 |
| 多语言搜索 | 自动将英文通用名翻译为日语、俄语、法语、德语、意大利语、西班牙语等 24 种当国语言进行搜索 |
| 处方提取 | 提取活性成分、辅料种类及用量、用法用量等完整处方信息 |
| 双语输出 | 原文+中文翻译对照，专业医学术语准确翻译 |
| DOCX 报告 | 封面 → 目录 → 汇总表 → 逐国详情 → 未找到标注 → 总结建议 |

---

## 快速开始

### 安装

```bash
# 克隆仓库
git clone <your-repo-url>
cd prescription-research

# 安装依赖（仅需 Node.js >= 18）
npm install
```

### 在 AI 工具中使用

**Claude Code**（推荐）：
```bash
# 将 skill 目录放到项目下
cp -r prescription-research 你的项目/.claude/skills/

# 启动 Claude Code
cd 你的项目
claude

# 对话中直接说：
"查 Estradiol 50mcg transdermal patch 各国处方"
```

**Cursor**：
```
在 Chat 中引用: @.claude/skills/prescription-research/SKILL.md
然后输入调研请求
```

**Hermes**：
```yaml
# hermes.yaml
skills:
  - name: prescription-research
    path: .claude/skills/prescription-research/SKILL.md
```

### 命令行独立使用

```bash
# 准备好搜索结果JSON后，独立生成DOCX
node generate-report.js \
  --drug "Estradiol" \
  --form "Transdermal System" \
  --strength "50mcg/day" \
  --results results.json \
  --output "报告.docx"
```

---

## 示例

输入：
```
查 Estriol 1mg/g vaginal cream 各国处方
```

输出报告截图：

| 汇总表 | 详细结果 |
|--------|----------|
| 国家 | 处方及用量原文 |
| 美国 | ❌ Estriol 未在 FDA 获批（仅 Estradiol 可用） |
| 英国 | Ovestin 1mg/g: Estriol 1.0mg + Octyldodecanol 50mg + Glycerol 120mg... |
| 德国 | Ovestin Vaginalcreme: BfArM Nr. 01363578... |
| 日本 | エストリエース腟用クリーム (持田製薬)... |
| ... | ... |

> 详见 [`sample-results.json`](sample-results.json) 和生成的 DOCX 报告。

---

## 项目结构

```
prescription-research/
├── SKILL.md              # Skill 核心定义文件
├── countries.json         # 35+ 国家数据库配置
├── generate-report.js     # DOCX 报告生成脚本
├── INSTALL.md             # 多渠道安装详解
├── sample-results.json    # 示例结果数据
├── package.json           # Node.js 项目配置
├── .gitignore
├── LICENSE
└── README.md
```

---

## 支持的 AI 平台

| 平台 | 安装方式 | 文档 |
|------|----------|------|
| Claude Code | `.claude/skills/` 自动发现 | [INSTALL.md §1](INSTALL.md#1-claude-code推荐) |
| Cursor | `.cursorrules` / Agent 引用 | [INSTALL.md §2](INSTALL.md#2-cursor) |
| Hermes | `hermes.yaml` + `/skill` 命令 | [INSTALL.md §3](INSTALL.md#3-hermes) |
| VS Code | Claude 插件自动加载 | [INSTALL.md §4](INSTALL.md#4-vs-code--claude-插件) |
| Claude Desktop/Web | 手动粘贴上下文 | [INSTALL.md §5](INSTALL.md#5-claude-desktop--web) |
| GitHub Copilot | `@workspace` 注释指令 | [INSTALL.md §6](INSTALL.md#6-其他主流渠道) |

完整安装指南见 [INSTALL.md](INSTALL.md)。

---

## 覆盖国家清单

```
美国 · 日本 · 俄罗斯 · 英国 · 德国 · 法国 · 意大利 · 西班牙
荷兰 · 比利时 · 卢森堡 · 爱尔兰 · 丹麦 · 瑞典 · 芬兰 · 挪威
冰岛 · 奥地利 · 葡萄牙 · 希腊 · 波兰 · 捷克 · 匈牙利 · 罗马尼亚
保加利亚 · 克罗地亚 · 斯洛伐克 · 斯洛文尼亚 · 爱沙尼亚
拉脱维亚 · 立陶宛 · 马耳他 · 塞浦路斯 · 澳大利亚 · 阿根廷
欧盟 EMA · 欧盟 HMA/MRI
```

---

## 贡献

欢迎提交 Issue 和 Pull Request。

### 贡献方向
- 增加新国家/地区数据库
- 优化搜索关键词模板
- 改进 DOCX 报告模板样式
- 新增其他 AI 平台适配

---

## 许可

MIT License. See [LICENSE](LICENSE).

---

**作者**: 张海龙  
**版本**: 1.0
