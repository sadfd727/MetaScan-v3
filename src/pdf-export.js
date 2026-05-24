import { currentUser, currentResult } from './auth.js';
import { showNotification } from './notifications.js';
import {
    showShareModal,
    closeShareModal,
    copyShareLink,
    copySharePassword,
    showSharePasswordModal,
    verifySharePwd,
    openSharedReport,
    generateReportHTML,
    generateComparisonHTML,
    generateRiskCard,
    generateDetailedAnalysis,
    generateHealthRecommendations,
    generateChangeSummary,
    generateComparisonDimension
} from './reports.js';

import { safeParseJSON, safeGetItem, safeSetItem } from './storage.js';

var EXPORT_API_BASE = 'http://localhost:3001/api/export';

var METABOLITES_KEYS = [
    'GLU', 'TC', 'TG', 'HDL_C', 'LDL_C', 'UA', 'ALT', 'AST',
    'CREA', 'UREA', 'HS_CRP', 'HCY', 'LAC', 'KET'
];

function collectReportData(dataOverride) {
    var allData = safeGetItem('metascanData_' + currentUser.username, []);
    var data = dataOverride;

    if (!data || data.overallRisk === undefined) {
        data = window._currentReportData;
    }
    if (!data || data.overallRisk === undefined) {
        data = allData.length > 0 ? allData[allData.length - 1] : null;
    }
    if (!data) return null;

    // 构建完整报告数据（供 Word/PDF/Excel 导出使用）
    var reportData = {
        date: data.date || '',
        overallRisk: data.overallRisk || 0,
        riskScores: data.riskScores || {},
        patientName: currentUser.username || '',
        isConcentrationMode: data.isConcentrationMode
    };

    // 通路评分
    if (data.pathwayScores) {
        reportData.pathwayScores = data.pathwayScores;
    }

    // 代谢物匹配结果
    if (data.matchResults && data.matchResults.length > 0) {
        reportData.matchResults = data.matchResults.map(function(m) {
            return {
                name: m.name || '',
                status: m.status || 'normal',
                concentration: m.concentration,
                unit: m.unit || '',
                refMin: m.refMin,
                refMax: m.refMax,
                deviation: m.deviation,
                userMz: m.userMz,
                matchedMz: m.matchedMz,
                hmdb: m.hmdb || '',
                ionMode: m.ionMode || '',
                pathway: m.pathway || '',
                category: m.category || '',
                significance: m.significance || ''
            };
        });
    }

    // 代谢物浓度源数据
    var sourceData = data.data || data;
    METABOLITES_KEYS.forEach(function(key) {
        if (sourceData[key] !== undefined && sourceData[key] !== null) {
            reportData[key] = sourceData[key];
        }
    });

    // 预测数据
    if (data.predictions) {
        reportData.predictions = data.predictions;
    }

    // 建议数据
    if (data.recommendations) {
        reportData.recommendations = data.recommendations;
    }

    // 通路模式
    if (data.pathwayPatterns) {
        reportData.pathwayPatterns = data.pathwayPatterns;
    }

    return reportData;
}

function showExportProgress() {
    var overlay = document.createElement('div');
    overlay.id = 'exportProgressOverlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.3);z-index:99999;display:flex;align-items:center;justify-content:center;';
    overlay.innerHTML = '<div style="background:white;padding:30px 40px;border-radius:12px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,0.2);"><div style="width:40px;height:40px;border:3px solid #e0e6ed;border-top-color:#1a2980;border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 15px;"></div><div style="color:#333;font-size:1rem;">正在生成文件...</div></div>';
    document.body.appendChild(overlay);

    var style = document.createElement('style');
    style.textContent = '@keyframes spin{to{transform:rotate(360deg)}}';
    document.head.appendChild(style);
}

function hideExportProgress() {
    var overlay = document.getElementById('exportProgressOverlay');
    if (overlay) overlay.remove();
}

function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
}

function exportViaAPI(reportData, format) {
    return new Promise(function(resolve, reject) {
        if (typeof currentUser !== 'undefined' && currentUser && currentUser.token) {
            reportData.token = currentUser.token;
        }
        var xhr = new XMLHttpRequest();
        xhr.open('POST', EXPORT_API_BASE + '/' + format, true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.responseType = 'blob';
        xhr.onload = function() {
            if (xhr.status === 200) {
                resolve(xhr.response);
            } else {
                try {
                    var reader = new FileReader();
                    reader.onload = function() {
                        var err;
                        try { err = JSON.parse(reader.result); } catch (e) { err = { error: '导出失败 (HTTP ' + xhr.status + ')' }; }
                        reject(new Error(err.error || '导出失败'));
                    };
                    reader.readAsText(xhr.response);
                } catch (e) {
                    reject(new Error('导出失败 (HTTP ' + xhr.status + ')'));
                }
            }
        };
        xhr.onerror = function() {
            reject(new Error('网络错误，请确认服务器已启动'));
        };
        xhr.send(JSON.stringify(reportData));
    });
}

export function exportHealthReport() {
    if (!currentUser) {
        showNotification('请先登录', 'warning');
        return;
    }

    var patientData = safeGetItem('metascanData_' + currentUser.username, []);
    if (patientData.length === 0) {
        showNotification('暂无检测数据，无法导出', 'warning');
        return;
    }

    var reportData = collectReportData();
    if (!reportData) {
        showNotification('无法获取报告数据', 'error');
        return;
    }

    exportReportPDF(reportData);
}

export function exportReportPDF(reportData, filename) {
    if (!reportData) {
        reportData = collectReportData();
        if (!reportData) { showNotification('无法获取报告数据', 'error'); return; }
    }

    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('正在生成PDF', '向量格式，支持文字选择');

    showExportProgress();
    exportViaAPI(reportData, 'pdf').then(function(blob) {
        hideExportProgress();
        var fname = filename || ('MetaScan健康报告_' + new Date().toISOString().split('T')[0]);
        downloadBlob(blob, fname + '.pdf');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('PDF导出成功', '向量格式，文字可选中复制');
    }).catch(function(err) {
        hideExportProgress();
        console.error('PDF导出失败:', err.message);
        fallbackExportPDF(reportData);
    });
}

function fallbackExportPDF(reportData) {
    if (typeof html2canvas !== 'undefined' && typeof window.jspdf !== 'undefined') {
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('使用备用方式导出', '图片格式PDF');
        var reportContainer = document.getElementById('reportsContent');
        if (reportContainer) {
            exportElementToPDFLegacy(reportContainer, 'MetaScan健康报告_' + new Date().toISOString().split('T')[0]);
        } else {
            var html = generateReportHTML(reportData);
            exportHTMLToPDFLegacy(html, 'MetaScan健康报告_' + new Date().toISOString().split('T')[0]);
        }
    } else {
        showNotification('PDF导出失败，请确认服务器已启动（localhost:3001）', 'error');
    }
}

export function exportReportAsWord() {
    if (!currentUser) {
        showNotification('请先登录', 'warning');
        return;
    }

    var allData = safeGetItem('metascanData_' + currentUser.username, []);
    if (allData.length === 0) {
        showNotification('暂无检测数据，无法导出', 'warning');
        return;
    }

    var reportData = collectReportData();
    if (!reportData) {
        showNotification('无法获取报告数据', 'error');
        return;
    }

    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('正在生成Word文档', '请稍候...');

    showExportProgress();
    exportViaAPI(reportData, 'word').then(function(blob) {
        hideExportProgress();
        downloadBlob(blob, 'MetaScan健康报告_' + new Date().toISOString().split('T')[0] + '.doc');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('Word报告导出成功', '可用Microsoft Word打开编辑');
    }).catch(function(err) {
        hideExportProgress();
        console.error('Word导出失败:', err.message);
        exportReportAsWordFallback(reportData);
    });
}

function exportReportAsWordFallback(reportData) {
    var data = reportData;
    var riskLevel = data.overallRisk < 30 ? '低风险' : data.overallRisk < 60 ? '中等风险' : '高风险';
    var riskColor = data.overallRisk < 30 ? '#00b894' : data.overallRisk < 60 ? '#f39c12' : '#e74c3c';
    var dimNames = { amino_acid: '氨基酸代谢', carbohydrate: '碳水化合物代谢', organic_acid: '有机酸与TCA循环', sulfur: '含硫化合物代谢', nitrogen: '含氮化合物代谢', xenobiotic: '外源物代谢' };
    var pathwayCN = { amino_acid: '氨基酸代谢', carbohydrate: '碳水化合物代谢', organic_acid: '有机酸代谢', sulfur: '含硫化合物代谢', nitrogen: '含氮化合物代谢', xenobiotic: '外源物代谢' };
    var statusCN = { normal: '正常', low: '偏低', high: '偏高' };

    // 统计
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

    var wordHTML = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">';
    wordHTML += '<head><meta charset="utf-8"><meta http-equiv="Content-Type" content="text/html; charset=utf-8">';
    wordHTML += '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->';
    wordHTML += '<style>@page { size: A4; margin: 2cm; }';
    wordHTML += 'body { font-family: "Microsoft YaHei", "SimSun", sans-serif; color: #1e293b; line-height: 1.8; font-size: 11pt; }';
    wordHTML += 'h1 { color: #1a2980; font-size: 22pt; text-align: center; border-bottom: 3px solid #1a2980; padding-bottom: 10pt; margin-bottom: 16pt; }';
    wordHTML += 'h2 { color: #1a2980; font-size: 15pt; border-bottom: 2px solid #e0e6ed; padding-bottom: 5pt; margin-top: 22pt; margin-bottom: 10pt; }';
    wordHTML += 'h3 { color: #334155; font-size: 12pt; margin-top: 14pt; margin-bottom: 6pt; }';
    wordHTML += 'table { border-collapse: collapse; width: 100%; margin: 10pt 0; font-size: 9pt; }';
    wordHTML += 'th { background-color: #1e293b; color: #ffffff; font-weight: bold; padding: 8pt 8pt; border: 1px solid #334155; text-align: left; }';
    wordHTML += 'td { border: 1px solid #cbd5e1; padding: 6pt 8pt; }';
    wordHTML += 'tr:nth-child(even) td { background-color: #f8fafc; }';
    wordHTML += '.risk-card { background: #f8fafc; border: 2px solid ' + riskColor + '; padding: 16pt 20pt; border-radius: 4pt; margin-bottom: 10pt; text-align: center; }';
    wordHTML += '.score-badge { display: inline-block; padding: 3pt 10pt; border-radius: 12pt; font-size: 8pt; font-weight: bold; }';
    wordHTML += '.summary-box { display: inline-block; padding: 10pt 18pt; border: 1px solid #e2e8f0; border-radius: 4pt; text-align: center; margin: 4pt; min-width: 80pt; }';
    wordHTML += '.pathway-card { border: 1px solid #e2e8f0; padding: 12pt; margin-bottom: 8pt; page-break-inside: avoid; }';
    wordHTML += '.footer { text-align: center; border-top: 2px solid #e0e6ed; margin-top: 30pt; padding-top: 12pt; font-size: 9pt; color: #94a3b8; }';
    wordHTML += '.page-break { page-break-before: always; }';
    wordHTML += '</style></head><body>';

    // ====== 标题 ======
    wordHTML += '<h1>MetaScan 代谢健康报告</h1>';
    wordHTML += '<p style="text-align:center;color:#64748b;font-size:11pt;">姓名: ' + (data.patientName || '--') + ' | 检测日期: ' + (data.date || '--') + ' | 报告日期: ' + new Date().toLocaleDateString('zh-CN') + '</p>';

    // ====== 一、总体风险评估 ======
    wordHTML += '<h2>一、总体风险评估</h2>';
    wordHTML += '<div class="risk-card">';
    wordHTML += '<p style="font-size:40pt;font-weight:bold;color:' + riskColor + ';margin:6pt 0;">' + data.overallRisk.toFixed(1) + '<span style="font-size:14pt;"> 分</span></p>';
    wordHTML += '<p style="font-size:16pt;font-weight:bold;color:' + riskColor + ';margin:4pt 0;">' + riskLevel + '</p>';
    wordHTML += '<p style="color:#64748b;font-size:9pt;margin:4pt 0;">0~30 良好 | 30~60 注意 | 60~100 关注</p>';
    wordHTML += '</div>';

    // ====== 二、统计概览 ======
    wordHTML += '<h2>二、检测统计概览</h2>';
    wordHTML += '<table><tr>';
    wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#1e40af;">' + totalMatched + '</b><br/><span style="color:#64748b;">检测代谢物</span></td>';
    wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#16a34a;">' + normalCount + '</b><br/><span style="color:#64748b;">正常指标</span></td>';
    wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#dc2626;">' + (lowCount + highCount) + '</b><br/><span style="color:#64748b;">异常指标</span></td>';
    wordHTML += '<td style="text-align:center;width:25%;"><b style="font-size:16pt;color:#ca8a04;">' + pathwayCount + '</b><br/><span style="color:#64748b;">涉及通路</span></td>';
    wordHTML += '</tr></table>';

    if (lowCount + highCount > 0) {
        wordHTML += '<table><tr>';
        wordHTML += '<td style="text-align:center;background:#f0fdf4;"><b style="font-size:14pt;color:#059669;">' + normalCount + '</b><br/><span style="font-size:9pt;color:#065f46;">正常</span></td>';
        wordHTML += '<td style="text-align:center;background:#eff6ff;"><b style="font-size:14pt;color:#2563eb;">' + lowCount + '</b><br/><span style="font-size:9pt;color:#1e40af;">偏低</span></td>';
        wordHTML += '<td style="text-align:center;background:#fef2f2;"><b style="font-size:14pt;color:#dc2626;">' + highCount + '</b><br/><span style="font-size:9pt;color:#991b1b;">偏高</span></td>';
        wordHTML += '</tr></table>';
    }

    // ====== 三、六大通路评分 ======
    if (data.pathwayScores) {
        wordHTML += '<h2>三、六大代谢通路评分</h2>';
        wordHTML += '<table><tr><th>代谢通路</th><th>评分</th><th>等级</th><th>进度</th></tr>';
        Object.entries(data.pathwayScores).forEach(function(entry) {
            var key = entry[0], score = entry[1];
            var lvl = score < 30 ? '良好' : score < 60 ? '注意' : '关注';
            var c = score < 30 ? '#10b981' : score < 60 ? '#f59e0b' : '#ef4444';
            var bar = '';
            for (var i = 0; i < 10; i++) {
                bar += (i < Math.min(Math.ceil(score / 10), 10)) ? '\u2588' : '\u2591';
            }
            wordHTML += '<tr><td>' + (pathwayCN[key] || key) + '</td><td style="font-weight:bold;color:' + c + ';">' + score.toFixed(0) + '分</td><td style="color:' + c + ';">' + lvl + '</td><td style="font-family:monospace;color:' + c + ';">' + bar + '</td></tr>';
        });
        wordHTML += '</table>';
    }

    // ====== 四、维度风险评分 ======
    if (data.riskScores && Object.keys(data.riskScores).length > 0) {
        wordHTML += '<h2>四、维度风险评分</h2>';
        wordHTML += '<table><tr><th>维度</th><th>评分</th><th>风险等级</th></tr>';
        Object.entries(data.riskScores).forEach(function(entry) {
            var key = entry[0], value = entry[1];
            var lvl = value < 30 ? '良好' : value < 60 ? '留意' : '关注';
            var c = value < 30 ? '#10b981' : value < 60 ? '#f59e0b' : '#ef4444';
            wordHTML += '<tr><td>' + (dimNames[key] || key) + '</td><td style="font-weight:bold;color:' + c + ';">' + value.toFixed(0) + '</td><td style="color:' + c + ';">' + lvl + '</td></tr>';
        });
        wordHTML += '</table>';
    }

    // ====== 五、代谢物匹配详情 ======
    if (data.matchResults && data.matchResults.length > 0) {
        wordHTML += '<h2>五、代谢物匹配详情</h2>';
        
        if (data.isConcentrationMode) {
            // 浓度模式表格
            wordHTML += '<table><tr><th>代谢物名称</th><th>浓度值</th><th>参考范围</th><th>状态</th><th>代谢通路</th><th>生物学意义</th></tr>';
            data.matchResults.forEach(function(m, idx) {
                var sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
                var sText = statusCN[m.status] || '待确认';
                var refText = '--';
                if (m.refMin !== undefined && m.refMax !== undefined) {
                    refText = m.refMin + ' ~ ' + m.refMax + ' ' + (m.unit || 'μmol/L');
                }
                var rowBg = idx % 2 === 0 ? '' : 'background-color:#f8fafc;';
                wordHTML += '<tr style="' + rowBg + '">' +
                    '<td style="font-weight:bold;">' + m.name + '</td>' +
                    '<td style="text-align:center;">' + m.concentration + ' ' + (m.unit || 'μmol/L') + '</td>' +
                    '<td style="text-align:center;">' + refText + '</td>' +
                    '<td style="text-align:center;font-weight:bold;color:' + sColor + ';">' + sText + '</td>' +
                    '<td>' + (m.pathway || '') + '</td>' +
                    '<td style="font-size:8pt;">' + (m.significance || '-') + '</td>' +
                '</tr>';
            });
            wordHTML += '</table>';
        } else {
            // 指纹模式表格
            wordHTML += '<table><tr><th>代谢物名称</th><th>观测m/z</th><th>参考m/z</th><th>偏差(Da)</th><th>HMDB</th><th>离子模式</th><th>代谢通路</th><th>生物学意义</th></tr>';
            data.matchResults.forEach(function(m, idx) {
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
    if (data.matchResults && data.matchResults.length > 0) {
        var pathwayGroups = {};
        data.matchResults.forEach(function(m) {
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
                var sColor = '#10b981';
                var sText = '正常';
                var dataStr = '';
                if (data.isConcentrationMode) {
                    sColor = m.status === 'normal' ? '#10b981' : m.status === 'low' ? '#3b82f6' : m.status === 'high' ? '#ef4444' : '#94a3b8';
                    sText = statusCN[m.status] || '待确认';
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

    // ====== 七、健康预测 ======
    wordHTML += '<div class="page-break"></div>';
    wordHTML += '<h2>七、健康趋势预测</h2>';
    
    wordHTML += '<table><tr><th>时间点</th><th>风险评分</th><th>说明</th></tr>';
    wordHTML += '<tr><td>当前状态</td><td style="font-weight:bold;color:#1a2980;">' + data.overallRisk.toFixed(1) + '分</td><td>综合风险评分</td></tr>';
    wordHTML += '<tr><td>6个月后(不干预)</td><td style="font-weight:bold;color:' + (data.overallRisk*1.1 < 30 ? '#10b981' : data.overallRisk*1.1 < 60 ? '#f59e0b' : '#ef4444') + ';">' + (data.overallRisk * 1.1).toFixed(1) + '分</td><td>如不调整生活方式</td></tr>';
    wordHTML += '<tr><td>1年后(不干预)</td><td style="font-weight:bold;color:' + (data.overallRisk*1.2 < 30 ? '#10b981' : data.overallRisk*1.2 < 60 ? '#f59e0b' : '#ef4444') + ';">' + (data.overallRisk * 1.2).toFixed(1) + '分</td><td>如持续不调整</td></tr>';
    wordHTML += '<tr><td>1年后(积极干预)</td><td style="font-weight:bold;color:#10b981;">' + Math.max(10, (data.overallRisk * 0.8).toFixed(1)) + '分</td><td>如积极调整生活方式</td></tr>';
    wordHTML += '</table>';

    if (data.predictions && data.predictions.length > 0) {
        wordHTML += '<h3>风险预测详情</h3>';
        data.predictions.forEach(function(p) {
            var pColor = p.type === 'warning' ? '#ef4444' : p.type === 'caution' ? '#f59e0b' : '#10b981';
            wordHTML += '<div style="border-left:4px solid ' + pColor + ';padding:8pt 12pt;margin-bottom:8pt;background:#f8fafc;">';
            wordHTML += '<b style="color:' + pColor + ';">' + (p.title || '') + '</b>';
            wordHTML += '<p style="margin:4pt 0 0 0;color:#475569;">' + (p.content || '') + '</p>';
            wordHTML += '</div>';
        });
    }

    // ====== 八、健康建议 ======
    wordHTML += '<h2>八、健康建议</h2>';
    
    if (data.recommendations && data.recommendations.length > 0) {
        wordHTML += '<ol>';
        data.recommendations.forEach(function(r) {
            wordHTML += '<li><strong>' + (r.title || '建议') + '：</strong>' + (r.content || '') + '</li>';
        });
        wordHTML += '</ol>';
    } else {
        wordHTML += '<ol>';
        wordHTML += '<li><strong>饮食管理：</strong>建议保持均衡饮食，增加蔬菜、水果和全谷物摄入，减少高脂肪、高糖和高盐食物。根据检测结果重点关注营养素平衡。</li>';
        wordHTML += '<li><strong>运动锻炼：</strong>建议每周进行至少150分钟的中等强度有氧运动，如快走、游泳、骑自行车等，并结合2-3次力量训练。</li>';
        wordHTML += '<li><strong>作息规律：</strong>保证每天7-8小时充足睡眠，避免熬夜，建立规律的作息时间表。</li>';
        wordHTML += '<li><strong>压力管理：</strong>建议通过冥想、深呼吸、瑜伽等方式管理日常压力，保持心理健康。</li>';
        wordHTML += '<li><strong>定期复查：</strong>建议每3-6个月进行一次代谢指标复查，及时了解身体状况变化。如有异常症状请及时就医。</li>';
        wordHTML += '</ol>';
    }

    // ====== 页脚 ======
    wordHTML += '<div class="footer">';
    wordHTML += '<p style="font-weight:bold;">MetaScan 智能代谢健康管理平台</p>';
    wordHTML += '<p>本报告由MetaScan系统自动生成，仅供参考，不作为临床诊断依据。</p>';
    wordHTML += '<p>如有任何健康问题，请咨询专业医生。</p>';
    wordHTML += '<p>报告生成时间: ' + new Date().toLocaleString('zh-CN') + '</p>';
    wordHTML += '</div>';

    wordHTML += '</body></html>';

    var blob = new Blob([wordHTML], { type: 'application/msword;charset=utf-8' });
    downloadBlob(blob, 'MetaScan健康报告_' + new Date().toISOString().split('T')[0] + '.doc');

    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('Word报告导出成功', '可下载后用Microsoft Word打开编辑');
}

export function exportReportAsExcel() {
    if (!currentUser) {
        showNotification('请先登录', 'warning');
        return;
    }

    var allData = safeGetItem('metascanData_' + currentUser.username, []);
    if (allData.length === 0) {
        showNotification('暂无检测数据，无法导出', 'warning');
        return;
    }

    var reportData = collectReportData();
    if (!reportData) {
        showNotification('无法获取报告数据', 'error');
        return;
    }

    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('正在生成Excel表格', '结构化数据格式');

    showExportProgress();
    exportViaAPI(reportData, 'excel').then(function(blob) {
        hideExportProgress();
        downloadBlob(blob, 'MetaScan代谢数据_' + new Date().toISOString().split('T')[0] + '.xlsx');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('Excel导出成功', '可用Excel打开编辑分析');
    }).catch(function(err) {
        hideExportProgress();
        console.error('Excel导出失败:', err.message);
        showNotification('Excel导出失败，请确认服务器已启动（localhost:3001）', 'error');
    });
}

export function showExportMenu() {
    var existing = document.getElementById('globalExportMenu');
    if (existing) { existing.remove(); return; }

    var hasData = false;
    if (currentUser) {
        var d = safeGetItem('metascanData_' + currentUser.username, []);
        hasData = d.length > 0;
    }

    var menu = document.createElement('div');
    menu.id = 'globalExportMenu';
    menu.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:white;border-radius:16px;box-shadow:0 8px 40px rgba(0,0,0,0.2);z-index:99999;width:380px;max-width:90vw;overflow:hidden;';

    var headerBg = 'linear-gradient(135deg, #1a2980 0%, #26d0ce 100%)';

    menu.innerHTML = '<div style="background:' + headerBg + ';padding:20px 24px;color:white;">' +
        '<div style="font-size:1.2rem;font-weight:700;">📤 导出报告</div>' +
        '<div style="font-size:0.85rem;opacity:0.85;margin-top:4px;">选择导出格式</div>' +
        '</div>' +
        '<div style="padding:16px 24px 24px;">' +
        (!hasData ? '<div style="text-align:center;padding:20px;color:#999;">暂无检测数据，请先上传检测数据</div>' : '') +
        '<div onclick="exportReportPDF(); closeExportMenu();" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:10px;cursor:pointer;margin-bottom:8px;background:#f0f4ff;transition:all 0.2s;" onmouseover="this.style.background=\'#e0e8f0\'" onmouseout="this.style.background=\'#f0f4ff\'">' +
        '<div style="width:44px;height:44px;background:linear-gradient(135deg,#1a2980,#26d0ce);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0;">📄</div>' +
        '<div style="flex:1;"><div style="font-weight:600;color:#1a2980;font-size:0.95rem;">PDF 文档 (.pdf)</div><div style="font-size:0.8rem;color:#64748b;margin-top:2px;">向量格式，文字可复制搜索，体积小</div></div>' +
        '<div style="color:#1a2980;font-size:1.2rem;">→</div></div>' +
        '<div onclick="exportReportAsWord(); closeExportMenu();" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:10px;cursor:pointer;margin-bottom:8px;background:#f8f9ff;transition:all 0.2s;" onmouseover="this.style.background=\'#eef0ff\'" onmouseout="this.style.background=\'#f8f9ff\'">' +
        '<div style="width:44px;height:44px;background:linear-gradient(135deg,#2b579a,#2171cd);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0;">📝</div>' +
        '<div style="flex:1;"><div style="font-weight:600;color:#2b579a;font-size:0.95rem;">Word 文档 (.doc)</div><div style="font-size:0.8rem;color:#64748b;margin-top:2px;">Microsoft Word兼容，可直接编辑</div></div>' +
        '<div style="color:#2b579a;font-size:1.2rem;">→</div></div>' +
        '<div onclick="exportReportAsExcel(); closeExportMenu();" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:10px;cursor:pointer;margin-bottom:8px;background:#f0fdf4;transition:all 0.2s;" onmouseover="this.style.background=\'#dcfce7\'" onmouseout="this.style.background=\'#f0fdf4\'">' +
        '<div style="width:44px;height:44px;background:linear-gradient(135deg,#217346,#33a854);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.3rem;flex-shrink:0;">📊</div>' +
        '<div style="flex:1;"><div style="font-weight:600;color:#217346;font-size:0.95rem;">Excel 表格 (.xlsx)</div><div style="font-size:0.8rem;color:#64748b;margin-top:2px;">结构化数据，多Sheet，便于分析</div></div>' +
        '<div style="color:#217346;font-size:1.2rem;">→</div></div>' +
        '<button onclick="closeExportMenu()" style="width:100%;padding:10px;border:1px solid #e0e6ed;border-radius:8px;background:white;color:#666;cursor:pointer;font-size:0.9rem;margin-top:4px;">取消</button>' +
        '</div>';

    document.body.appendChild(menu);

    var backdrop = document.createElement('div');
    backdrop.id = 'exportMenuBackdrop';
    backdrop.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.2);z-index:99998;';
    backdrop.onclick = function() { closeExportMenu(); };
    document.body.appendChild(backdrop);
}

export function closeExportMenu() {
    var menu = document.getElementById('globalExportMenu');
    var backdrop = document.getElementById('exportMenuBackdrop');
    if (menu) menu.remove();
    if (backdrop) backdrop.remove();
}

export function saveReportAsPDF() {
    var reportData = collectReportData();
    if (!reportData) { showNotification('未找到报告数据', 'warning'); return; }
    exportReportPDF(reportData, 'MetaScan健康报告_' + new Date().toISOString().split('T')[0]);
}

export function exportComparisonReport() {
    if (!currentUser) {
        showNotification('请先登录', 'warning');
        return;
    }

    var patientData = safeGetItem('metascanData_' + currentUser.username, []);
    if (patientData.length < 2) {
        showNotification('至少需要两次检测数据才能进行对比', 'warning');
        return;
    }

    var latestData = patientData[patientData.length - 1];
    var reportData = collectReportData(latestData);
    if (!reportData) { showNotification('无法获取对比数据', 'error'); return; }
    exportReportPDF(reportData, 'MetaScan历史对比_' + new Date().toISOString().split('T')[0]);
}

export function scrollToSection(section) {
    var el = document.getElementById('report-section-' + section);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var navLinks = document.querySelectorAll('#reportNav a');
        navLinks.forEach(function(a) {
            a.style.background = '#f1f5f9';
            a.style.color = '#475569';
        });
        var targetLink = document.querySelector('#reportNav a[href*="' + section + '"]');
        if (targetLink) {
            targetLink.style.background = 'linear-gradient(135deg, #1a2980, #26d0ce)';
            targetLink.style.color = '#ffffff';
        }
    }
}

export function exportElementToPDF(element, filename) {
    var reportData = collectReportData();
    if (!reportData) {
        fallbackExportElementToPDF(element, filename);
        return;
    }
    exportReportPDF(reportData, filename);
}

export function exportHTMLToPDF(htmlContent, filename) {
    var reportData = collectReportData();
    if (!reportData) {
        fallbackExportHTMLToPDF(htmlContent, filename);
        return;
    }
    exportReportPDF(reportData, filename);
}

export function exportElementToPDFLegacy(element, filename) {
    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        showNotification('PDF导出组件未加载，请刷新页面后重试', 'error');
        return;
    }
    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('正在生成PDF', '请稍候...');

    var clone = element.cloneNode(true);
    var buttons = clone.querySelectorAll('button');
    buttons.forEach(function(b) { b.style.display = 'none'; });

    clone.style.position = 'fixed';
    clone.style.left = '0';
    clone.style.top = '0';
    clone.style.width = '800px';
    clone.style.zIndex = '-9999';
    clone.style.background = '#ffffff';
    clone.style.display = 'block';
    clone.style.visibility = 'visible';
    clone.style.opacity = '1';
    document.body.appendChild(clone);

    html2canvas(clone, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
    }).then(function(canvas) {
        document.body.removeChild(clone);

        var pdfModule = window.jspdf;
        var jsPDF = pdfModule.jsPDF || pdfModule.default || pdfModule;
        var pdf = new jsPDF('p', 'mm', 'a4');

        var pageWidth = 210;
        var pageHeight = 297;
        var imgWidth = pageWidth - 20;
        var imgHeight = (canvas.height * imgWidth) / canvas.width;

        var totalPages = Math.ceil(imgHeight / (pageHeight - 20));
        var margin = 10;

        for (var page = 0; page < totalPages; page++) {
            if (page > 0) pdf.addPage();
            var srcY = page * (canvas.height / totalPages);
            var srcHeight = canvas.height / totalPages;
            var pageCanvas = document.createElement('canvas');
            var scale = (imgWidth * 2) / canvas.width;
            pageCanvas.width = imgWidth * 2;
            pageCanvas.height = srcHeight * scale;
            var ctx = pageCanvas.getContext('2d');
            ctx.drawImage(canvas, 0, srcY, canvas.width, srcHeight, 0, 0, pageCanvas.width, pageCanvas.height);
            var pageImgData = pageCanvas.toDataURL('image/png');
            var pageImgHeight = (pageCanvas.height * imgWidth) / pageCanvas.width;
            pdf.addImage(pageImgData, 'PNG', margin, margin, imgWidth, Math.min(pageImgHeight, pageHeight - margin * 2));
        }

        pdf.save(filename + '.pdf');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('PDF导出成功', filename + '.pdf');
    }).catch(function(error) {
        console.error('PDF导出失败:', error);
        if (document.body.contains(clone)) document.body.removeChild(clone);
        showNotification('PDF导出失败，请重试', 'error');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.error('PDF导出失败', '请重试');
    });
}

export function exportHTMLToPDFLegacy(htmlContent, filename) {
    if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
        showNotification('PDF导出组件未加载，请刷新页面后重试', 'error');
        return;
    }
    if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.info('正在生成PDF', '请稍候...');

    var tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    tempDiv.style.position = 'fixed';
    tempDiv.style.left = '0';
    tempDiv.style.top = '0';
    tempDiv.style.width = '800px';
    tempDiv.style.zIndex = '-9999';
    tempDiv.style.background = '#ffffff';
    tempDiv.style.fontFamily = "'Microsoft YaHei', Arial, sans-serif";
    tempDiv.style.color = '#1e293b';
    tempDiv.style.padding = '20px';
    document.body.appendChild(tempDiv);

    html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
    }).then(function(canvas) {
        document.body.removeChild(tempDiv);
        var pdfModule = window.jspdf;
        var jsPDF = pdfModule.jsPDF || pdfModule.default || pdfModule;
        var pdf = new jsPDF('p', 'mm', 'a4');
        var pageWidth = 210;
        var pageHeight = 297;
        var imgWidth = pageWidth - 20;
        var imgHeight = (canvas.height * imgWidth) / canvas.width;
        var totalPages = Math.ceil(imgHeight / (pageHeight - 20));
        var margin = 10;
        for (var page = 0; page < totalPages; page++) {
            if (page > 0) pdf.addPage();
            var srcY = page * (canvas.height / totalPages);
            var srcHeight = canvas.height / totalPages;
            var pageCanvas = document.createElement('canvas');
            var scale = (imgWidth * 2) / canvas.width;
            pageCanvas.width = imgWidth * 2;
            pageCanvas.height = srcHeight * scale;
            var ctx = pageCanvas.getContext('2d');
            ctx.drawImage(canvas, 0, srcY, canvas.width, srcHeight, 0, 0, pageCanvas.width, pageCanvas.height);
            var pageImgData = pageCanvas.toDataURL('image/png');
            var pageImgHeight = (pageCanvas.height * imgWidth) / pageCanvas.width;
            pdf.addImage(pageImgData, 'PNG', margin, margin, imgWidth, Math.min(pageImgHeight, pageHeight - margin * 2));
        }
        pdf.save(filename + '.pdf');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.success('PDF导出成功', filename + '.pdf');
    }).catch(function(error) {
        console.error('PDF导出失败:', error);
        if (document.body.contains(tempDiv)) document.body.removeChild(tempDiv);
        showNotification('PDF导出失败，请重试', 'error');
        if (typeof FeedbackSystem !== 'undefined') FeedbackSystem.error('PDF导出失败', '请重试');
    });
}

function fallbackExportElementToPDF(element, filename) {
    exportElementToPDFLegacy(element, filename);
}

function fallbackExportHTMLToPDF(htmlContent, filename) {
    exportHTMLToPDFLegacy(htmlContent, filename);
}

export function generateShareLink() {
    if (!currentUser) {
        showNotification('请先登录', 'warning');
        return;
    }

    var allData = safeGetItem('metascanData_' + currentUser.username, []);
    if (allData.length === 0) {
        showNotification('暂无检测数据，无法分享', 'warning');
        return;
    }

    var data = window._currentReportData;
    if (!data || data.overallRisk === undefined) {
        data = allData[allData.length - 1];
    }

    var shareId = generateShareId();
    var sharePassword = generateSharePassword(6);

    var shareEntry = {
        id: shareId,
        password: sharePassword,
        reportData: data,
        username: currentUser.username,
        createdAt: Date.now(),
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
        viewCount: 0,
        maxViews: 10
    };

    var allShares = safeGetItem('metascanShares_' + currentUser.username, []);
    allShares = allShares.filter(function(s) { return Date.now() < s.expiresAt; });
    allShares.push(shareEntry);
    safeSetItem('metascanShares_' + currentUser.username, allShares);

    var shareLink = window.location.origin + window.location.pathname + '?share=' + shareId + '&pwd=' + sharePassword;

    showShareModal(shareLink, sharePassword, shareId);
}

export function generateShareId() {
    var chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    var id = '';
    var array = new Uint8Array(8);
    crypto.getRandomValues(array);
    for (var i = 0; i < 8; i++) {
        id += chars.charAt(array[i] % chars.length);
    }
    return id;
}

export function generateSharePassword(length) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var pwd = '';
    var array = new Uint8Array(length);
    crypto.getRandomValues(array);
    for (var i = 0; i < length; i++) {
        pwd += chars.charAt(array[i] % chars.length);
    }
    return pwd;
}