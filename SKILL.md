---
name: prescription-research
version: "1.0"
author: "张海龙"
description: "各国处方调研工作流。输入药品英文通用名(INN)+剂型+规格，自动搜索美日俄欧等35+国家官方药品数据库，提取处方组成与用量信息，翻译为中文，生成结构化Word报告(.docx)。触发词：处方调研、处方查询、药品处方、查处方、prescription research、各国处方。当用户询问'查XX药的处方'或'调研XX药品处方'时使用此skill。"
license: MIT
---

# 各国处方调研工作流 v1.0

**作者**: 张海龙  
**版本**: 1.0  
**适用平台**: Claude Code / Claude Desktop / Cursor / Hermes / VS Code / 及其他支持Skill的AI编程工具

## 概述

本工作流基于晶易药学整理的《欧盟28国及美日俄上市药品检索方法》，实现全自动批量各国处方调研。输入药品英文通用名，自动搜索35+国家/地区的官方药品数据库，提取处方组成和用量信息，生成结构化DOCX报告。

## 适用场景

- 仿制药一致性评价的参比制剂处方调研
- 原研药品处方组成与用量信息收集
- 各国上市药品说明书(SPC/PIL)信息汇总
- BE试验前处方信息准备工作

## 安装

```bash
git clone <repo-url>
cd prescription-research
npm install
```

### 集成到 AI 工具

将整个目录放到项目的 `.claude/skills/prescription-research/` 下即可自动发现。

详细安装说明见 [INSTALL.md](INSTALL.md)。

## 工作流程

### 阶段1：输入确认

收集以下信息：

1. **药品英文通用名 (INN)** — 必填，如 Paracetamol, Metformin
2. **剂型** — 必填，如 Tablet, Capsule, Injection
3. **规格** — 必填，如 500mg, 10mg/mL
4. **商品名（可选）** — 如已知，可提供以辅助搜索
5. **目标国家（可选）** — 默认搜索全部国家，可指定子集

### 阶段2：名称翻译准备

将英文INN翻译为各当国语言关键词：

| 语种 | 翻译方法 | 适用国家 |
|------|----------|----------|
| 日语 | WebSearch "英文名 日本語 医薬品" 或查JAN数据库 | JP |
| 俄语 | WebSearch "英文名 по-русски лекарство" 或谷歌翻译 | RU |
| 法语 | WebSearch "英文名 français médicament" | FR, BE, LU |
| 德语 | WebSearch "英文名 deutsch Arzneimittel" | DE, AT |
| 西班牙语 | WebSearch "英文名 español medicamento" | ES, AR |
| 意大利语 | WebSearch "英文名 italiano farmaco" | IT |
| 葡萄牙语 | WebSearch "英文名 português medicamento" | PT |
| 其他欧盟语言 | WebSearch "英文名 + [语言名] translation drug" | 各对应国家 |

**重要**: 搜索时需灵活使用商品名和活性成分名。不同国家对同一药品的拼写可能略有差异（如Chorionic Gonadotrophin vs CHORIONIC GONADOTROPIN），应尝试多种拼写变体。

**先查各国商品名**（可选，提高搜索精度）:
- Drugs.com: `https://www.drugs.com/international/`
- KEGG DRUG: `http://www.genome.jp/kegg/drug/`
- 马丁代尔大典 Proprietary Preparations 部分

### 阶段3：逐国并行搜索

加载 `countries.json` 获取完整国家配置。搜索分为4个优先级批次执行：

#### 批次1：最快速（英文/大数据库）
| 国家 | 搜索策略 |
|------|----------|
| 美国 FDA | WebSearch "site:accessdata.fda.gov INN" + WebFetch Drugs@FDA |
| 日本 PMDA | WebSearch "site:pmda.go.jp 日文名" + WebFetch PMDA搜索页 |
| 英国 MHRA | WebSearch "site:products.mhra.gov.uk INN" |
| 欧盟 EMA | WebSearch "site:ema.europa.eu INN" |
| 欧盟 HMA | WebFetch https://mri.medagencies.org/Human/ 搜索INN |

#### 批次2：良好（多语言支持）
德国、法国、意大利、西班牙、荷兰、俄罗斯、澳大利亚、阿根廷

#### 批次3：中等
比利时、丹麦、爱尔兰、葡萄牙、瑞典、芬兰、奥地利、挪威、波兰、捷克、匈牙利

#### 批次4：较慢（小语种/无直接搜索）
希腊、塞浦路斯、马耳他、斯洛伐克、斯洛文尼亚、爱沙尼亚、拉脱维亚、立陶宛、罗马尼亚、保加利亚、克罗地亚、冰岛、卢森堡

#### 搜索关键词模板

每个国家使用当国语言关键词：

```
# 通用搜索模式
WebSearch: "site:[官网域名] [当国语言药品名] [剂型]"
WebSearch: "[当国语言药品名] SmPC [国家名]"
WebSearch: "[当国语言药品名] package leaflet [国家名]"

# 日本专用
WebSearch: "site:pmda.go.jp [日文名] 添付文書"
WebSearch: "site:info.pmda.go.jp [日文名]"

# 俄罗斯专用
WebSearch: "site:grls.rosminzdrav.ru [俄文名]"
WebSearch: "[俄文名] инструкция препарат"

# FDA专用
WebSearch: "site:dailymed.nlm.nih.gov [INN]"
WebFetch "https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=[INN]"
```

### 阶段4：结果提取

对每个搜索到结果的国家，提取以下信息：

1. **处方组成 (Composition)**:
   - 活性成分 (Active ingredient) 及用量
   - 辅料 (Excipients) 种类及用量（如有）
   - 从SPC/SmPC的"COMPOSITION"、"QUALITATIVE AND QUANTITATIVE COMPOSITION"章节提取

2. **用量信息 (Dosage)**:
   - 从SPC的"POSOLOGY AND METHOD OF ADMINISTRATION"章节提取
   - 包括用法用量、给药途径

3. **原文保存**: 完整保存提取段落的原始语言文本

### 阶段5：翻译

将提取的原文翻译为中文：

```
# 翻译方法
1. 优先使用WebSearch搜索已有中文翻译资料
2. 使用翻译工具逐段翻译
3. 医学术语需保持准确，必要时标注原文术语

# 翻译内容
- 处方组成 → 翻译为中文，保留专业术语英文
- 用量说明 → 完整翻译，剂量数字保留
- 辅料列表 → 翻译辅料名称，保留化学名英文
```

### 阶段6：DOCX报告生成

使用 `generate-report.js` 脚本生成最终报告。报告结构如下：

```
封面
├── 标题: [药品英文名] 各国处方调研报告
├── 药品信息: INN名称、剂型、规格
├── 调研日期、国家数量

正文
├── 一、药品基本信息
│   └── 英文名、中文名、CAS号、剂型、规格、商品名列表
│
├── 二、各国处方信息汇总表
│   └── 表格: 序号|国家|官网链接|搜索关键词|处方及用量(原文)|处方及用量(中文)|状态
│
├── 三、各国详细结果
│   ├── 3.1 美国 FDA (来源链接 + 处方原文 + 中文翻译)
│   ├── 3.2 日本 PMDA ...
│   └── ...
│
├── 四、未检索到信息的国家
│   ├── 国家列表
│   ├── 搜索过程截图
│   └── 备注说明
│
└── 五、总结与建议
    ├── 信息完整度评估
    └── 后续工作建议
```

### 阶段7：未找到处理

对于搜索无结果的国家：

1. **截图**: 使用WebFetch获取该国官网搜索结果页面内容，作为"已搜索但未找到"的证据
2. **备注信息**:
   - 使用的搜索关键词（当国语言）
   - 可能原因（该药品未在该国上市、商品名不同、集中审评程序等）

```
# 方法1: WebFetch搜索结果页面，提取关键文本作为证据
WebFetch "[搜索URL]" → 提取 "No results found" 或类似提示

# 方法2: 在DOCX中插入备注框
在对应的国家行中，添加备注："已使用关键词[XXX]在[官网名]搜索，未找到相关结果"
```

## 国家数据库

完整国家配置见 `countries.json`，包含：
- 35+国家/地区的官方药品数据库URL
- 当国语言和搜索语言
- 药品监管机构名称（中/英/当国）
- 搜索参数和注意事项

## DOCX生成

### 依赖安装

```bash
npm install
```

### 生成命令

```bash
node generate-report.js \
  --drug "Paracetamol" \
  --form "Tablet" \
  --strength "500mg" \
  --results results.json \
  --output "Paracetamol_各国处方调研报告.docx"
```

### results.json 格式

```json
[
  {
    "country_zh": "美国",
    "country_en": "United States",
    "status": "found",
    "url": "https://dailymed.nlm.nih.gov/...",
    "keyword": "Paracetamol",
    "original": ["Active ingredient: ...", "Inactive ingredients: ..."],
    "translated": ["活性成分：...", "辅料：..."]
  },
  {
    "country_zh": "卢森堡",
    "country_en": "Luxembourg",
    "status": "not_found",
    "url": "https://sante.public.lu/fr.html",
    "keyword": "Paracétamol",
    "note": "仅公布AMM清单，详细SPC在原产国网站"
  }
]
```

### 表格样式规范

- 主表列：序号(5%) | 国家(10%) | 官网链接(15%) | 搜索关键词(10%) | 处方及用量原文(30%) | 处方及用量中文(30%)
- 找到信息的行：绿色浅底 (#E2EFDA)
- 未找到的行：黄色浅底 (#FFF2CC) + 备注
- 字体：英文 Arial 10pt，中文 Microsoft YaHei 10pt
- 页面：A4纵向，1英寸页边距

## 验证清单

完成调研后在报告中标注以下检查项：

- [ ] 每个国家使用当国语言关键词进行了搜索
- [ ] 搜索结果来源为官方数据库（非第三方网站）
- [ ] 原文提取准确完整（包含剂型、规格、辅料全称）
- [ ] 翻译准确（医学术语专业、剂量数字无误）
- [ ] 未找到的国家已标注搜索关键词和可能原因
- [ ] 所有链接可访问

## 注意事项

1. **名称变体**: 不同国家对同一药物的名称拼写可能有差异（如Chorionic Gonadotrophin/CHORIONIC GONADOTROPIN），需尝试多种变体
2. **多语言搜索**: 严格使用当国语言关键词，英文通用名在非英语国家可能搜索不到结果
3. **EMA集中审评**: 集中审评程序药品在EMA官网有统一信息，各成员国可能直接链接至EMA
4. **卢森堡特殊**: 卢森堡只能查到AMM清单，详细SPC需到原产国（比/法/德）获取
5. **俄罗斯优势**: 俄罗斯是少数公布辅料用量的国家，阿根廷查不到的品种可查俄罗斯
6. **日本优势**: PMDA信息量极大，包含申报资料和审评报告，但说明书不含毒理研究
7. **保加利亚限制**: 无可搜索框，需按字母排序手动浏览
8. **部分国家官网可能被墙**: 中国大陆访问某些国外官网可能需要特殊网络环境
