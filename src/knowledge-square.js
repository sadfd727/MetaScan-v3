// ==================== 知识广场模块 ====================

var KNOWLEDGE_ITEMS = [
    {
        id: 'metabolomics-intro',
        title: '代谢组学概述',
        desc: '了解代谢组学的基本概念、发展历程及其在精准医疗中的应用前景。',
        category: '基础入门',
        type: 'video',
        src: 'https://www.youtube.com/embed/_vNaxBqKxUo?rel=0&modestbranding=1',
        icon: '🎬'
    },
    {
        id: 'carbohydrate-pathway',
        title: '糖代谢通路解读',
        desc: '深入解析糖酵解、三羧酸循环等核心糖代谢通路，理解能量代谢的奥秘。',
        category: '通路解读',
        type: 'article',
        icon: '🍬',
        content: '糖代谢是人体最基础的能量供应系统。葡萄糖通过糖酵解途径分解为丙酮酸，在有氧条件下进入线粒体的三羧酸循环（TCA Cycle），最终产生大量ATP。糖代谢异常可导致糖尿病、代谢综合征等多种疾病。\n\n关键代谢物：葡萄糖、丙酮酸、乳酸、柠檬酸、α-酮戊二酸等。\n\n检测意义：糖代谢相关指标异常是2型糖尿病和代谢综合征的早期预警信号。'
    },
    {
        id: 'lipid-metabolism',
        title: '脂代谢与心血管健康',
        desc: '认识脂肪酸氧化、胆固醇代谢及其与动脉粥样硬化的关系。',
        category: '通路解读',
        type: 'video',
        src: 'https://www.youtube.com/embed/3e6DIAkpyJ0?rel=0&modestbranding=1',
        icon: '🎬'
    },
    {
        id: 'amino-acid',
        title: '氨基酸代谢与肌肉健康',
        desc: '了解蛋白质分解、氨基酸转运及其在肌肉合成与修复中的核心作用。',
        category: '通路解读',
        type: 'article',
        icon: '💪',
        content: '氨基酸是蛋白质的基本组成单位，也是生命活动不可或缺的物质基础。人体内20种氨基酸参与构建了数万种功能蛋白。\n\n必需氨基酸（EAA）如亮氨酸、异亮氨酸、缬氨酸必须从食物中获取，非必需氨基酸可由人体自主合成。\n\n关键代谢物：谷氨酰胺（Gln）、谷氨酸（Glu）、牛磺酸、精氨酸（Arg）、鸟氨酸（Orn）。\n\n牛磺酸对心肌保护、视网膜健康和胆汁酸合成至关重要；谷氨酰胺是肠道黏膜和免疫细胞的主要能量来源。'
    },
    {
        id: 'ketone-bodies',
        title: '酮体代谢与低碳饮食',
        desc: '了解(R)-3-羟基丁酸等酮体的生理意义及低碳生酮饮食的代谢机制。',
        category: '营养代谢',
        type: 'article',
        icon: '🥑',
        content: '酮体（Ketone Bodies）是脂肪酸在肝脏中不完全氧化的产物，主要包括：(R)-3-羟基丁酸、乙酰乙酸和丙酮。\n\n在饥饿、长时间运动或低碳水饮食状态下，肝脏酮体生成增加，为大脑和肌肉提供替代能源。\n\n(R)-3-羟基丁酸不仅是能量底物，还能作为信号分子调控基因表达、炎症反应和氧化应激。\n\n检测意义：酮体水平异常升高（酮症酸中毒）是糖尿病的严重并发症之一；适度升高则反映脂肪代谢活跃。'
    },
    {
        id: 'uric-acid',
        title: '嘌呤代谢与痛风预防',
        desc: '了解尿酸生成途径、高尿酸血症的危害及饮食管理策略。',
        category: '营养代谢',
        type: 'article',
        icon: '🦶',
        content: '尿酸是嘌呤代谢的终产物。嘌呤来自食物（外源性）和体内核酸分解（内源性），通过黄嘌呤氧化酶催化次黄嘌呤和黄嘌呤生成尿酸。\n\n高尿酸血症的定义：男性 >420 μmol/L，女性 >360 μmol/L。\n\n长期高尿酸血症可导致：\n• 痛风性关节炎（尿酸盐结晶沉积关节）\n• 肾结石和尿酸性肾病\n• 增加心血管疾病和代谢综合征风险\n\n管理建议：限制高嘌呤食物（动物内脏、海鲜、啤酒）、增加水分摄入、控制体重。'
    },
    {
        id: 'gut-microbiome',
        title: '肠道菌群与代谢健康',
        desc: '探索肠道微生物如何影响人体代谢，以及短链脂肪酸（SCFA）的生理功能。',
        category: '前沿研究',
        type: 'article',
        icon: '🦠',
        content: '人体肠道寄居着约100万亿个微生物，基因组总量是人类自身基因组的150倍。肠道菌群通过发酵膳食纤维产生短链脂肪酸（SCFAs）：乙酸、丙酸和丁酸。\n\n丁酸（Butyrate）是结肠细胞的主要能量来源，具有抗炎和抗癌作用；丙酸参与肝脏糖异生调节；乙酸参与脂质合成。\n\n菌群失调（Dysbiosis）与肥胖、2型糖尿病、非酒精性脂肪肝（NAFLD）、炎症性肠病（IBD）等多种代谢和免疫疾病密切相关。\n\n饮食干预（如地中海饮食、益生菌/益生元补充）是改善菌群结构的有效手段。'
    },
    {
        id: 'tmao',
        title: 'TMAO：新型心血管风险标志物',
        desc: '了解氧化三甲胺（TMAO）的代谢来源及其在心血管疾病预测中的价值。',
        category: '前沿研究',
        type: 'article',
        icon: '❤️',
        content: '氧化三甲胺（TMAO）是近年来备受关注的新型心血管疾病预测因子。\n\n代谢途径：膳食胆碱/肉碱 → 肠道菌群代谢 → 三甲胺（TMA）→ 肝脏FMO3酶氧化 → TMAO。\n\n高TMAO水平与动脉粥样硬化、心肌梗死、脑卒中和慢性肾病风险显著相关。\n\n影响因素：\n• 红肉摄入量（富含肉碱）\n• 肠道菌群组成\n• 肝肾功能状态\n\n降低TMAO的策略：减少红肉摄入、增加地中海饮食模式、使用益生菌调节菌群、植物性饮食。'
    },
    {
        id: 'exercise-metabolism',
        title: '运动代谢：从有氧到无氧',
        desc: '理解不同运动强度下的能量代谢切换机制及代谢适应。',
        category: '健康管理',
        type: 'article',
        icon: '🏃',
        content: '运动时能量代谢是一个精密的动态调节过程：\n\n低强度有氧运动（<50% VO₂max）：主要依赖脂肪氧化供能\n中等强度（50-70% VO₂max）：脂肪和糖类共同供能\n高强度无氧运动（>80% VO₂max）：主要依赖糖酵解和磷酸肌酸系统\n\n训练适应性变化：\n• 线粒体生物合成增加\n• 毛细血管密度提升\n• 脂肪酸氧化酶活性上调\n• 乳酸清除能力增强\n\n检测代谢物如乳酸、丙酮酸、肉碱等可以评估运动代谢状态和训练效果。'
    },
    {
        id: 'metabolomics-clinic',
        title: '代谢组学在临床诊断中的应用',
        desc: '了解代谢组学技术如何助力疾病早期筛查、精准分型和疗效监测。',
        category: '前沿研究',
        type: 'video',
        src: 'https://www.youtube.com/embed/YcCaErX4khI?rel=0&modestbranding=1',
        icon: '🎬'
    }
];

var knowledgeActiveCategory = '全部';

export function loadKnowledgeContent() {
    var container = document.getElementById('knowledgeContent');
    if (!container) return;

    var categories = ['全部'];
    var catSet = {};
    KNOWLEDGE_ITEMS.forEach(function(item) {
        if (!catSet[item.category]) {
            catSet[item.category] = true;
            categories.push(item.category);
        }
    });

    var filteredItems = knowledgeActiveCategory === '全部'
        ? KNOWLEDGE_ITEMS
        : KNOWLEDGE_ITEMS.filter(function(item) { return item.category === knowledgeActiveCategory; });

    var html = '';
    html += '<div style="max-width:1200px;margin:0 auto;padding:20px;">';

    // 页面标题
    html += '<div class="knowledge-hero reveal-section" style="background:linear-gradient(135deg, #1a2980 0%, #26d0ce 100%);border-radius:20px;padding:36px;margin-bottom:24px;color:#fff;text-align:center;">';
    html += '<h2 style="margin:0 0 8px;font-size:1.8rem;">📚 知识广场</h2>';
    html += '<p style="margin:0;opacity:0.85;font-size:1rem;">探索代谢组学的奥秘，从基础概念到前沿研究，一站式学习平台</p>';
    html += '</div>';

    // 分类筛选标签
    html += '<div class="knowledge-filters" style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:24px;justify-content:center;">';
    categories.forEach(function(cat) {
        var isActive = cat === knowledgeActiveCategory;
        html += '<button class="knowledge-filter-chip' + (isActive ? ' active' : '') + '" ';
        html += 'onclick="window.filterKnowledge(\'' + cat + '\')" ';
        html += 'style="padding:8px 20px;border-radius:24px;border:2px solid ' + (isActive ? '#26d0ce' : '#e2e8f0') + ';';
        html += 'background:' + (isActive ? 'linear-gradient(135deg,#1a2980,#26d0ce)' : '#fff') + ';';
        html += 'color:' + (isActive ? '#fff' : '#475569') + ';font-weight:600;cursor:pointer;font-size:0.9rem;transition:all 0.3s;"';
        html += ' onmouseover="if(!this.classList.contains(\'active\')){this.style.borderColor=\'#26d0ce\';this.style.color=\'#1a2980\'}" ';
        html += ' onmouseout="if(!this.classList.contains(\'active\')){this.style.borderColor=\'#e2e8f0\';this.style.color=\'#475569\'}"';
        html += '>' + cat + '</button>';
    });
    html += '</div>';

    // 视频卡片网格
    html += '<div class="knowledge-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px;">';
    filteredItems.forEach(function(item, index) {
        html += '<div class="knowledge-card reveal-section" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.06);transition:transform 0.3s,box-shadow 0.3s;cursor:pointer;border:1px solid #f1f5f9;" ';
        html += 'onmouseover="this.style.transform=\'translateY(-4px)\';this.style.boxShadow=\'0 12px 32px rgba(0,0,0,0.1)\'" ';
        html += 'onmouseout="this.style.transform=\'translateY(0)\';this.style.boxShadow=\'0 4px 20px rgba(0,0,0,0.06)\'" ';
        html += 'onclick="window.openKnowledgeDetail(\'' + item.id + '\')">';

        // 卡片头部
        if (item.type === 'video') {
            html += '<div style="position:relative;padding-top:56.25%;background:#0f172a;overflow:hidden;">';
            html += '<iframe src="' + item.src + '" style="position:absolute;top:0;left:0;width:100%;height:100%;" ';
            html += 'title="' + item.title + '" frameborder="0" ';
            html += 'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ';
            html += 'allowfullscreen loading="lazy"></iframe>';
            html += '</div>';
        } else {
            html += '<div style="height:180px;background:linear-gradient(135deg,' + getCategoryGradient(item.category) + ');display:flex;align-items:center;justify-content:center;position:relative;">';
            html += '<span style="font-size:3.5rem;">' + item.icon + '</span>';
            html += '<span style="position:absolute;bottom:12px;right:16px;background:rgba(255,255,255,0.3);color:#fff;padding:4px 12px;border-radius:12px;font-size:0.75rem;font-weight:600;">图文</span>';
            html += '</div>';
        }

        // 卡片内容
        html += '<div style="padding:20px;">';
        html += '<span style="display:inline-block;background:linear-gradient(135deg,#f0f4ff,#e8f8f8);color:#1a2980;padding:3px 12px;border-radius:12px;font-size:0.75rem;font-weight:600;margin-bottom:10px;">' + item.category + '</span>';
        html += '<h4 style="margin:0 0 8px;font-size:1.05rem;color:#1e293b;line-height:1.4;">' + item.title + '</h4>';
        html += '<p style="margin:0;font-size:0.85rem;color:#64748b;line-height:1.6;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;">' + item.desc + '</p>';
        html += '</div>';

        html += '</div>';
    });
    html += '</div>';

    html += '</div>';
    container.innerHTML = html;

    // 触发滚动动画
    setTimeout(function() {
        if (typeof window._reObserveScrollReveal === 'function') {
            window._reObserveScrollReveal();
        }
    }, 100);
}

export function filterKnowledge(category) {
    knowledgeActiveCategory = category;
    loadKnowledgeContent();
}

export function openKnowledgeDetail(itemId) {
    var item = KNOWLEDGE_ITEMS.find(function(i) { return i.id === itemId; });
    if (!item) return;

    var overlay = document.createElement('div');
    overlay.className = 'knowledge-detail-overlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;';
    overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };

    var detailCard = document.createElement('div');
    detailCard.style.cssText = 'background:#fff;border-radius:20px;max-width:800px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,0.25);animation:fadeInUp 0.3s ease;';

    var detailHtml = '';
    detailHtml += '<div style="position:sticky;top:0;background:#fff;z-index:1;padding:20px 24px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;">';
    detailHtml += '<div style="display:flex;align-items:center;gap:12px;"><span style="font-size:1.8rem;">' + item.icon + '</span><h3 style="margin:0;font-size:1.3rem;color:#1e293b;">' + item.title + '</h3></div>';
    detailHtml += '<button onclick="this.closest(\'.knowledge-detail-overlay\').remove()" style="width:36px;height:36px;border-radius:50%;border:none;background:#f1f5f9;cursor:pointer;font-size:1.2rem;color:#64748b;display:flex;align-items:center;justify-content:center;transition:all 0.2s;" onmouseover="this.style.background=\'#ef4444\';this.style.color=\'#fff\'" onmouseout="this.style.background=\'#f1f5f9\';this.style.color=\'#64748b\'">✕</button>';
    detailHtml += '</div>';

    if (item.type === 'video') {
        detailHtml += '<div style="padding:0;">';
        detailHtml += '<div style="position:relative;padding-top:56.25%;background:#000;">';
        detailHtml += '<iframe src="' + item.src + '" style="position:absolute;top:0;left:0;width:100%;height:100%;" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
        detailHtml += '</div></div>';
    } else {
        detailHtml += '<div style="padding:24px;font-size:0.95rem;color:#334155;line-height:2;white-space:pre-line;">' + item.content + '</div>';
    }

    detailHtml += '<div style="padding:16px 24px;border-top:1px solid #f1f5f9;display:flex;gap:10px;">';
    detailHtml += '<span style="background:linear-gradient(135deg,#f0f4ff,#e8f8f8);color:#1a2980;padding:4px 14px;border-radius:14px;font-size:0.8rem;font-weight:600;">' + item.category + '</span>';
    detailHtml += '<span style="background:#f8fafc;color:#64748b;padding:4px 14px;border-radius:14px;font-size:0.8rem;">' + (item.type === 'video' ? '视频' : '图文') + '</span>';
    detailHtml += '</div>';

    detailCard.innerHTML = detailHtml;
    overlay.appendChild(detailCard);
    document.body.appendChild(overlay);
}

function getCategoryGradient(cat) {
    var map = {
        '基础入门': '#667eea,#764ba2',
        '通路解读': '#26d0ce,#1a2980',
        '营养代谢': '#f093fb,#f5576c',
        '前沿研究': '#4facfe,#00f2fe',
        '健康管理': '#43e97b,#38f9d7'
    };
    return map[cat] || '#667eea,#764ba2';
}

// ==================== 全局暴露 ====================
window.loadKnowledgeContent = loadKnowledgeContent;
window.filterKnowledge = filterKnowledge;
window.openKnowledgeDetail = openKnowledgeDetail;