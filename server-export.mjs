import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EXPORTS_DIR = path.join(__dirname, 'data', 'exports');
if (!fs.existsSync(EXPORTS_DIR)) fs.mkdirSync(EXPORTS_DIR, { recursive: true });

var FONT_REGULAR = path.join(__dirname, 'fonts');
var hasCustomFont = false;
var customFontPath = null;

try {
    if (fs.existsSync(path.join(FONT_REGULAR, 'NotoSansSC-Regular.ttf'))) {
        customFontPath = path.join(FONT_REGULAR, 'NotoSansSC-Regular.ttf');
        hasCustomFont = true;
    } else if (fs.existsSync(path.join(FONT_REGULAR, 'simhei.ttf'))) {
        customFontPath = path.join(FONT_REGULAR, 'simhei.ttf');
        hasCustomFont = true;
    } else if (fs.existsSync(path.join(FONT_REGULAR, 'msyh.ttf'))) {
        customFontPath = path.join(FONT_REGULAR, 'msyh.ttf');
        hasCustomFont = true;
    } else if (fs.existsSync(path.join(FONT_REGULAR, 'simsun.ttf'))) {
        customFontPath = path.join(FONT_REGULAR, 'simsun.ttf');
        hasCustomFont = true;
    } else if (fs.existsSync(path.join(FONT_REGULAR, 'msyh.ttc'))) {
        customFontPath = path.join(FONT_REGULAR, 'msyh.ttc');
        hasCustomFont = true;
    } else if (fs.existsSync(path.join(FONT_REGULAR, 'simsun.ttc'))) {
        customFontPath = path.join(FONT_REGULAR, 'simsun.ttc');
        hasCustomFont = true;
    }
} catch (e) { hasCustomFont = false; }

var LOG_PREFIX = '[Export]';

function log(level, message, data) {
    var ts = new Date().toISOString();
    var entry = LOG_PREFIX + ' [' + level.toUpperCase() + '] ' + ts + ' ' + message;
    if (data) entry += ' ' + JSON.stringify(data);
    if (level === 'error') console.error(entry);
    else console.log(entry);
}

var COLOR = {
    primary: '#1a2980',
    secondary: '#26d0ce',
    dark: '#1e293b',
    gray: '#64748b',
    lightGray: '#e2e8f0',
    white: '#ffffff',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    bgLight: '#f8fafc',
    border: '#cbd5e1',
    headerBg: '#f0f4ff'
};

var METABOLITES = [
    { id: 'GLU', name: '葡萄糖', unit: 'mmol/L', normalRange: '3.9 - 6.1' },
    { id: 'TC', name: '总胆固醇', unit: 'mmol/L', normalRange: '2.8 - 5.17' },
    { id: 'TG', name: '甘油三酯', unit: 'mmol/L', normalRange: '0.56 - 1.7' },
    { id: 'HDL_C', name: '高密度脂蛋白', unit: 'mmol/L', normalRange: '1.03 - 1.55' },
    { id: 'LDL_C', name: '低密度脂蛋白', unit: 'mmol/L', normalRange: '0 - 3.37' },
    { id: 'UA', name: '尿酸', unit: 'µmol/L', normalRange: '155 - 357' },
    { id: 'ALT', name: '丙氨酸氨基转移酶', unit: 'U/L', normalRange: '7 - 40' },
    { id: 'AST', name: '天冬氨酸氨基转移酶', unit: 'U/L', normalRange: '13 - 35' },
    { id: 'CREA', name: '肌酐', unit: 'µmol/L', normalRange: '44 - 97' },
    { id: 'UREA', name: '尿素', unit: 'mmol/L', normalRange: '2.8 - 7.2' },
    { id: 'HS_CRP', name: '超敏C反应蛋白', unit: 'mg/L', normalRange: '0 - 3' },
    { id: 'HCY', name: '同型半胱氨酸', unit: 'µmol/L', normalRange: '5 - 15' },
    { id: 'LAC', name: '乳酸', unit: 'mmol/L', normalRange: '0.5 - 2.2' },
    { id: 'KET', name: '酮体', unit: 'mmol/L', normalRange: '0.02 - 0.27' }
];

var DIM_NAMES = {
    amino_acid: '氨基酸代谢', carbohydrate: '碳水化合物代谢', organic_acid: '有机酸与TCA循环',
    sulfur: '含硫化合物代谢', nitrogen: '含氮化合物代谢', xenobiotic: '外源物代谢'
};

var PATHWAY_CN = {
    amino_acid: '氨基酸代谢', carbohydrate: '碳水化合物代谢', organic_acid: '有机酸代谢',
    sulfur: '含硫化合物代谢', nitrogen: '含氮化合物代谢', xenobiotic: '外源物代谢'
};

var STATUS_CN = { normal: '正常', low: '偏低', high: '偏高' };

function getRiskLevel(score) {
    if (score < 30) return { level: '低风险', color: COLOR.success };
    if (score < 60) return { level: '中等风险', color: COLOR.warning };
    return { level: '高风险', color: COLOR.danger };
}

function getMetaboliteStatus(val, normalRange) {
    if (val === undefined || val === null || val === '-') return { status: '-', color: COLOR.gray };
    var parts = String(normalRange).split('-');
    var low = parseFloat(parts[0]), high = parseFloat(parts[1]);
    if (isNaN(low) || isNaN(high)) return { status: '-', color: COLOR.gray };
    if (val < low) return { status: '偏低', color: COLOR.danger };
    if (val > high) return { status: '偏高', color: COLOR.danger };
    return { status: '正常', color: COLOR.success };
}

function drawHeader(doc, title) {
    doc.fontSize(20).fillColor(COLOR.primary).text('MetaScan 代谢健康报告', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor(COLOR.gray).text(title, { align: 'center' });
    doc.moveDown(0.3);
    doc.moveTo(doc.page.margins.left, doc.y)
       .lineTo(doc.page.width - doc.page.margins.right, doc.y)
       .lineWidth(2).strokeColor(COLOR.primary).stroke();
    doc.moveDown(0.5);
}

function drawSectionTitle(doc, title) {
    doc.moveDown(0.5);
    doc.fontSize(15).fillColor(COLOR.primary).text(title);
    doc.moveTo(doc.page.margins.left, doc.y + 2)
       .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
       .lineWidth(1).strokeColor(COLOR.lightGray).stroke();
    doc.moveDown(0.5);
}

function drawRiskCard(doc, overallRisk) {
    var risk = getRiskLevel(overallRisk);
    var cardY = doc.y;
    var cardW = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    var cardH = 80;
    var cardX = doc.page.margins.left;

    if (doc.y + cardH > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        cardY = doc.y;
    }

    doc.roundedRect(cardX, cardY, cardW, cardH, 6).fill(COLOR.bgLight).stroke(COLOR.lightGray);
    doc.fontSize(36).font('CustomFont').fillColor(risk.color).text(overallRisk.toFixed(1) + ' 分', cardX, cardY + 8, { align: 'center', width: cardW });
    doc.fontSize(13).font('CustomFont').fillColor(risk.color).text(risk.level, cardX, cardY + 52, { align: 'center', width: cardW });
    doc.y = cardY + cardH + 12;
}

function drawRiskTable(doc, riskScores) {
    if (!riskScores) { doc.fontSize(10).fillColor(COLOR.gray).text('暂无风险评分数据'); return; }

    var tableTop = doc.y;
    var colWidths = [110, 50, 65, 155];
    var headers = ['维度', '评分', '风险等级', '进度'];
    var rowHeight = 30;
    var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);
    var startX = doc.page.margins.left;
    var endX = startX + tableWidth;

    doc.rect(startX, tableTop, tableWidth, rowHeight).fill(COLOR.headerBg);
    doc.fontSize(10).fillColor(COLOR.dark);
    var cx = startX + 5;
    headers.forEach(function(h, i) {
        doc.font('CustomFont').text(h, cx, tableTop + 7, { width: colWidths[i] - 10, lineBreak: false });
        cx += colWidths[i];
    });
    doc.font('CustomFont');

    var rowY = tableTop + rowHeight;
    var entries = Object.entries(riskScores);

    entries.forEach(function(entry, idx) {
        if (rowY + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
            doc.addPage();
            rowY = doc.page.margins.top;
            doc.rect(startX, rowY, tableWidth, rowHeight).fill(COLOR.headerBg);
            doc.font('CustomFont').fontSize(10).fillColor(COLOR.dark);
            cx = startX + 5;
            headers.forEach(function(h, i) {
                doc.text(h, cx, rowY + 7, { width: colWidths[i] - 10, lineBreak: false });
                cx += colWidths[i];
            });
            doc.font('CustomFont');
            rowY += rowHeight;
        }

        var key = entry[0], value = entry[1];
        var risk = getRiskLevel(value);
        var barWidth = Math.min(value, 100);

        doc.rect(startX, rowY, tableWidth, rowHeight).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc');
        doc.rect(startX, rowY, tableWidth, rowHeight).stroke(COLOR.lightGray);

        doc.fontSize(10).fillColor(COLOR.dark);
        cx = startX + 5;
        doc.text((DIM_NAMES[key] || key), cx, rowY + 7, { width: colWidths[0] - 10, lineBreak: false });
        cx += colWidths[0];
        doc.font('CustomFont').fillColor(risk.color).text(value.toFixed(0), cx, rowY + 7, { width: colWidths[1] - 10, lineBreak: false });
        cx += colWidths[1];
        doc.font('CustomFont').fillColor(risk.color).text(risk.level, cx, rowY + 7, { width: colWidths[2] - 10, lineBreak: false });
        cx += colWidths[2];

        var barX = cx + 5;
        var barY = rowY + 8;
        var barH = 12;
        var barMaxW = colWidths[3] - 20;
        doc.rect(barX, barY, barMaxW, barH).fill(COLOR.lightGray).stroke(COLOR.lightGray);
        if (barWidth > 0) {
            doc.rect(barX, barY, barMaxW * barWidth / 100, barH).fill(risk.color);
        }

        rowY += rowHeight;
    });

    doc.y = rowY + 10;
}

function drawMetaboliteTable(doc, data) {
    var tableTop = doc.y;
    var colWidths = [110, 55, 50, 85, 60];
    var headers = ['指标名称', '检测值', '单位', '参考范围', '状态'];
    var rowHeight = 28;
    var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);
    var startX = doc.page.margins.left;

    doc.rect(startX, tableTop, tableWidth, rowHeight).fill(COLOR.headerBg);
    doc.fontSize(9).font('CustomFont').fillColor(COLOR.dark);
    var cx = startX + 5;
    headers.forEach(function(h, i) {
        doc.text(h, cx, tableTop + 7, { width: colWidths[i] - 10, lineBreak: false });
        cx += colWidths[i];
    });
    doc.font('CustomFont');

    var rowY = tableTop + rowHeight;
    METABOLITES.forEach(function(m, idx) {
        if (rowY + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
            doc.addPage();
            rowY = doc.page.margins.top;
            doc.rect(startX, rowY, tableWidth, rowHeight).fill(COLOR.headerBg);
            doc.font('CustomFont').fontSize(9).fillColor(COLOR.dark);
            cx = startX + 5;
            headers.forEach(function(h, i) {
                doc.text(h, cx, rowY + 7, { width: colWidths[i] - 10, lineBreak: false });
                cx += colWidths[i];
            });
            doc.font('CustomFont');
            rowY += rowHeight;
        }

        var val = data[m.id];
        var status = getMetaboliteStatus(val, m.normalRange);
        var bgColor = idx % 2 === 0 ? '#ffffff' : '#f8fafc';

        doc.rect(startX, rowY, tableWidth, rowHeight).fill(bgColor).stroke(COLOR.lightGray);

        doc.fontSize(9).fillColor(COLOR.dark);
        cx = startX + 5;
        doc.text(m.name, cx, rowY + 7, { width: colWidths[0] - 10, lineBreak: false });
        cx += colWidths[0];
        doc.text(val !== undefined && val !== null ? Number(val).toFixed(2) : '-', cx, rowY + 7, { width: colWidths[1] - 10, lineBreak: false });
        cx += colWidths[1];
        doc.text(m.unit, cx, rowY + 7, { width: colWidths[2] - 10, lineBreak: false });
        cx += colWidths[2];
        doc.fillColor(COLOR.gray).text(m.normalRange, cx, rowY + 7, { width: colWidths[3] - 10, lineBreak: false });
        cx += colWidths[3];
        doc.font('CustomFont').fillColor(status.color).text(status.status, cx, rowY + 7, { width: colWidths[4] - 10, lineBreak: false });
        doc.font('CustomFont');

        rowY += rowHeight;
    });

    doc.y = rowY + 10;
}

function drawRecommendations(doc, data, riskScores) {
    var scores = riskScores || data.riskScores || {};
    var recommendations = [];

    if (data.recommendations && data.recommendations.length > 0) {
        data.recommendations.forEach(function(r) {
            recommendations.push({ title: r.title || '建议', content: r.content || '' });
        });
    } else {
        // 基于通路评分生成针对性建议
        if ((scores.carbohydrate || 0) >= 50) {
            recommendations.push({ title: '碳水化合物管理', content: '控制精制碳水和糖分摄入，选择全谷物和低GI食物。' });
        }
        if ((scores.organic_acid || 0) >= 50) {
            recommendations.push({ title: '能量代谢管理', content: '建议每周至少150分钟中等强度有氧运动，结合力量训练。' });
        }
        if ((scores.sulfur || 0) >= 50) {
            recommendations.push({ title: '抗氧化管理', content: '增加富含硫化物和抗氧化物质的食物，保证充足睡眠。' });
        }
        if ((scores.nitrogen || 0) >= 50) {
            recommendations.push({ title: '蛋白质摄入管理', content: '确保优质蛋白摄入，如瘦肉、鱼类、豆制品。' });
        }
        if ((scores.xenobiotic || 0) >= 50) {
            recommendations.push({ title: '排毒管理', content: '减少环境毒素暴露，增加十字花科蔬菜摄入。' });
        }
        if ((scores.amino_acid || 0) >= 50) {
            recommendations.push({ title: '氨基酸代谢管理', content: '注意蛋白质质量，确保必需氨基酸充足摄入。' });
        }
    }

    if (recommendations.length === 0) {
        recommendations.push({ title: '整体健康', content: '代谢状态良好，建议保持健康的生活方式，定期复查各项指标。' });
    }
    recommendations.push({ title: '定期复查', content: '建议每3-6个月进行一次代谢指标复查，持续关注代谢健康。' });

    recommendations.forEach(function(rec, idx) {
        doc.fontSize(10).font('CustomFont').fillColor(COLOR.dark);
        var numStr = (idx + 1) + '. ';
        var titleStr = rec.title + '：';
        doc.text(numStr, doc.page.margins.left + 10, doc.y, { continued: true });
        doc.fillColor(COLOR.dark).text(titleStr, { continued: false });
        doc.fontSize(9).font('CustomFont').fillColor('#475569').text(rec.content, { indent: 15, lineGap: 2 });
        doc.moveDown(0.1);
    });
}

function drawStatsOverview(doc, data) {
    var totalMatched = 0, normalCount = 0, lowCount = 0, highCount = 0, pathwayCount = 0;
    if (data.matchResults) {
        totalMatched = data.matchResults.length;
        data.matchResults.forEach(function(m) {
            if (m.status === 'normal') normalCount++;
            else if (m.status === 'low') lowCount++;
            else if (m.status === 'high') highCount++;
        });
    }
    if (data.pathwayScores) {
        Object.values(data.pathwayScores).forEach(function(v) { if (v > 0) pathwayCount++; });
    }

    var boxW = (doc.page.width - doc.page.margins.left - doc.page.margins.right - 30) / 4;
    var startX = doc.page.margins.left;
    var boxY = doc.y;
    var boxH = 60;
    var items = [
        { label: '匹配代谢物', value: totalMatched, color: '#1e40af' },
        { label: '正常指标', value: normalCount, color: '#16a34a' },
        { label: '异常指标', value: lowCount + highCount, color: '#dc2626' },
        { label: '涉及通路', value: pathwayCount, color: '#ca8a04' }
    ];

    items.forEach(function(item, i) {
        var x = startX + i * (boxW + 10);
        doc.roundedRect(x, boxY, boxW, boxH, 4).fill('#f8fafc').stroke(COLOR.lightGray);
        doc.fontSize(20).font('CustomFont').fillColor(item.color).text(String(item.value), x, boxY + 8, { align: 'center', width: boxW });
        doc.fontSize(8).font('CustomFont').fillColor(COLOR.gray).text(item.label, x, boxY + 38, { align: 'center', width: boxW });
    });

    doc.y = boxY + boxH + 15;

    if (lowCount + highCount > 0) {
        var subBoxW = (doc.page.width - doc.page.margins.left - doc.page.margins.right - 20) / 3;
        var subY = doc.y;
        var subH = 45;
        var subs = [
            { label: '正常', value: normalCount, color: '#059669', bg: '#f0fdf4' },
            { label: '偏低', value: lowCount, color: '#2563eb', bg: '#eff6ff' },
            { label: '偏高', value: highCount, color: '#dc2626', bg: '#fef2f2' }
        ];
        subs.forEach(function(s, i) {
            var sx = startX + i * (subBoxW + 10);
            doc.roundedRect(sx, subY, subBoxW, subH, 4).fill(s.bg).stroke(COLOR.lightGray);
            doc.fontSize(16).font('CustomFont').fillColor(s.color).text(String(s.value), sx, subY + 4, { align: 'center', width: subBoxW });
            doc.fontSize(8).font('CustomFont').fillColor(s.color).text(s.label, sx, subY + 28, { align: 'center', width: subBoxW });
        });
        doc.y = subY + subH + 15;
    }
}

function drawPathwayTable(doc, data) {
    if (!data.pathwayScores || Object.keys(data.pathwayScores).length === 0) return;

    var tableTop = doc.y;
    var colWidths = [120, 50, 60, 150];
    var headers = ['代谢通路', '评分', '等级', '进度'];
    var rowHeight = 30;
    var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);
    var startX = doc.page.margins.left;

    doc.rect(startX, tableTop, tableWidth, rowHeight).fill(COLOR.headerBg);
    doc.fontSize(10).font('CustomFont').fillColor(COLOR.dark);
    var cx = startX + 5;
    headers.forEach(function(h, i) {
        doc.text(h, cx, tableTop + 7, { width: colWidths[i] - 10, lineBreak: false });
        cx += colWidths[i];
    });
    doc.font('CustomFont');

    var rowY = tableTop + rowHeight;
    Object.entries(data.pathwayScores).forEach(function(entry, idx) {
        if (rowY + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
            doc.addPage();
            rowY = doc.page.margins.top;
            doc.rect(startX, rowY, tableWidth, rowHeight).fill(COLOR.headerBg);
            doc.font('CustomFont').fontSize(10).fillColor(COLOR.dark);
            cx = startX + 5;
            headers.forEach(function(h, i) {
                doc.text(h, cx, rowY + 7, { width: colWidths[i] - 10, lineBreak: false });
                cx += colWidths[i];
            });
            doc.font('CustomFont');
            rowY += rowHeight;
        }

        var key = entry[0], score = entry[1];
        var lvl = score < 30 ? '良好' : score < 60 ? '注意' : '关注';
        var c = score < 30 ? '#10b981' : score < 60 ? '#f59e0b' : '#ef4444';

        doc.rect(startX, rowY, tableWidth, rowHeight).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc').stroke(COLOR.lightGray);
        doc.fontSize(9).fillColor(COLOR.dark);
        cx = startX + 5;
        doc.text((PATHWAY_CN[key] || key), cx, rowY + 7, { width: colWidths[0] - 10, lineBreak: false });
        cx += colWidths[0];
        doc.font('CustomFont').fillColor(c).text(score.toFixed(0) + '分', cx, rowY + 7, { width: colWidths[1] - 10, lineBreak: false });
        cx += colWidths[1];
        doc.font('CustomFont').fillColor(c).text(lvl, cx, rowY + 7, { width: colWidths[2] - 10, lineBreak: false });
        cx += colWidths[2];

        var barX = cx + 5, barY = rowY + 8, barH = 12, barMaxW = colWidths[3] - 20;
        doc.rect(barX, barY, barMaxW, barH).fill(COLOR.lightGray);
        if (score > 0) doc.rect(barX, barY, barMaxW * Math.min(score, 100) / 100, barH).fill(c);

        rowY += rowHeight;
    });

    doc.y = rowY + 10;
}

function drawMatchResultsTable(doc, data) {
    if (!data.matchResults || data.matchResults.length === 0) return;

    var isConcentration = data.isConcentrationMode;
    var tableTop = doc.y;
    var rowHeight = 32;
    var startX = doc.page.margins.left;
    var availW = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    if (isConcentration) {
        var colWidths = [100, 60, 85, 40, 65, Math.max(55, availW - 100 - 60 - 85 - 40 - 65)];
        var headers = ['名称', '浓度值', '参考范围', '状态', '通路', '意义'];
    } else {
        var colWidths = [90, 55, 55, 45, 50, 35, 55, Math.max(60, availW - 90 - 55 - 55 - 45 - 50 - 35 - 55)];
        var headers = ['名称', '观测m/z', '参考m/z', '偏差', 'HMDB', '离子', '通路', '意义'];
    }
    var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);

    // Header
    doc.rect(startX, tableTop, tableWidth, rowHeight).fill(COLOR.headerBg);
    doc.fontSize(8).font('CustomFont').fillColor(COLOR.dark);
    var cx = startX + 3;
    headers.forEach(function(h, i) {
        doc.text(h, cx, tableTop + 8, { width: colWidths[i] - 6, lineBreak: false });
        cx += colWidths[i];
    });
    doc.font('CustomFont');

    var rowY = tableTop + rowHeight;
    data.matchResults.forEach(function(m, idx) {
        if (rowY + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
            doc.addPage();
            rowY = doc.page.margins.top;
            doc.rect(startX, rowY, tableWidth, rowHeight).fill(COLOR.headerBg);
            doc.font('CustomFont').fontSize(8).fillColor(COLOR.dark);
            cx = startX + 3;
            headers.forEach(function(h, i) {
                doc.text(h, cx, rowY + 8, { width: colWidths[i] - 6, lineBreak: false });
                cx += colWidths[i];
            });
            doc.font('CustomFont');
            rowY += rowHeight;
        }

        doc.rect(startX, rowY, tableWidth, rowHeight).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc').stroke(COLOR.lightGray);
        doc.fontSize(7).fillColor(COLOR.dark);
        cx = startX + 3;
        var textY = rowY + 9;

        if (isConcentration) {
            var sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
            var sText = STATUS_CN[m.status] || '待确认';
            var refText = '--';
            if (m.refMin !== undefined && m.refMax !== undefined) refText = m.refMin + '~' + m.refMax;

            doc.font('CustomFont').text(m.name, cx, textY, { width: colWidths[0] - 6, lineBreak: false }); cx += colWidths[0];
            doc.font('CustomFont').text(m.concentration + ' ' + (m.unit || ''), cx, textY, { width: colWidths[1] - 6, lineBreak: false }); cx += colWidths[1];
            doc.text(refText + ' ' + (m.unit || ''), cx, textY, { width: colWidths[2] - 6, lineBreak: false }); cx += colWidths[2];
            doc.font('CustomFont').fillColor(sColor).text(sText, cx, textY, { width: colWidths[3] - 6, lineBreak: false }); cx += colWidths[3];
            doc.font('CustomFont').fillColor(COLOR.dark).text(m.pathway || '', cx, textY, { width: colWidths[4] - 6, lineBreak: false }); cx += colWidths[4];
            doc.text((m.significance || '-').substring(0, 80), cx, textY, { width: colWidths[5] - 6, lineBreak: false });
        } else {
            var devColor = (m.deviation || 0) < 0.1 ? '#10b981' : (m.deviation || 0) < 0.3 ? '#f59e0b' : '#ef4444';

            doc.font('CustomFont').text(m.name, cx, textY, { width: colWidths[0] - 6, lineBreak: false }); cx += colWidths[0];
            doc.font('CustomFont').text((m.userMz || 0).toFixed(4), cx, textY, { width: colWidths[1] - 6, lineBreak: false }); cx += colWidths[1];
            doc.text((m.matchedMz || 0).toFixed(4), cx, textY, { width: colWidths[2] - 6, lineBreak: false }); cx += colWidths[2];
            doc.font('CustomFont').fillColor(devColor).text((m.deviation || 0).toFixed(4), cx, textY, { width: colWidths[3] - 6, lineBreak: false }); cx += colWidths[3];
            doc.font('CustomFont').fillColor(COLOR.dark).text(m.hmdb || '', cx, textY, { width: colWidths[4] - 6, lineBreak: false }); cx += colWidths[4];
            doc.text(m.ionMode || '', cx, textY, { width: colWidths[5] - 6, lineBreak: false }); cx += colWidths[5];
            doc.text(m.pathway || '', cx, textY, { width: colWidths[6] - 6, lineBreak: false }); cx += colWidths[6];
            doc.text((m.significance || '-').substring(0, 60), cx, textY, { width: colWidths[7] - 6, lineBreak: false });
        }

        rowY += rowHeight;
    });

    doc.y = rowY + 10;
}

function drawPathwayGroups(doc, data) {
    if (!data.matchResults || data.matchResults.length === 0) return;

    var pathwayGroups = {};
    data.matchResults.forEach(function(m) {
        var pw = m.pathway || '未分类';
        if (!pathwayGroups[pw]) pathwayGroups[pw] = [];
        pathwayGroups[pw].push(m);
    });

    var isConcentration = data.isConcentrationMode;

    Object.entries(pathwayGroups).forEach(function(entry) {
        var pw = entry[0], items = entry[1];

        if (doc.y + 60 > doc.page.height - doc.page.margins.bottom) doc.addPage();

        doc.fontSize(12).font('CustomFont').fillColor(COLOR.primary).text(pw + '（' + items.length + '个匹配）');
        doc.font('CustomFont');
        doc.moveDown(0.3);

        var colWidths, headers, rowHeight = 32;
        if (isConcentration) {
            colWidths = [100, 120, 50, 130];
            headers = ['代谢物', '数据', '状态', '意义'];
        } else {
            colWidths = [100, 120, 50, 130];
            headers = ['代谢物', '数据', '偏差', '意义'];
        }
        var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);
        var startX = doc.page.margins.left;

        doc.rect(startX, doc.y, tableWidth, rowHeight).fill(COLOR.headerBg);
        doc.fontSize(8).font('CustomFont').fillColor(COLOR.dark);
        var cx = startX + 5;
        var headerY = doc.y + rowHeight;
        var headerDrawY = doc.y;
        headers.forEach(function(h, i) {
            doc.text(h, cx, headerDrawY + 7, { width: colWidths[i] - 10, lineBreak: false });
            cx += colWidths[i];
        });
        doc.font('CustomFont');
        var rowY = headerY;

        items.forEach(function(m, idx) {
            if (rowY + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
                doc.addPage();
                rowY = doc.page.margins.top;
            }
            doc.rect(startX, rowY, tableWidth, rowHeight).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc').stroke(COLOR.lightGray);
            doc.fontSize(7).fillColor(COLOR.dark);
            cx = startX + 5;
            var gTextY = rowY + 9;

            var sColor, sText, dataStr;
            if (isConcentration) {
                sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
                sText = STATUS_CN[m.status] || '待确认';
                dataStr = m.concentration + ' ' + (m.unit || '') + ' (参考: ' + (m.refMin !== undefined ? m.refMin + '~' + m.refMax : '--') + ')';
            } else {
                var dv = m.deviation || 0;
                sColor = dv < 0.1 ? '#10b981' : dv < 0.3 ? '#f59e0b' : '#ef4444';
                sText = dv.toFixed(4) + ' Da';
                dataStr = '观测:' + (m.userMz || 0).toFixed(4) + ' / 参考:' + (m.matchedMz || 0).toFixed(4);
            }

            doc.font('CustomFont').text(m.name, cx, gTextY, { width: colWidths[0] - 10, lineBreak: false }); cx += colWidths[0];
            doc.font('CustomFont').text(dataStr, cx, gTextY, { width: colWidths[1] - 10, lineBreak: false }); cx += colWidths[1];
            doc.font('CustomFont').fillColor(sColor).text(sText, cx, gTextY, { width: colWidths[2] - 10, lineBreak: false }); cx += colWidths[2];
            doc.font('CustomFont').fillColor(COLOR.dark).text((m.significance || '-').substring(0, 80), cx, gTextY, { width: colWidths[3] - 10, lineBreak: false });
            rowY += rowHeight;
        });

        doc.y = rowY + 8;
    });
}

function drawPredictions(doc, data) {
    var ovr = data.overallRisk || 0;

    var tableTop = doc.y;
    var colWidths = [110, 70, 195];
    var headers = ['时间点', '风险评分', '说明'];
    var rowHeight = 30;
    var tableWidth = colWidths.reduce(function(a, b) { return a + b; }, 0);
    var startX = doc.page.margins.left;

    doc.rect(startX, tableTop, tableWidth, rowHeight).fill(COLOR.headerBg);
    doc.fontSize(10).font('CustomFont').fillColor(COLOR.dark);
    var cx = startX + 5;
    headers.forEach(function(h, i) {
        doc.text(h, cx, tableTop + 7, { width: colWidths[i] - 10, lineBreak: false });
        cx += colWidths[i];
    });
    doc.font('CustomFont');

    var rows = [
        { label: '当前状态', score: ovr, color: '#1a2980', desc: '综合风险评分' },
        { label: '6个月后(不干预)', score: ovr * 1.1, color: ovr * 1.1 < 30 ? '#10b981' : ovr * 1.1 < 60 ? '#f59e0b' : '#ef4444', desc: '如不调整生活方式' },
        { label: '1年后(不干预)', score: ovr * 1.2, color: ovr * 1.2 < 30 ? '#10b981' : ovr * 1.2 < 60 ? '#f59e0b' : '#ef4444', desc: '如持续不调整' },
        { label: '1年后(积极干预)', score: Math.max(10, ovr * 0.8), color: '#10b981', desc: '如积极调整生活方式' }
    ];

    var rowY = tableTop + rowHeight;
    rows.forEach(function(r, idx) {
        doc.rect(startX, rowY, tableWidth, rowHeight).fill(idx % 2 === 0 ? '#ffffff' : '#f8fafc').stroke(COLOR.lightGray);
        doc.fontSize(9).fillColor(COLOR.dark);
        cx = startX + 5;
        doc.text(r.label, cx, rowY + 7, { width: colWidths[0] - 10, lineBreak: false });
        cx += colWidths[0];
        doc.font('CustomFont').fillColor(r.color).text(r.score.toFixed(1) + '分', cx, rowY + 7, { width: colWidths[1] - 10, lineBreak: false });
        cx += colWidths[1];
        doc.font('CustomFont').fillColor(COLOR.gray).text(r.desc, cx, rowY + 7, { width: colWidths[2] - 10, lineBreak: false });
        rowY += rowHeight;
    });

    doc.y = rowY + 10;

    if (data.predictions && data.predictions.length > 0) {
        data.predictions.forEach(function(p) {
            if (doc.y + 50 > doc.page.height - doc.page.margins.bottom) doc.addPage();
            var pColor = p.type === 'warning' ? '#ef4444' : p.type === 'caution' ? '#f59e0b' : '#10b981';
            var boxY = doc.y;
            var boxW = doc.page.width - doc.page.margins.left - doc.page.margins.right - 8;
            // 预估内容高度：8pt字体，每行~12pt，每行约80个字符
            var contentStr = p.content || '';
            var contentLines = Math.ceil(contentStr.length / 80);
            var minBoxH = Math.max(44, 24 + contentLines * 13);
            doc.rect(doc.page.margins.left + 4, boxY, boxW, minBoxH)
               .fill('#f8fafc').stroke(pColor);
            doc.fontSize(9).font('CustomFont').fillColor(pColor).text(p.title || '', doc.page.margins.left + 12, boxY + 6, { width: boxW - 24, lineBreak: false });
            doc.fontSize(8).font('CustomFont').fillColor('#64748b').text(contentStr, doc.page.margins.left + 12, boxY + 24, { width: boxW - 24, lineGap: 1 });
            doc.y = boxY + minBoxH + 4;
        });
    }
}

function drawFooter(doc) {
    doc.moveDown(1);
    var footerY = doc.page.height - doc.page.margins.bottom - 30;
    doc.moveTo(doc.page.margins.left, footerY)
       .lineTo(doc.page.width - doc.page.margins.right, footerY)
       .lineWidth(1).strokeColor(COLOR.lightGray).stroke();

    doc.fontSize(8).fillColor(COLOR.gray);
    doc.text('MetaScan 智能健康管理平台 | 本报告仅供参考，不作为诊断依据，请咨询专业医生', {
        align: 'center'
    });
    doc.text('报告生成时间: ' + new Date().toLocaleString('zh-CN'), {
        align: 'center'
    });
}

export function generatePDFReport(reportData) {
    return new Promise(function(resolve, reject) {
        try {
            log('info', '开始生成PDF报告');
            var doc = new PDFDocument({
                size: 'A4',
                margins: { top: 40, bottom: 60, left: 45, right: 45 },
                bufferPages: true
            });

            if (hasCustomFont) {
                doc.registerFont('CustomFont', customFontPath);
                doc.font('CustomFont');
                log('info', '已加载中文字体: ' + path.basename(customFontPath));
            } else {
                log('warn', '未找到中文字体文件，PDF中文可能显示为乱码');
            }

            var buffers = [];
            doc.on('data', function(chunk) { buffers.push(chunk); });
            doc.on('end', function() {
                var pdfBuffer = Buffer.concat(buffers);
                var sizeKB = (pdfBuffer.length / 1024).toFixed(1);
                log('info', 'PDF生成成功', { sizeKB: sizeKB });
                resolve(pdfBuffer);
            });
            doc.on('error', function(err) {
                log('error', 'PDF生成失败', { error: err.message });
                reject(err);
            });

            var title = '姓名: ' + (reportData.patientName || '--') + ' | 检测日期: ' + (reportData.date || '--') + ' | 报告日期: ' + new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
            drawHeader(doc, title);

            // 一、总体风险评估
            drawSectionTitle(doc, '一、总体风险评估');
            drawRiskCard(doc, reportData.overallRisk || 0);

            // 二、检测统计概览
            drawSectionTitle(doc, '二、检测统计概览');
            drawStatsOverview(doc, reportData);

            // 三、六大代谢通路评分
            if (reportData.pathwayScores && Object.keys(reportData.pathwayScores).length > 0) {
                drawSectionTitle(doc, '三、六大代谢通路评分');
                drawPathwayTable(doc, reportData);
            }

            // 四、维度风险评分
            if (reportData.riskScores && Object.keys(reportData.riskScores).length > 0) {
                drawSectionTitle(doc, '四、维度风险评分');
                drawRiskTable(doc, reportData.riskScores);
            }

            // 五、代谢物匹配详情
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                drawSectionTitle(doc, '五、代谢物匹配详情');
                drawMatchResultsTable(doc, reportData);
            }

            // 六、通路分组详情
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                drawSectionTitle(doc, '六、通路分组详情');
                drawPathwayGroups(doc, reportData);
            }

            // 七、健康趋势预测
            drawSectionTitle(doc, '七、健康趋势预测');
            drawPredictions(doc, reportData);

            // 八、代谢物浓度指标（仅浓度模式）
            if (reportData.isConcentrationMode) {
                var hasConcentrationData = false;
                METABOLITES.forEach(function(m) {
                    if (reportData[m.id] !== undefined && reportData[m.id] !== null) hasConcentrationData = true;
                });
                if (hasConcentrationData) {
                    drawSectionTitle(doc, '八、代谢物浓度指标数据');
                    drawMetaboliteTable(doc, reportData);
                }
            }

            // 九/八、健康建议
            var adviceNum = reportData.isConcentrationMode ? '九' : '八';
            drawSectionTitle(doc, adviceNum + '、健康建议');
            drawRecommendations(doc, reportData);

            drawFooter(doc);

            doc.end();
        } catch (err) {
            log('error', 'PDF生成异常', { error: err.message });
            reject(err);
        }
    });
}

export function generateWordReport(reportData) {
    return new Promise(function(resolve, reject) {
        try {
            log('info', '开始生成Word报告');
            var risk = getRiskLevel(reportData.overallRisk || 0);
            var isConcentration = reportData.isConcentrationMode;

            // 统计
            var totalMatched = 0, normalCount = 0, lowCount = 0, highCount = 0, pathwayCount = 0;
            if (reportData.matchResults) {
                totalMatched = reportData.matchResults.length;
                reportData.matchResults.forEach(function(m) {
                    if (m.status === 'normal') normalCount++;
                    else if (m.status === 'low') lowCount++;
                    else if (m.status === 'high') highCount++;
                });
            }
            if (reportData.pathwayScores) {
                Object.values(reportData.pathwayScores).forEach(function(v) { if (v > 0) pathwayCount++; });
            }

            var wordHTML = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">';
            wordHTML += '<head><meta charset="utf-8"><meta http-equiv="Content-Type" content="text/html; charset=utf-8">';
            wordHTML += '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->';
            wordHTML += '<style>@page { size: A4; margin: 2cm; }';
            wordHTML += 'body { font-family: "Microsoft YaHei", "SimSun", sans-serif; color: #1e293b; line-height: 1.8; font-size: 11pt; }';
            wordHTML += 'h1 { color: #1a2980; font-size: 22pt; text-align: center; border-bottom: 3px solid #1a2980; padding-bottom: 10pt; margin-bottom: 16pt; }';
            wordHTML += 'h2 { color: #1a2980; font-size: 15pt; border-bottom: 2px solid #e0e6ed; padding-bottom: 5pt; margin-top: 22pt; margin-bottom: 10pt; }';
            wordHTML += 'h3 { color: #334155; font-size: 12pt; margin-top: 14pt; margin-bottom: 6pt; }';
            wordHTML += 'table { border-collapse: collapse; width: 100%; margin: 10pt 0; font-size: 9pt; }';
            wordHTML += 'th { background-color: #1e293b; color: #ffffff; font-weight: bold; padding: 8pt 8pt; border: 1px solid #334155; text-align: left; }';
            wordHTML += 'td { border: 1px solid #cbd5e1; padding: 6pt 8pt; }';
            wordHTML += 'tr:nth-child(even) td { background-color: #f8fafc; }';
            wordHTML += '.risk-card { background: #f8fafc; border: 2px solid ' + risk.color + '; padding: 16pt 20pt; border-radius: 4pt; margin-bottom: 10pt; text-align: center; }';
            wordHTML += '.footer { text-align: center; border-top: 2px solid #e0e6ed; margin-top: 30pt; padding-top: 12pt; font-size: 9pt; color: #94a3b8; }';
            wordHTML += '.page-break { page-break-before: always; }';
            wordHTML += '</style></head><body>';

            // ====== 标题 ======
            wordHTML += '<h1>MetaScan 代谢健康报告</h1>';
            wordHTML += '<p style="text-align:center;color:#64748b;font-size:11pt;">姓名: ' + (reportData.patientName || '--') + ' | 检测日期: ' + (reportData.date || '--') + ' | 报告日期: ' + new Date().toLocaleDateString('zh-CN') + '</p>';

            // ====== 一、总体风险评估 ======
            wordHTML += '<h2>一、总体风险评估</h2>';
            wordHTML += '<div class="risk-card">';
            wordHTML += '<p style="font-size:40pt;font-weight:bold;color:' + risk.color + ';margin:6pt 0;">' + (reportData.overallRisk || 0).toFixed(1) + '<span style="font-size:14pt;"> 分</span></p>';
            wordHTML += '<p style="font-size:16pt;font-weight:bold;color:' + risk.color + ';margin:4pt 0;">' + risk.level + '</p>';
            wordHTML += '<p style="color:#64748b;font-size:9pt;margin:4pt 0;">0~30 良好 | 30~60 注意 | 60~100 关注</p>';
            wordHTML += '</div>';

            // ====== 二、统计概览 ======
            wordHTML += '<h2>二、检测统计概览</h2>';
            wordHTML += '<table><tr>';
            wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#1e40af;">' + totalMatched + '</b><br/><span style="color:#64748b;">匹配代谢物</span></td>';
            wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#16a34a;">' + normalCount + '</b><br/><span style="color:#64748b;">正常指标</span></td>';
            wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#dc2626;">' + (lowCount + highCount) + '</b><br/><span style="color:#64748b;">异常指标</span></td>';
            wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#ca8a04;">' + pathwayCount + '</b><br/><span style="color:#64748b;">涉及通路</span></td>';
            wordHTML += '</tr></table>';

            if (lowCount + highCount > 0) {
                wordHTML += '<table><tr>';
                wordHTML += '<td style="text-align:center;background:#f0fdf4;"><b style="font-size:14pt;color:#059669;">' + normalCount + '</b><br/><span style="font-size:9pt;">正常</span></td>';
                wordHTML += '<td style="text-align:center;background:#eff6ff;"><b style="font-size:14pt;color:#2563eb;">' + lowCount + '</b><br/><span style="font-size:9pt;">偏低</span></td>';
                wordHTML += '<td style="text-align:center;background:#fef2f2;"><b style="font-size:14pt;color:#dc2626;">' + highCount + '</b><br/><span style="font-size:9pt;">偏高</span></td>';
                wordHTML += '</tr></table>';
            }

            // ====== 三、六大通路评分 ======
            if (reportData.pathwayScores && Object.keys(reportData.pathwayScores).length > 0) {
                wordHTML += '<h2>三、六大代谢通路评分</h2>';
                wordHTML += '<table><tr><th>代谢通路</th><th>评分</th><th>等级</th><th>进度</th></tr>';
                Object.entries(reportData.pathwayScores).forEach(function(entry) {
                    var key = entry[0], score = entry[1];
                    var lvl = score < 30 ? '良好' : score < 60 ? '注意' : '关注';
                    var c = score < 30 ? '#10b981' : score < 60 ? '#f59e0b' : '#ef4444';
                    var bar = '';
                    for (var i = 0; i < 10; i++) bar += (i < Math.min(Math.ceil(score / 10), 10)) ? '\u2588' : '\u2591';
                    wordHTML += '<tr><td>' + (PATHWAY_CN[key] || key) + '</td><td style="font-weight:bold;color:' + c + ';">' + score.toFixed(0) + '分</td><td style="color:' + c + ';">' + lvl + '</td><td style="font-family:monospace;color:' + c + ';">' + bar + '</td></tr>';
                });
                wordHTML += '</table>';
            }

            // ====== 四、维度风险评分 ======
            if (reportData.riskScores && Object.keys(reportData.riskScores).length > 0) {
                wordHTML += '<h2>四、维度风险评分</h2>';
                wordHTML += '<table><tr><th>维度</th><th>评分</th><th>风险等级</th></tr>';
                Object.entries(reportData.riskScores).forEach(function(entry) {
                    var key = entry[0], value = entry[1];
                    var r = getRiskLevel(value);
                    wordHTML += '<tr><td>' + (DIM_NAMES[key] || key) + '</td><td style="font-weight:bold;color:' + r.color + ';">' + value.toFixed(0) + '</td><td style="color:' + r.color + ';">' + r.level + '</td></tr>';
                });
                wordHTML += '</table>';
            }

            // ====== 五、代谢物匹配详情 ======
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                wordHTML += '<h2>五、代谢物匹配详情</h2>';

                if (isConcentration) {
                    wordHTML += '<table><tr><th>代谢物名称</th><th>浓度值</th><th>参考范围</th><th>状态</th><th>代谢通路</th><th>生物学意义</th></tr>';
                    reportData.matchResults.forEach(function(m, idx) {
                        var sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
                        var sText = STATUS_CN[m.status] || '待确认';
                        var refText = '--';
                        if (m.refMin !== undefined && m.refMax !== undefined) refText = m.refMin + ' ~ ' + m.refMax + ' ' + (m.unit || 'μmol/L');
                        var rowBg = idx % 2 === 0 ? '' : 'background-color:#f8fafc;';
                        wordHTML += '<tr style="' + rowBg + '">' +
                            '<td style="font-weight:bold;">' + m.name + '</td>' +
                            '<td style="text-align:center;">' + m.concentration + ' ' + (m.unit || '') + '</td>' +
                            '<td style="text-align:center;">' + refText + '</td>' +
                            '<td style="text-align:center;font-weight:bold;color:' + sColor + ';">' + sText + '</td>' +
                            '<td>' + (m.pathway || '') + '</td>' +
                            '<td style="font-size:8pt;">' + (m.significance || '-') + '</td>' +
                        '</tr>';
                    });
                    wordHTML += '</table>';
                } else {
                    wordHTML += '<table><tr><th>代谢物名称</th><th>观测m/z</th><th>参考m/z</th><th>偏差(Da)</th><th>HMDB</th><th>离子模式</th><th>代谢通路</th><th>生物学意义</th></tr>';
                    reportData.matchResults.forEach(function(m, idx) {
                        var devColor = (m.deviation || 0) < 0.1 ? '#10b981' : (m.deviation || 0) < 0.3 ? '#f59e0b' : '#ef4444';
                        var rowBg = idx % 2 === 0 ? '' : 'background-color:#f8fafc;';
                        wordHTML += '<tr style="' + rowBg + '">' +
                            '<td style="font-weight:bold;">' + m.name + '</td>' +
                            '<td style="text-align:center;">' + (m.userMz || 0).toFixed(4) + '</td>' +
                            '<td style="text-align:center;">' + (m.matchedMz || 0).toFixed(4) + '</td>' +
                            '<td style="text-align:center;font-weight:bold;color:' + devColor + ';">' + (m.deviation || 0).toFixed(4) + ' Da</td>' +
                            '<td style="text-align:center;">' + (m.hmdb || '') + '</td>' +
                            '<td style="text-align:center;">' + (m.ionMode || '') + '</td>' +
                            '<td>' + (m.pathway || '') + '</td>' +
                            '<td style="font-size:8pt;">' + (m.significance || '-') + '</td>' +
                        '</tr>';
                    });
                    wordHTML += '</table>';
                }
            }

            // ====== 六、通路分组详情 ======
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                var pathwayGroups = {};
                reportData.matchResults.forEach(function(m) {
                    var pw = m.pathway || '未分类';
                    if (!pathwayGroups[pw]) pathwayGroups[pw] = [];
                    pathwayGroups[pw].push(m);
                });

                wordHTML += '<h2>六、通路分组详情</h2>';
                Object.entries(pathwayGroups).forEach(function(entry) {
                    var pw = entry[0], items = entry[1];
                    wordHTML += '<h3>' + pw + '（' + items.length + '个匹配）</h3>';
                    wordHTML += '<table><tr><th>代谢物</th><th>数据</th><th>状态</th><th>意义</th></tr>';
                    items.forEach(function(m) {
                        var sColor, sText, dataStr;
                        if (isConcentration) {
                            sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
                            sText = STATUS_CN[m.status] || '待确认';
                            var ref = '--';
                            if (m.refMin !== undefined && m.refMax !== undefined) ref = m.refMin + '~' + m.refMax;
                            dataStr = m.concentration + ' ' + (m.unit || '') + ' (参考: ' + ref + ')';
                        } else {
                            var dv = m.deviation || 0;
                            sColor = dv < 0.1 ? '#10b981' : dv < 0.3 ? '#f59e0b' : '#ef4444';
                            sText = dv.toFixed(4) + ' Da';
                            dataStr = '观测: ' + (m.userMz || 0).toFixed(4) + ' / 参考: ' + (m.matchedMz || 0).toFixed(4);
                        }
                        wordHTML += '<tr><td style="font-weight:bold;">' + m.name + '</td><td>' + dataStr + '</td><td style="font-weight:bold;color:' + sColor + ';">' + sText + '</td><td style="font-size:8pt;">' + (m.significance || '-').substring(0, 100) + '</td></tr>';
                    });
                    wordHTML += '</table>';
                });
            }

            // ====== 七、健康趋势预测 ======
            wordHTML += '<div class="page-break"></div>';
            wordHTML += '<h2>七、健康趋势预测</h2>';
            var ovr = reportData.overallRisk || 0;
            wordHTML += '<table><tr><th>时间点</th><th>风险评分</th><th>说明</th></tr>';
            wordHTML += '<tr><td>当前状态</td><td style="font-weight:bold;color:#1a2980;">' + ovr.toFixed(1) + '分</td><td>综合风险评分</td></tr>';
            wordHTML += '<tr><td>6个月后(不干预)</td><td style="font-weight:bold;color:' + (ovr*1.1 < 30 ? '#10b981' : ovr*1.1 < 60 ? '#f59e0b' : '#ef4444') + ';">' + (ovr * 1.1).toFixed(1) + '分</td><td>如不调整生活方式</td></tr>';
            wordHTML += '<tr><td>1年后(不干预)</td><td style="font-weight:bold;color:' + (ovr*1.2 < 30 ? '#10b981' : ovr*1.2 < 60 ? '#f59e0b' : '#ef4444') + ';">' + (ovr * 1.2).toFixed(1) + '分</td><td>如持续不调整</td></tr>';
            wordHTML += '<tr><td>1年后(积极干预)</td><td style="font-weight:bold;color:#10b981;">' + Math.max(10, (ovr * 0.8).toFixed(1)) + '分</td><td>如积极调整生活方式</td></tr>';
            wordHTML += '</table>';

            if (reportData.predictions && reportData.predictions.length > 0) {
                wordHTML += '<h3>风险预测详情</h3>';
                reportData.predictions.forEach(function(p) {
                    var pColor = p.type === 'warning' ? '#ef4444' : p.type === 'caution' ? '#f59e0b' : '#10b981';
                    wordHTML += '<div style="border-left:4px solid ' + pColor + ';padding:8pt 12pt;margin-bottom:8pt;background:#f8fafc;">';
                    wordHTML += '<b style="color:' + pColor + ';">' + (p.title || '') + '</b>';
                    wordHTML += '<p style="margin:4pt 0 0 0;color:#475569;">' + (p.content || '') + '</p></div>';
                });
            }

            // ====== 八、代谢物浓度数据（浓度模式额外数据） ======
            if (isConcentration) {
                wordHTML += '<h2>八、代谢物浓度指标数据</h2>';
                wordHTML += '<table><tr><th>指标名称</th><th>检测值</th><th>单位</th><th>参考范围</th><th>状态</th></tr>';
                METABOLITES.forEach(function(m) {
                    var val = reportData[m.id];
                    var status = getMetaboliteStatus(val, m.normalRange);
                    wordHTML += '<tr><td>' + m.name + '</td>';
                    wordHTML += '<td>' + (val !== undefined && val !== null ? Number(val).toFixed(2) : '-') + '</td>';
                    wordHTML += '<td>' + m.unit + '</td>';
                    wordHTML += '<td>' + m.normalRange + '</td>';
                    wordHTML += '<td style="color:' + status.color + ';font-weight:bold;">' + status.status + '</td></tr>';
                });
                wordHTML += '</table>';
            }

            // ====== 九、健康建议 ======
            wordHTML += '<h2>' + (isConcentration ? '九' : '八') + '、健康建议</h2>';
            if (reportData.recommendations && reportData.recommendations.length > 0) {
                wordHTML += '<ol>';
                reportData.recommendations.forEach(function(r) {
                    wordHTML += '<li><strong>' + (r.title || '建议') + '：</strong>' + (r.content || '') + '</li>';
                });
                wordHTML += '</ol>';
            } else {
                wordHTML += '<ol>';
                // 基于 riskScores 生成针对性建议
                var scores = reportData.riskScores || {};
                var hasAny = false;
                if ((scores.carbohydrate || 0) >= 50) { wordHTML += '<li><strong>碳水化合物管理：</strong>控制精制碳水和糖分摄入，选择全谷物和低GI食物。</li>'; hasAny = true; }
                if ((scores.organic_acid || 0) >= 50) { wordHTML += '<li><strong>能量代谢管理：</strong>建议每周至少150分钟中等强度有氧运动，结合力量训练。</li>'; hasAny = true; }
                if ((scores.sulfur || 0) >= 50) { wordHTML += '<li><strong>抗氧化管理：</strong>增加富含硫化物和抗氧化物质的食物，保证充足睡眠。</li>'; hasAny = true; }
                if ((scores.nitrogen || 0) >= 50) { wordHTML += '<li><strong>蛋白质摄入管理：</strong>确保优质蛋白摄入，如瘦肉、鱼类、豆制品。</li>'; hasAny = true; }
                if ((scores.xenobiotic || 0) >= 50) { wordHTML += '<li><strong>排毒管理：</strong>减少环境毒素暴露，增加十字花科蔬菜摄入。</li>'; hasAny = true; }
                if (!hasAny) { wordHTML += '<li><strong>整体健康：</strong>代谢状态良好，建议保持健康生活方式，定期复查各项指标。</li>'; }
                wordHTML += '<li><strong>定期复查：</strong>建议每3-6个月进行一次复查，持续关注代谢健康。</li>';
                wordHTML += '</ol>';
            }

            // ====== 页脚 ======
            wordHTML += '<div class="footer">';
            wordHTML += '<p style="font-weight:bold;">MetaScan 智能代谢健康管理平台</p>';
            wordHTML += '<p>本报告由MetaScan系统自动生成，仅供参考，不作为临床诊断依据。</p>';
            wordHTML += '<p>如有任何健康问题，请咨询专业医生。</p>';
            wordHTML += '<p>报告生成时间: ' + new Date().toLocaleString('zh-CN') + '</p></div>';
            wordHTML += '</body></html>';

            var wordBuffer = Buffer.from(wordHTML, 'utf-8');
            var sizeKB = (wordBuffer.length / 1024).toFixed(1);
            log('info', 'Word报告生成成功', { sizeKB: sizeKB });
            resolve(wordBuffer);
        } catch (err) {
            log('error', 'Word报告生成失败', { error: err.message });
            reject(err);
        }
    });
}

export function generateExcelReport(reportData) {
    return new Promise(function(resolve, reject) {
        try {
            log('info', '开始生成Excel报告');
            var workbook = new ExcelJS.Workbook();
            workbook.creator = 'MetaScan 智能健康管理平台';
            workbook.created = new Date();

            var risk = getRiskLevel(reportData.overallRisk || 0);
            var isConcentration = reportData.isConcentrationMode;
            var scores = reportData.riskScores || {};

            // 统计概览
            var totalMatched = 0, normalCount = 0, lowCount = 0, highCount = 0, pathwayCount = 0;
            if (reportData.matchResults) {
                totalMatched = reportData.matchResults.length;
                reportData.matchResults.forEach(function(m) {
                    if (m.status === 'normal') normalCount++;
                    else if (m.status === 'low') lowCount++;
                    else if (m.status === 'high') highCount++;
                });
            }
            if (reportData.pathwayScores) {
                Object.values(reportData.pathwayScores).forEach(function(v) { if (v > 0) pathwayCount++; });
            }

            // ==================== Sheet 1: 总体评估 ====================
            var summarySheet = workbook.addWorksheet('总体评估');
            summarySheet.columns = [
                { header: '项目', key: 'item', width: 22 },
                { header: '内容', key: 'content', width: 42 }
            ];
            var sRow = summarySheet.getRow(1);
            sRow.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
            sRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
            sRow.alignment = { horizontal: 'center' };

            summarySheet.addRow({ item: '患者姓名', content: reportData.patientName || '--' });
            summarySheet.addRow({ item: '报告日期', content: new Date().toLocaleDateString('zh-CN') });
            summarySheet.addRow({ item: '检测日期', content: reportData.date || '--' });
            summarySheet.addRow({ item: '检测模式', content: isConcentration ? '浓度模式' : '指纹图谱模式' });
            summarySheet.addRow({ item: '', content: '' });
            summarySheet.addRow({ item: '总体评分', content: (reportData.overallRisk || 0).toFixed(1) + ' 分' });
            summarySheet.addRow({ item: '风险等级', content: risk.level });
            summarySheet.addRow({ item: '', content: '' });
            summarySheet.addRow({ item: '匹配代谢物总数', content: String(totalMatched) });
            summarySheet.addRow({ item: '正常指标', content: String(normalCount) });
            summarySheet.addRow({ item: '异常指标（偏低+偏高）', content: (lowCount + highCount) + '（偏低' + lowCount + ' / 偏高' + highCount + '）' });
            summarySheet.addRow({ item: '涉及代谢通路', content: String(pathwayCount) });

            // 样式：评分行加粗大号
            var scoreRow = summarySheet.getRow(6);
            scoreRow.getCell(2).font = { bold: true, size: 18, color: { argb: risk.color.replace('#', 'FF') } };
            var levelRow = summarySheet.getRow(7);
            levelRow.getCell(2).font = { bold: true, size: 14, color: { argb: risk.color.replace('#', 'FF') } };

            // ==================== Sheet 2: 维度风险评分 ====================
            var dimSheet = workbook.addWorksheet('维度风险评分');
            dimSheet.columns = [
                { header: '维度', key: 'dim', width: 20 },
                { header: '评分', key: 'score', width: 12 },
                { header: '风险等级', key: 'level', width: 14 }
            ];
            var dRow = dimSheet.getRow(1);
            dRow.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
            dRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
            dRow.alignment = { horizontal: 'center' };

            if (scores && Object.keys(scores).length > 0) {
                Object.entries(scores).forEach(function(entry) {
                    var key = entry[0], value = entry[1];
                    var r = getRiskLevel(value);
                    var row = dimSheet.addRow({ dim: (DIM_NAMES[key] || key), score: value.toFixed(0), level: r.level });
                    row.getCell(2).font = { bold: true, color: { argb: r.color.replace('#', 'FF') } };
                    row.getCell(3).font = { color: { argb: r.color.replace('#', 'FF') } };
                    row.alignment = { horizontal: 'center' };
                });
            }

            // ==================== Sheet 3: 六大通路评分 ====================
            if (reportData.pathwayScores && Object.keys(reportData.pathwayScores).length > 0) {
                var pwSheet = workbook.addWorksheet('六大通路评分');
                pwSheet.columns = [
                    { header: '代谢通路', key: 'pathway', width: 22 },
                    { header: '评分', key: 'score', width: 12 },
                    { header: '等级', key: 'level', width: 12 },
                    { header: '进度(0-100)', key: 'bar', width: 14 }
                ];
                var pwHdr = pwSheet.getRow(1);
                pwHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
                pwHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
                pwHdr.alignment = { horizontal: 'center' };

                Object.entries(reportData.pathwayScores).forEach(function(entry, idx) {
                    var key = entry[0], score = entry[1];
                    var lvl = score < 30 ? '良好' : score < 60 ? '注意' : '关注';
                    var c = score < 30 ? '10b981' : score < 60 ? 'f59e0b' : 'ef4444';
                    var row = pwSheet.addRow({ pathway: (PATHWAY_CN[key] || key), score: score.toFixed(0), level: lvl, bar: Math.min(100, Math.round(score)) });
                    row.getCell(2).font = { bold: true, color: { argb: 'FF' + c.toUpperCase() } };
                    row.getCell(3).font = { color: { argb: 'FF' + c.toUpperCase() } };
                    row.alignment = { horizontal: 'center' };
                    if (idx % 2 === 1) {
                        row.eachCell(function(cell) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }; });
                    }
                });
            }

            // ==================== Sheet 4: 代谢物匹配详情 ====================
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                var matchSheet = workbook.addWorksheet('代谢物匹配详情');
                if (isConcentration) {
                    matchSheet.columns = [
                        { header: '序号', key: 'no', width: 6 },
                        { header: '代谢物名称', key: 'name', width: 22 },
                        { header: '浓度值', key: 'concentration', width: 14 },
                        { header: '单位', key: 'unit', width: 10 },
                        { header: '参考范围', key: 'refRange', width: 16 },
                        { header: '偏差方向', key: 'status', width: 10 },
                        { header: '代谢通路', key: 'pathway', width: 20 },
                        { header: '分类', key: 'category', width: 14 },
                        { header: '生物学意义', key: 'significance', width: 42 }
                    ];
                } else {
                    matchSheet.columns = [
                        { header: '序号', key: 'no', width: 6 },
                        { header: '代谢物名称', key: 'name', width: 22 },
                        { header: '观测m/z', key: 'userMz', width: 14 },
                        { header: '参考m/z', key: 'matchedMz', width: 14 },
                        { header: '偏差(Da)', key: 'deviation', width: 14 },
                        { header: 'HMDB', key: 'hmdb', width: 14 },
                        { header: '离子模式', key: 'ionMode', width: 12 },
                        { header: '代谢通路', key: 'pathway', width: 20 },
                        { header: '分类', key: 'category', width: 14 },
                        { header: '生物学意义', key: 'significance', width: 42 }
                    ];
                }
                var mHdr = matchSheet.getRow(1);
                mHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
                mHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
                mHdr.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

                reportData.matchResults.forEach(function(m, idx) {
                    var sColor = m.status === 'normal' ? '10b981' : m.status === 'low' ? '3b82f6' : m.status === 'high' ? 'ef4444' : '94a3b8';
                    var sText = STATUS_CN[m.status] || '待确认';
                    var refText = '--';
                    if (m.refMin !== undefined && m.refMax !== undefined) refText = m.refMin + ' ~ ' + m.refMax;

                    if (isConcentration) {
                        var row = matchSheet.addRow({
                            no: idx + 1,
                            name: m.name || '',
                            concentration: m.concentration,
                            unit: m.unit || '',
                            refRange: refText,
                            status: sText,
                            pathway: m.pathway || '',
                            category: m.category || '',
                            significance: m.significance || '-'
                        });
                        row.getCell(6).font = { bold: true, color: { argb: 'FF' + sColor.toUpperCase() } };
                    } else {
                        var dv = m.deviation || 0;
                        var devColor = dv < 0.1 ? '10b981' : dv < 0.3 ? 'f59e0b' : 'ef4444';
                        var row = matchSheet.addRow({
                            no: idx + 1,
                            name: m.name || '',
                            userMz: (m.userMz || 0).toFixed(4),
                            matchedMz: (m.matchedMz || 0).toFixed(4),
                            deviation: dv.toFixed(4),
                            hmdb: m.hmdb || '',
                            ionMode: m.ionMode || '',
                            pathway: m.pathway || '',
                            category: m.category || '',
                            significance: m.significance || '-'
                        });
                        row.getCell(5).font = { bold: true, color: { argb: 'FF' + devColor.toUpperCase() } };
                    }
                    if (idx % 2 === 1) {
                        row.eachCell(function(cell) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }; });
                    }
                    row.alignment = { vertical: 'middle', wrapText: true };
                });
            }

            // ==================== Sheet 5: 代谢物浓度指标 ====================
            if (isConcentration) {
                // 先检查是否有浓度数据
                var concRows = [];
                METABOLITES.forEach(function(m, idx) {
                    var val = reportData[m.id];
                    if (val !== undefined && val !== null) {
                        var status = getMetaboliteStatus(val, m.normalRange);
                        concRows.push({ idx: idx, name: m.name, value: Number(val).toFixed(2), unit: m.unit, range: m.normalRange, status: status.status, color: status.color });
                    }
                });
                if (concRows.length > 0) {
                    var concSheet = workbook.addWorksheet('代谢物浓度指标');
                    concSheet.columns = [
                        { header: '指标名称', key: 'name', width: 24 },
                        { header: '检测值', key: 'value', width: 14 },
                        { header: '单位', key: 'unit', width: 12 },
                        { header: '参考范围', key: 'range', width: 16 },
                        { header: '状态', key: 'status', width: 12 }
                    ];
                    var cHdr = concSheet.getRow(1);
                    cHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
                    cHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
                    cHdr.alignment = { horizontal: 'center' };

                    concRows.forEach(function(item) {
                        var row = concSheet.addRow({ name: item.name, value: item.value, unit: item.unit, range: item.range, status: item.status });
                        if (item.idx % 2 === 1) {
                            row.eachCell(function(cell) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }; });
                        }
                        row.getCell(5).font = { bold: true, color: { argb: item.color.replace('#', 'FF') } };
                        row.alignment = { horizontal: 'center' };
                    });
                }
            }

            // ==================== Sheet 6: 健康趋势预测 ====================
            var predSheet = workbook.addWorksheet('健康趋势预测');
            predSheet.columns = [
                { header: '时间点', key: 'time', width: 22 },
                { header: '预测评分', key: 'score', width: 14 },
                { header: '说明', key: 'desc', width: 36 }
            ];
            var pHdr = predSheet.getRow(1);
            pHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
            pHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
            pHdr.alignment = { horizontal: 'center' };

            var ovr = reportData.overallRisk || 0;
            var predRows = [
                { time: '当前状态', score: ovr.toFixed(1) + ' 分', desc: '综合风险评分' },
                { time: '6个月后(不干预)', score: (ovr * 1.1).toFixed(1) + ' 分', desc: '如不调整生活方式，风险可能上升' },
                { time: '1年后(不干预)', score: (ovr * 1.2).toFixed(1) + ' 分', desc: '如持续不调整，风险可能进一步上升' },
                { time: '1年后(积极干预)', score: Math.max(10, ovr * 0.8).toFixed(1) + ' 分', desc: '如积极调整生活方式，风险可显著降低' }
            ];
            predRows.forEach(function(pr, idx) {
                var row = predSheet.addRow(pr);
                var sc = parseFloat(pr.score);
                var scColor = sc < 30 ? '10b981' : sc < 60 ? 'f59e0b' : 'ef4444';
                row.getCell(2).font = { bold: true, color: { argb: 'FF' + scColor.toUpperCase() } };
                row.alignment = { horizontal: 'center' };
                if (idx % 2 === 1) {
                    row.eachCell(function(cell) { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }; });
                }
            });

            // AI预测详情（如果有）
            if (reportData.predictions && reportData.predictions.length > 0) {
                predSheet.addRow({ time: '', score: '', desc: '' });
                predSheet.addRow({ time: '风险预测详情', score: '', desc: '' });
                var predHdrRow = predSheet.lastRow;
                predHdrRow.font = { bold: true, color: { argb: 'FF1A2980' } };

                reportData.predictions.forEach(function(p) {
                    var row = predSheet.addRow({ time: p.title || '', score: p.type || '', desc: p.content || '' });
                    var pColor = p.type === 'warning' ? 'ef4444' : p.type === 'caution' ? 'f59e0b' : '10b981';
                    row.getCell(1).font = { bold: true, color: { argb: 'FF' + pColor.toUpperCase() } };
                    row.getCell(2).font = { color: { argb: 'FF' + pColor.toUpperCase() } };
                    row.alignment = { wrapText: true };
                });
            }

            // ==================== Sheet 7: 通路分组详情 ====================
            if (reportData.matchResults && reportData.matchResults.length > 0) {
                var pathwayGroups = {};
                reportData.matchResults.forEach(function(m) {
                    var pw = m.pathway || '未分类';
                    if (!pathwayGroups[pw]) pathwayGroups[pw] = [];
                    pathwayGroups[pw].push(m);
                });

                var pgSheet = workbook.addWorksheet('通路分组详情');
                pgSheet.columns = [
                    { header: '代谢通路', key: 'pathway', width: 20 },
                    { header: '代谢物名称', key: 'name', width: 22 },
                    { header: '数据', key: 'dataStr', width: 28 },
                    { header: '状态', key: 'status', width: 14 },
                    { header: '生物学意义', key: 'significance', width: 42 }
                ];
                var pgHdr = pgSheet.getRow(1);
                pgHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
                pgHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
                pgHdr.alignment = { horizontal: 'center' };

                Object.entries(pathwayGroups).forEach(function(entry) {
                    var pw = entry[0], items = entry[1];
                    // 通路标题行
                    var titleRow = pgSheet.addRow({ pathway: pw + '（' + items.length + '个）', name: '', dataStr: '', status: '', significance: '' });
                    titleRow.font = { bold: true, color: { argb: 'FF1A2980' } };
                    titleRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEFF' } };

                    items.forEach(function(m) {
                        var sColor, sText, dataStr;
                        if (isConcentration) {
                            sColor = m.status === 'normal' ? '10b981' : m.status === 'low' ? '3b82f6' : m.status === 'high' ? 'ef4444' : '94a3b8';
                            sText = STATUS_CN[m.status] || '待确认';
                            var ref = '--';
                            if (m.refMin !== undefined && m.refMax !== undefined) ref = m.refMin + '~' + m.refMax;
                            dataStr = m.concentration + ' ' + (m.unit || '') + ' (参考: ' + ref + ')';
                        } else {
                            var dv = m.deviation || 0;
                            sColor = dv < 0.1 ? '10b981' : dv < 0.3 ? 'f59e0b' : 'ef4444';
                            sText = dv.toFixed(4) + ' Da';
                            dataStr = '观测:' + (m.userMz || 0).toFixed(4) + ' / 参考:' + (m.matchedMz || 0).toFixed(4);
                        }
                        var row = pgSheet.addRow({ pathway: '', name: m.name || '', dataStr: dataStr, status: sText, significance: (m.significance || '-') });
                        row.getCell(4).font = { bold: true, color: { argb: 'FF' + sColor.toUpperCase() } };
                        row.alignment = { vertical: 'middle', wrapText: true };
                    });
                });
            }

            // ==================== Sheet 8: 健康建议 ====================
            var recSheet = workbook.addWorksheet('健康建议');
            recSheet.columns = [
                { header: '序号', key: 'no', width: 8 },
                { header: '建议主题', key: 'title', width: 20 },
                { header: '建议内容', key: 'content', width: 70 }
            ];
            var rHdr = recSheet.getRow(1);
            rHdr.font = { bold: true, size: 11, color: { argb: 'FF1A2980' } };
            rHdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4FF' } };
            rHdr.alignment = { horizontal: 'center' };

            var recNo = 0;
            if (reportData.recommendations && reportData.recommendations.length > 0) {
                reportData.recommendations.forEach(function(r) {
                    recNo++;
                    var row = recSheet.addRow({ no: recNo, title: r.title || '建议', content: r.content || '' });
                    row.alignment = { wrapText: true };
                });
            }
            // 基于通路评分的针对性建议
            if (recNo === 0) {
                var autoRecs = [];
                if ((scores.carbohydrate || 0) >= 50) autoRecs.push(['碳水化合物管理', '控制精制碳水和糖分摄入，选择全谷物和低GI食物。']);
                if ((scores.organic_acid || 0) >= 50) autoRecs.push(['能量代谢管理', '建议每周至少150分钟中等强度有氧运动，结合力量训练。']);
                if ((scores.sulfur || 0) >= 50) autoRecs.push(['抗氧化管理', '增加富含硫化物和抗氧化物质的食物，保证充足睡眠。']);
                if ((scores.nitrogen || 0) >= 50) autoRecs.push(['蛋白质摄入管理', '确保优质蛋白摄入，如瘦肉、鱼类、豆制品。']);
                if ((scores.xenobiotic || 0) >= 50) autoRecs.push(['排毒管理', '减少环境毒素暴露，增加十字花科蔬菜摄入。']);
                if ((scores.amino_acid || 0) >= 50) autoRecs.push(['氨基酸代谢管理', '注意蛋白质质量，确保必需氨基酸充足摄入。']);
                if (autoRecs.length === 0) {
                    autoRecs.push(['整体健康', '代谢状态良好，建议保持健康的生活方式，定期复查各项指标。']);
                }
                autoRecs.push(['定期复查', '建议每3-6个月进行一次代谢指标复查，持续关注代谢健康。']);
                autoRecs.forEach(function(rec) {
                    recNo++;
                    var row = recSheet.addRow({ no: recNo, title: rec[0], content: rec[1] });
                    row.alignment = { wrapText: true };
                });
            }

            workbook.xlsx.writeBuffer().then(function(buffer) {
                var sizeKB = (buffer.length / 1024).toFixed(1);
                log('info', 'Excel报告生成成功', { sizeKB: sizeKB });
                resolve(buffer);
            }).catch(function(err) {
                log('error', 'Excel写入失败', { error: err.message });
                reject(err);
            });

        } catch (err) {
            log('error', 'Excel报告生成失败', { error: err.message });
            reject(err);
        }
    });
}

export { log, EXPORTS_DIR };