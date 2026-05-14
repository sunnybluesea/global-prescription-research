#!/usr/bin/env node
/**
 * 各国处方调研报告生成器 v1.0
 * 作者: 张海龙
 * 用法: node generate-report.js --drug "Paracetamol" --form "Tablet" --strength "500mg" --results results.json --output report.docx
 */

const fs = require("fs");
const path = require("path");

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle,
  WidthType, ShadingType, PageNumber, PageBreak, TableOfContents,
  LevelFormat, ExternalHyperlink, ImageRun
} = require("docx");

// ========================
// Parse CLI arguments
// ========================
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, "");
    opts[key] = args[i + 1];
  }
  return opts;
}

// ========================
// Constants
// ========================
const PAGE_WIDTH = 11906; // A4
const PAGE_HEIGHT = 16838;
const MARGIN = 1440; // 1 inch
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2; // 9026 DXA

const COLORS = {
  headerBg: "2E75B6",
  headerText: "FFFFFF",
  foundBg: "E2EFDA",
  notFoundBg: "FFF2CC",
  warningBg: "FCE4D6",
  border: "999999",
  titleBar: "1F4E79",
};

const FONT = {
  en: "Arial",
  zh: "Microsoft YaHei",
};

const border = { style: BorderStyle.SINGLE, size: 1, color: COLORS.border };
const borders = { top: border, bottom: border, left: border, right: border };
const cellMargins = { top: 60, bottom: 60, left: 100, right: 100 };

function headerCell(text, width, shadingColor = COLORS.headerBg) {
  return new TableCell({
    borders,
    width: { size: width, type: WidthType.DXA },
    shading: { fill: shadingColor, type: ShadingType.CLEAR },
    margins: cellMargins,
    verticalAlign: "center",
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({ text, bold: true, font: FONT.zh, size: 20, color: COLORS.headerText }),
        ],
      }),
    ],
  });
}

function dataCell(text, width, shadingColor = null, alignment = AlignmentType.LEFT) {
  const children = [];
  if (text) {
    children.push(
      new Paragraph({
        alignment,
        spacing: { before: 20, after: 20 },
        children: [
          new TextRun({ text, font: FONT.zh, size: 18 }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 20, after: 20 },
        children: [
          new TextRun({ text: "-", font: FONT.zh, size: 18, color: "999999" }),
        ],
      })
    );
  }

  const opts = {
    borders,
    width: { size: width, type: WidthType.DXA },
    margins: cellMargins,
    children,
  };
  if (shadingColor) {
    opts.shading = { fill: shadingColor, type: ShadingType.CLEAR };
  }
  return new TableCell(opts);
}

function multiLineCell(lines, width, shadingColor = null) {
  const children = [];
  if (!lines || lines.length === 0) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "-", font: FONT.zh, size: 18, color: "999999" })],
      })
    );
  } else {
    lines.forEach((line, i) => {
      children.push(
        new Paragraph({
          spacing: { before: 20, after: i === lines.length - 1 ? 20 : 0 },
          children: [new TextRun({ text: line, font: FONT.zh, size: 17 })],
        })
      );
    });
  }

  const opts = {
    borders,
    width: { size: width, type: WidthType.DXA },
    margins: cellMargins,
    children,
  };
  if (shadingColor) {
    opts.shading = { fill: shadingColor, type: ShadingType.CLEAR };
  }
  return new TableCell(opts);
}

// ========================
// Build document sections
// ========================

function buildCoverSection(drugName, form, strength, date, countryCount) {
  return {
    properties: {
      page: {
        size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
        margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
      },
    },
    children: [
      new Paragraph({ spacing: { before: 2400 }, children: [] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
        children: [
          new TextRun({
            text: `${drugName}`,
            bold: true,
            font: FONT.en,
            size: 52,
            color: COLORS.titleBar,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: "各国处方调研报告",
            bold: true,
            font: FONT.zh,
            size: 44,
            color: COLORS.titleBar,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 1200 },
        children: [
          new TextRun({
            text: "Prescription Research Report",
            font: FONT.en,
            size: 28,
            color: "666666",
            italics: true,
          }),
        ],
      }),
      // Separator line
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLORS.headerBg, space: 1 } },
        children: [],
      }),
      buildInfoRow("药品通用名 / INN:", drugName),
      buildInfoRow("剂型 / Form:", form),
      buildInfoRow("规格 / Strength:", strength),
      buildInfoRow("调研日期 / Date:", date),
      buildInfoRow("覆盖国家数 / Countries:", `${countryCount}个国家/地区`),
      new Paragraph({ spacing: { before: 1200 }, children: [] }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({
            text: "基于各国官方药品数据库搜索整理",
            font: FONT.zh,
            size: 20,
            color: "999999",
          }),
        ],
      }),
      new Paragraph({ children: [new PageBreak()] }),
      // TOC page
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: "目录", font: FONT.zh })],
      }),
      new TableOfContents("目录", { hyperlink: true, headingStyleRange: "1-3" }),
      new Paragraph({ children: [new PageBreak()] }),
    ],
  };
}

function buildInfoRow(label, value) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 80 },
    children: [
      new TextRun({ text: label + " ", font: FONT.zh, size: 24, color: "666666" }),
      new TextRun({ text: value, font: FONT.zh, size: 24, bold: true, color: "333333" }),
    ],
  });
}

function buildSummaryTable(results) {
  // Column widths: 序号(500)|国家(1200)|链接(2000)|关键词(900)|原文(2200)|中文(2200)
  const colW = [500, 1200, 2000, 900, 2213, 2213];

  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      headerCell("序号", colW[0]),
      headerCell("国家", colW[1]),
      headerCell("官网链接", colW[2]),
      headerCell("搜索关键词", colW[3]),
      headerCell("处方及用量（原文）", colW[4]),
      headerCell("处方及用量（中文）", colW[5]),
    ],
  });

  const dataRows = results.map((r, i) => {
    const found = r.status === "found";
    const bg = found ? COLORS.foundBg : COLORS.notFoundBg;

    return new TableRow({
      children: [
        dataCell(String(i + 1), colW[0], bg, AlignmentType.CENTER),
        dataCell(r.country_zh, colW[1], bg),
        dataCell(r.url || "", colW[2], bg),
        dataCell(r.keyword || "", colW[3], bg),
        multiLineCell(found ? (Array.isArray(r.original) ? r.original : [r.original]) : [], colW[4], bg),
        multiLineCell(found ? (Array.isArray(r.translated) ? r.translated : [r.translated]) : [r.note || "未检索到"], colW[5], bg),
      ],
    });
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colW,
    rows: [headerRow, ...dataRows],
  });
}

function buildDetailSection(results) {
  const children = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: "各国详细结果", font: FONT.zh })],
    }),
  ];

  // Group by status
  const found = results.filter((r) => r.status === "found");
  const notFound = results.filter((r) => r.status !== "found");

  // Found countries
  if (found.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: `已获取处方信息的国家 (${found.length}个)`, font: FONT.zh })],
      })
    );

    found.forEach((r, i) => {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [new TextRun({ text: `${i + 1}. ${r.country_zh} (${r.country_en})`, font: FONT.zh })],
        })
      );

      // Source link
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 100 },
          children: [
            new TextRun({ text: "来源链接: ", font: FONT.zh, size: 20, bold: true }),
            new ExternalHyperlink({
              children: [new TextRun({ text: r.url || "", style: "Hyperlink", font: FONT.en, size: 20 })],
              link: r.url || "",
            }),
          ],
        })
      );

      // Search keyword
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 60 },
          children: [
            new TextRun({ text: "搜索关键词: ", font: FONT.zh, size: 20, bold: true }),
            new TextRun({ text: r.keyword || "", font: FONT.en, size: 20 }),
          ],
        })
      );

      // Original text
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 60 },
          children: [new TextRun({ text: "处方及用量（原文）:", font: FONT.zh, size: 20, bold: true })],
        })
      );
      const originalLines = Array.isArray(r.original) ? r.original : [r.original];
      originalLines.forEach((line) => {
        children.push(
          new Paragraph({
            spacing: { before: 30, after: 30 },
            indent: { left: 360 },
            children: [new TextRun({ text: line, font: FONT.en, size: 19, color: "333333" })],
          })
        );
      });

      // Translated text
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 60 },
          children: [new TextRun({ text: "处方及用量（中文翻译）:", font: FONT.zh, size: 20, bold: true })],
        })
      );
      const translatedLines = Array.isArray(r.translated) ? r.translated : [r.translated];
      translatedLines.forEach((line) => {
        children.push(
          new Paragraph({
            spacing: { before: 30, after: 30 },
            indent: { left: 360 },
            children: [new TextRun({ text: line, font: FONT.zh, size: 19, color: "333333" })],
          })
        );
      });

      children.push(new Paragraph({ spacing: { after: 200 }, children: [] }));
    });
  }

  // Not found countries
  if (notFound.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun({ text: `未检索到处方信息的国家 (${notFound.length}个)`, font: FONT.zh })],
      })
    );

    children.push(
      new Paragraph({
        spacing: { before: 100, after: 200 },
        children: [
          new TextRun({
            text: "以下国家已使用当国语言关键词在官方数据库进行了搜索，但未找到目标药品的处方信息。可能原因包括：该药品未在该国上市、商品名不同、或通过集中审评(CP)程序上市（信息在EMA）。",
            font: FONT.zh,
            size: 20,
            color: "666666",
          }),
        ],
      })
    );

    // Not found table
    const nfColW = [500, 1200, 2500, 1500, 3326];
    const nfHeaderRow = new TableRow({
      tableHeader: true,
      children: [
        headerCell("序号", nfColW[0]),
        headerCell("国家", nfColW[1]),
        headerCell("搜索链接", nfColW[2]),
        headerCell("搜索关键词", nfColW[3]),
        headerCell("备注/截图说明", nfColW[4]),
      ],
    });

    const nfDataRows = notFound.map((r, i) => {
      return new TableRow({
        children: [
          dataCell(String(i + 1), nfColW[0], COLORS.warningBg, AlignmentType.CENTER),
          dataCell(r.country_zh, nfColW[1], COLORS.warningBg),
          dataCell(r.url || "", nfColW[2], COLORS.warningBg),
          dataCell(r.keyword || "", nfColW[3], COLORS.warningBg),
          multiLineCell(
            [r.note || "已使用当国语言关键词搜索，未找到相关药品信息"],
            nfColW[4],
            COLORS.warningBg
          ),
        ],
      });
    });

    children.push(
      new Table({
        width: { size: CONTENT_WIDTH, type: WidthType.DXA },
        columnWidths: nfColW,
        rows: [nfHeaderRow, ...nfDataRows],
      })
    );
  }

  return children;
}

function buildSummaryText(results, drugName, form, strength) {
  const found = results.filter((r) => r.status === "found");
  const notFound = results.filter((r) => r.status !== "found");

  return [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: "总结与建议", font: FONT.zh })],
    }),
    new Paragraph({
      spacing: { before: 200, after: 100 },
      children: [
        new TextRun({
          text: `本次调研针对药品 "${drugName}"（${form}, ${strength}），共覆盖 ${results.length} 个国家/地区。其中 ${found.length} 个国家成功获取到处方信息，${notFound.length} 个国家未检索到相关信息。`,
          font: FONT.zh,
          size: 22,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: "信息完整度评估", font: FONT.zh })],
    }),
    new Paragraph({
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({
          text: `处方信息获取率: ${Math.round((found.length / results.length) * 100)}%（${found.length}/${results.length}）`,
          font: FONT.zh,
          size: 20,
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      children: [new TextRun({ text: "后续工作建议", font: FONT.zh })],
    }),
    new Paragraph({
      spacing: { before: 100, after: 60 },
      children: [
        new TextRun({
          text: "1. 对未检索到的国家，可尝试调整关键词（如使用商品名代替INN）重新搜索。",
          font: FONT.zh,
          size: 20,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 60 },
      children: [
        new TextRun({
          text: "2. 对于小语种国家，建议通过Drugs.com先确认该国商品名后再搜索。",
          font: FONT.zh,
          size: 20,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 60 },
      children: [
        new TextRun({
          text: "3. 部分欧盟国家药品通过EMA集中审评，可统一在EMA官网获取信息。",
          font: FONT.zh,
          size: 20,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 60, after: 60 },
      children: [
        new TextRun({
          text: "4. 阿根廷和俄罗斯是少数公布辅料用量的国家，可作为处方用量信息的重点来源。",
          font: FONT.zh,
          size: 20,
        }),
      ],
    }),
  ];
}

// ========================
// Main
// ========================
async function main() {
  const opts = parseArgs();

  if (!opts.drug || !opts.results) {
    console.error("用法: node generate-report.js --drug <INN> --form <剂型> --strength <规格> --results <results.json> [--output report.docx]");
    process.exit(1);
  }

  const drugName = opts.drug;
  const form = opts.form || "N/A";
  const strength = opts.strength || "N/A";
  const resultsPath = opts.results;
  const outputPath = opts.output || `${drugName}_各国处方调研报告.docx`;

  // Load results
  let results;
  try {
    results = JSON.parse(fs.readFileSync(resultsPath, "utf-8"));
    if (!Array.isArray(results)) {
      results = results.results || results.data || [];
    }
  } catch (e) {
    console.error("无法读取结果文件:", e.message);
    process.exit(1);
  }

  const date = new Date().toISOString().split("T")[0];

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: FONT.en, size: 22 },
        },
      },
      paragraphStyles: [
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { size: 32, bold: true, font: FONT.zh, color: COLORS.titleBar },
          paragraph: { spacing: { before: 360, after: 240 }, outlineLevel: 0 },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { size: 28, bold: true, font: FONT.zh, color: COLORS.headerBg },
          paragraph: { spacing: { before: 240, after: 180 }, outlineLevel: 1 },
        },
        {
          id: "Heading3",
          name: "Heading 3",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { size: 24, bold: true, font: FONT.zh, color: "333333" },
          paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 2 },
        },
      ],
    },
    sections: [
      // Section 1: Cover + TOC
      buildCoverSection(drugName, form, strength, date, results.length),
      // Section 2: Basic drug info
      {
        properties: {
          page: {
            size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
            margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: `${drugName} 各国处方调研报告`, font: FONT.zh, size: 18, color: "999999" }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Page ", font: FONT.en, size: 18, color: "999999" }),
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT.en, size: 18, color: "999999" }),
                ],
              }),
            ],
          }),
        },
        children: [
          // Chapter 1
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [new TextRun({ text: "药品基本信息", font: FONT.zh })],
          }),
          buildInfoTable(drugName, form, strength, date),
          new Paragraph({ children: [new PageBreak()] }),

          // Chapter 2
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [new TextRun({ text: "各国处方信息汇总表", font: FONT.zh })],
          }),
          new Paragraph({
            spacing: { before: 100, after: 200 },
            children: [
              new TextRun({
                text: `说明：绿色底色表示已成功获取处方信息，黄色底色表示未检索到。搜索均使用各当国语言关键词在官方药品数据库中进行。`,
                font: FONT.zh,
                size: 20,
                color: "666666",
              }),
            ],
          }),
          buildSummaryTable(results),
          new Paragraph({ children: [new PageBreak()] }),

          // Chapter 3: Detailed results
          ...buildDetailSection(results),
          new Paragraph({ children: [new PageBreak()] }),

          // Chapter 4: Summary
          ...buildSummaryText(results, drugName, form, strength),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);
  console.log(`报告已生成: ${outputPath}`);
  console.log(`覆盖国家数: ${results.length}`);
  console.log(`已找到: ${results.filter((r) => r.status === "found").length}`);
  console.log(`未找到: ${results.filter((r) => r.status !== "found").length}`);
}

function buildInfoTable(drugName, form, strength, date) {
  const colW = [2500, 6526];
  const rows = [
    ["药品英文通用名 (INN)", drugName],
    ["剂型 (Form)", form],
    ["规格 (Strength)", strength],
    ["调研日期", date],
    ["数据来源", "各国官方药品监管机构数据库"],
  ];

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colW,
    rows: rows.map(([label, value]) => {
      return new TableRow({
        children: [
          new TableCell({
            borders,
            width: { size: colW[0], type: WidthType.DXA },
            shading: { fill: "E8F0FE", type: ShadingType.CLEAR },
            margins: cellMargins,
            children: [
              new Paragraph({
                children: [new TextRun({ text: label, font: FONT.zh, size: 20, bold: true })],
              }),
            ],
          }),
          new TableCell({
            borders,
            width: { size: colW[1], type: WidthType.DXA },
            margins: cellMargins,
            children: [
              new Paragraph({
                children: [new TextRun({ text: value, font: FONT.zh, size: 20 })],
              }),
            ],
          }),
        ],
      });
    }),
  });
}

main().catch((e) => {
  console.error("生成报告失败:", e);
  process.exit(1);
});
