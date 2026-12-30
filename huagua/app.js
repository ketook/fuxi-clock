(function () {
  'use strict';

  var Y1 = ['初爻'];
  var Y2 = ['初爻', '二爻'];
  var Y3 = ['初爻', '二爻', '三爻'];
  var Y6 = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  var YAO_NAMES_BY_N = { 1: Y1, 2: Y2, 3: Y3, 6: Y6 };
  var N_BY_TAB = { draw1: 1, draw2: 2, draw3: 3 };
  var STORE1 = 'fuxi-liangyi-done-v1';
  var STORE2 = 'fuxi-sixiang-done-v1';
  var STORE3 = 'fuxi-trigram-done-v1';
  var STORE6 = 'fuxi-gua-done-v1';
  // 六爻各标签页各用一份画卦记录（存键与数组均按页分开，互不同步）
  var TAB6 = ['draw6', 'qiji', 'zhiri', 'bixia', 'fangyuan', 'fuxizhong', 'xudong'];
  function done6Store(tab) { return 'fuxi-gua-done-' + tab + '-v2'; }

  // 标签次序依全书展开：两仪（三章一）→ 四象（四章五）→ 八卦（四章四）→ 六十四卦（三章四五，含图5-11 方图）
  // → 七集六阶（图3-5）→ 伏羲卦序爻动全貌（三章六）→ 分卦值日（图3-8）→ 十二辟卦（图4-5/4-6）
  // → 太阴历值日（四章二、四、五节：354／384 爻日推演）→ 正二进制方圆图（图5-13）→ 伏羲钟（图6-2）。原「8×8矩阵」与「六十四卦」功能完全重复，已并入六十四卦页。
  var TABS = [
    { id: 'solar', label: '太阳系运行' },
    { id: 'draw1', label: '两仪（1爻卦）' },
    { id: 'draw2', label: '四象（2爻卦）' },
    { id: 'draw3', label: '八卦（3爻卦）' },
    { id: 'draw6', label: '六十四卦（6爻卦）' },
    { id: 'qiji', label: '七集六阶' },
    { id: 'xudong', label: '伏羲卦序' },
    { id: 'zhiri', label: '分卦值日' },
    { id: 'bixia', label: '十二辟卦' },
    { id: 'taiyin', label: '太阴历值日' },
    { id: 'fangyuan', label: '正二进制方圆图' },
    { id: 'fuxizhong', label: '伏羲钟' }
  ];

  // 向心八卦方位：angle 从正北顺时针（对应 SVG rotate 角度，正北在圆顶部）
  // 先天（伏羲·八节卦）：坤北0 震东北45 离东90 兑东南135 乾南180 巽西南225 坎西270 艮西北315
  var BAGUA_XIANTIAN = [
    { id: '000', dir: '北', angle: 0, jie: '冬至' },
    { id: '100', dir: '东北', angle: 45, jie: '立春' },
    { id: '101', dir: '东', angle: 90, jie: '春分' },
    { id: '110', dir: '东南', angle: 135, jie: '立夏' },
    { id: '111', dir: '南', angle: 180, jie: '夏至' },
    { id: '011', dir: '西南', angle: 225, jie: '立秋' },
    { id: '010', dir: '西', angle: 270, jie: '秋分' },
    { id: '001', dir: '西北', angle: 315, jie: '立冬' }
  ];
  // 后天（《连山》归藏）：坎北0 艮东北45 震东90 巽东南135 离南180 坤西南225 兑西270 乾西北315
  var BAGUA_HOUTIAN = [
    { id: '010', dir: '北', angle: 0 },
    { id: '001', dir: '东北', angle: 45 },
    { id: '100', dir: '东', angle: 90 },
    { id: '011', dir: '东南', angle: 135 },
    { id: '101', dir: '南', angle: 180 },
    { id: '000', dir: '西南', angle: 225 },
    { id: '110', dir: '西', angle: 270 },
    { id: '111', dir: '西北', angle: 315 }
  ];

  // 通用画卦规则：延时成卦 + 本页卦图联动 + 点击已画好的卦取消显示重画
  var DRAW_RULE = '六爻填满后<b>稍候一秒方落图</b>，期间可继续改爻，确保画出的是自己要的卦；' +
    '落图后该卦在本页各图中变色显示，<b>点击已变色的卦位可取消显示，并可在画卦区重新画卦</b>；未变色的卦位点击则填入本页画卦区。本页画卦独立，与其它标签页互不同步。';
  var LOW_RULE = '自下而上点击各爻，<b>填满后稍候一秒方落图</b>，期间可继续改爻；落图后该卦在本页练习图中显示，' +
    '<b>点击已显示的卦位可取消显示、重新画卦</b>，未显示的卦位点击则填入本页画卦区。每页独立、不跳转。';

  var VIEW = {
    solar: {
      title: '日地月运行演示',
      note: '地—日—月基础运行演示：地球沿黄道椭圆公转，太阳位于靠近冬至侧的焦点（偏心率 e≈0.0167），地轴以 23.44° 倾角保持不变，月球绕地球运行并呈现盈亏。页面默认停在当前日期对应的节气位置；调高运行速度（>1×）或点「播放演示」后开始快速演示。可分别开关黄道面、地轴倾角与月球轨道。数值取现代天文学常数，天体大小与轨道间距为示意。主图内圈为二十四节气、外圈为十二辟卦值月（子坤正对冬至、卯泰春分、午乾夏至、酉否秋分），十二辟卦六爻阴阳消长即一岁寒暑消息；卦象统一浅墨底色，当前地支月所属辟卦的卦名随节气色突出。逐日值日另见「分卦值日」「太阴历值日」「伏羲钟」等页。更宏观的尺度上，太阳还带着太阳系绕银心公转并垂直穿越银盘上下振荡——详见页末说明。页末另有「给外行看：一张图读懂历法难题」，用一张图讲清阳历年与阴历年无法对齐、如何靠观测定参数与十九年七闰得出准确历法。'
    },
    draw1: {
      title: '两仪 · 1爻卦',
      note: '张远山《伏羲之道》第三章「伏羲画卦，一画开天」：立圭测影，以一画分阴阳，阳爻「—」为主动爻之「芒」（太阳光芒、北归、阳仪32卦值上半年太阳历），阴爻「— —」为被动爻之「芴」（圭影伸缩、南藏、阴仪32卦值下半年太阳历）。书中又分判「无极恒道」（宣夜说·宇宙总体·无有天极·历法不可知）与「太一常道」（浑天说·太阳系局部·太极图与六十四卦所揭示的历法之道）。' + LOW_RULE
    },
    draw2: {
      title: '四象 · 2爻卦',
      note: '「两仪生四象」。《伏羲之道》第四章第五节「太阴历表象图：“一年四象”分卦值季」以二爻四象配一年四时与四正节气：太阴（冬·冬至·北·玄武墨）、少阳（春·春分·东·青龙青）、太阳（夏·夏至·南·朱雀朱）、少阴（秋·秋分·西·白虎白），与页首四象四色一脉相承。四象之上各加一爻，即生八卦。' + LOW_RULE
    },
    draw3: { title: '八卦 · 3爻卦', note: '自下而上点击三爻成卦。八卦图按《伏羲之道》向心排布复原（书页207图4-10）；卦解栏收录原书先天八卦分卦值节图的节气、属性、比喻三类取象。' + LOW_RULE },
    draw6: {
      title: '六十四卦 · 6爻卦',
      note: '自下而上点击六爻成卦，成卦后右侧解读栏依次给出：卦象详释四段（原书书页155-167）→ 此卦在伏羲卦序中的位置（伏羲爻动序位、阳仪／阴仪、七集阶位、值日位次与日序区间）→ 本卦值日·逐爻值日表（平年／闰年，依张远山核定值日法）→ 编者按（仅乾、坤两卦）。下方为页内先天方图（8×8，图5-11：行＝下卦、列＝上卦，纵横皆先天序「乾兑离震巽坎艮坤」，卦旁数字为逆二进制 乾7→坤0；正二进制方圆图见「正二进制方圆图」页）。' + DRAW_RULE
    },
    qiji: {
      title: '七集六阶 · 象数两仪山',
      note: '出自《伏羲之道》图3-5（书页137）。六爻卦按阳爻数分七集，卦数依次 1/6/15/20/15/6/1。每集按阳爻自上位向下位排列：阳在上卦者居左标↓（下动·应下半年南藏），阳在下卦者居右标↑（上动·应上半年北归），中央阴阳鱼分隔；上下对称的「无对卦」以 ◌ 标出（书页135）。六爻填满、稍候一秒方落图。成卦后在太阳轨迹区下方一并给出该卦的值日总说明与初爻至上爻的逐爻值日（平年／闰年日序）。'
    },
    xudong: {
      title: '伏羲卦序 · 爻动全貌（64 卦）',
      note: '出自张远山《伏羲之道》第三章第六节「伏羲卦序爻动全貌」（书页169–170）：按伏羲初始卦序（图3-8）逐卦排示爻动——阳仪 32 卦自复一阳至乾六阳（爻动序位 1–32），阴仪 32 卦自姤一阴至坤六阴（33–64），共 64 卦、爻动 64 次（含末卦坤→首卦复循环一次）。原书统计：正常爻动 58 卦（46 卦上动，其中阴仪 3 卦上动跳跃；12 卦进阶）、异常爻动 6 卦（5 卦下动，其中阴仪 2 卦下动跳跃；1 卦六爻翻转＝随→蛊），分列 ↗、→、↘、↓ 四种标记。原书以箭头系于每卦之后，本表则记「变动爻位」——每卦与其前一卦相比阴阳发生变化的爻位（初爻居下），可逐行覆按。右列「值日位次」依分卦值日序（图3-8、表3-1）：原书谓「爻动序位」布卦之后不再使用，四正卦位于外圈，故两序小异——泰 12→16（井之后、困之前）、乾 32→32、否 43→48（损之后、节之前）、坤 64→64。本页亦可画卦：六爻填满稍候一秒落卦，该卦在右栏相应位置点亮；也可直接点表中任意一卦填入画卦区，已点亮者再点即熄灭重画。' + DRAW_RULE
    },
    zhiri: {
      title: '分卦值日 · 天盘图 / 地盘图',
      note: '张远山复原的分卦值日图（图3-8，书页148）：分「顺时针旋转的天盘图」（伏羲初始卦序，复起、剥终，坤正顶）与「逆时针旋转的地盘图」（乾坤易位、乾正顶），原书谓因「天左旋，地右旋」，前者与北半球人类直观相反，后者与直观相同。外环六十四卦切向排六爻，其内为七十二候芒线、二十四节气内圈，中心太极含阴阳鱼眼（地盘为天盘以水平线为轴上下翻折的镜像）；圈外四正坤／乾／泰／否缩为半幅，可点击画卦。外环卦位与圈外四正默认灰度，画卦成卦后才点亮，点击已点亮卦位可取消重画。值日之法：冬至是年终，坤卦上下两个三爻卦各计 1 日（年末二日），复卦初阳是新年第一日；内圈 60 卦 360 爻、1 爻 1 日共 360 日，外圈四正各计 1 日、每季 91 日共 364 日，平年「归余于终」365 日、闰年「归余于中」366 日，子时 23:00–01:00 换日。太阴历 354／384 爻日的值日推演另见「太阴历值日」页。' + DRAW_RULE
    },
    bixia: {
      title: '伏羲十二辟卦',
      note: '按《伏羲之道》图4-5「十二地支分名值月图」（书页188）与图4-6「伏羲十二辟卦功能图」排布两张交互画卦图：子坤正顶、午乾正底、卯泰正东、酉否正西，十二消息卦向心排列、各值一月；中心为 12 扇区 × 6 层阴阳消长螺旋计算尺；图4-6 更向外依次展开七十二候、二十四节气内圈与一周 360 条自圆环向外的芒线，每卦下卦／上卦各主一节气、三爻各主一物候，共二十四节气、七十二物候、三百六十日。张远山谓「辟训开辟」，十二辟卦即开辟太阳北归南藏、圭影南缩北伸的十二分阶，每阶长度不等，并非通行的均匀「十二月卦」；与分卦值日内圈 60 卦「1 爻 1 日」的逐日历法层级不同，其为爻动分阶、兼及天文。' + DRAW_RULE
    },
    taiyin: {
      title: '太阴历值日推演 · 354 / 384 爻日',
      note: '张远山《伏羲之道》第四章第二节「从圆图纹到日月易：日月为易」末（书页183–184）：主图（图3-8.1）既可分卦值日太阳历，也可分卦值日太阴历；太阴历平年 354 日＝59 卦×6 爻＝354 爻/日，闰年 384 日＝64 卦×6 爻＝384 爻/日，「太阴历闰年的总日数，等于伏羲六十四卦的总爻数，并非巧合，因为伏羲六十四卦正是专为阴阳合历创制的历法计算尺」。本页按主图值日卦序（伏羲初始卦序，图3-8 天盘）把 64 卦 384 爻排成逐日线序，配值日推演器（平／闰年、冬至／立春起点、任意日序）、12／13 朔望月大小月表、64 卦 384 爻值日全表与十九年七闰核算；第四章第四节「太阴历换算图」（书页191–193）明定太阴历每十九年始于立春，较太阳历冬至起点移后 45°、3 节气、7.5 卦、45 爻/日，故推演器可切换两种起点。太阳历 365／366 日值日见「分卦值日」「伏羲卦序」两页。大小月交替、立春逐日换算与十九年置闰年次，原书未逐一列明，系依原书规则推演，页内逐处标注。'
    },
    fangyuan: {
      title: '正二进制六十四卦方圆图',
      note: '张远山原创「正二进制六十四卦方圆图」（《伏羲之道》图5-13，书页230）：改邵雍先天圆图为上北下南、左西右东、卦象冲圆心，并据表5-11 互换 28 组 56 卦；阳＝1、阴＝0，坤 000000＝0 至乾 111111＝63。圆图 64 卦向心环绕、方图 8×8 行列皆依正二进制「坤震坎兑艮离巽乾」，上下放置；圆图 64 卦与方图 64 格默认灰度，成卦后点亮，点击已点亮卦位可恢复灰度重画。页末折叠「卦序探索史」列第五章（下编）自孔子至朱熹的卦序探索六节次第，并对照逆二进制（邵雍先天方图）与正二进制（张远山）两种编码。' + DRAW_RULE
    },
    fuxizhong: {
      title: '伏羲钟',
      note: '张远山解密、设计的伏羲钟（图6-2，书页315）：在伏羲初始卦序太极图上增加两项——钟面外圈加十二地支，中心加顺时针旋转的北斗七星为指针，兼秒针、分针、时针、日针、节气针，故兼有天文、历法、钟表三种功能；外环六十四卦依伏羲初始卦序（坤居冬至正上、泰右、乾下、否左），其内为二十四节气与七十二候、分钟与秒刻、二十四小时与十二时辰，中心为北天极拱极星图——北斗七星（朱砂）与北极七星（墨黑）相对，按东经 120° 真实地方恒星时随当前节气时刻旋转；时针分针，顶部「值卦」冠显示当日值日卦与值日爻。逐日值日依张远山核定：冬至当日 23:00 子初前为年终坤上卦、23:00 换日后冬至次日全天为新年第一日复初爻；内圈 60 卦 360 爻 1 爻 1 日，外圈四正各 1 日，平年归余于终 365 日、闰年归余于中 366 日；子时 23:00–01:00、子初换日。' + DRAW_RULE
    }
  };

  var panel = document.getElementById('panel');
  var tabsEl = document.getElementById('tabs');
  var progressText = document.getElementById('progressText');
  var progressFill = document.getElementById('progressFill');
  var footerNote = document.getElementById('footerNote');

  // 每页独立的画卦状态；activeBox 指向当前页画卦控制器
  var state = { tab: TABS[0].id };
  var pageBits = {};
  TABS.forEach(function (t) { pageBits[t.id] = blankBits(N_BY_TAB[t.id] || 6); });
  var activeBox = null;
  var fuxiClockStop = null;
  var done1 = load(STORE1);
  var done2 = load(STORE2);
  var done3 = load(STORE3);
  var DONE_BY_N = { 1: done1, 2: done2, 3: done3 };
  // 六爻各标签页的画卦记录彼此独立：每页一份数组、一份本地存储，页与页之间绝不同步。
  var done6ByTab = {};
  TAB6.forEach(function (t) {
    var arr = load(done6Store(t));
    if (!arr.length && t === 'draw6') arr = load(STORE6); // 旧版共用记录仅迁入「六十四卦」页
    done6ByTab[t] = arr;
  });
  function done6Of(tab) { return done6ByTab[tab] || done6ByTab.draw6; }
  function curDone6() { return done6Of(state.tab); }
  function storeForN(n) { return n === 1 ? STORE1 : n === 2 ? STORE2 : n === 3 ? STORE3 : STORE6; }

  function blankBits(n) { var a = []; for (var i = 0; i < n; i++) a.push(null); return a; }
  function load(key) {
    try {
      var raw = localStorage.getItem(key);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function save(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
  }
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shortName(name) {
    return name.replace(/为[地山水风雷火泽天]/, '').replace(/为[山水风雷火泽天地]/, '');
  }
  function isSymmetric(gua) {
    var b = gua.bits;
    return b[0] === b[5] && b[1] === b[4] && b[2] === b[3];
  }
  function sortByIdAsc(list) {
    return list.slice().sort(function (a, b) { return a.id.localeCompare(b.id); });
  }

  function renderTabs() {
    tabsEl.innerHTML = '';
    TABS.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = t.label;
      btn.className = state.tab === t.id ? 'active' : '';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.tab === t.id ? 'true' : 'false');
      btn.addEventListener('click', function () {
        state.tab = t.id;
        render();
      });
      tabsEl.appendChild(btn);
    });
  }

  function updateProgress() {
    if (state.tab === 'solar') {
      progressText.textContent = '太阳系运行 · 播放 / 暂停 / 调速 / 图层开关';
      progressFill.style.width = '100%';
    } else if (state.tab === 'draw1') {
      progressText.textContent = '已完成 ' + done1.length + ' / 2';
      progressFill.style.width = Math.round(done1.length / 2 * 100) + '%';
    } else if (state.tab === 'draw2') {
      progressText.textContent = '已完成 ' + done2.length + ' / 4';
      progressFill.style.width = Math.round(done2.length / 4 * 100) + '%';
    } else if (state.tab === 'draw3') {
      progressText.textContent = '已完成 ' + done3.length + ' / 8';
      progressFill.style.width = Math.round(done3.length / 8 * 100) + '%';
    } else if (state.tab === 'qiji') {
      var d6q = done6Of('qiji');
      progressText.textContent = '七集六阶 · 已点亮 ' + d6q.length + ' / 64 卦';
      progressFill.style.width = Math.round(d6q.length / 64 * 100) + '%';
    } else if (state.tab === 'draw6') {
      var d6d = done6Of('draw6');
      progressText.textContent = '已完成 ' + d6d.length + ' / 64';
      progressFill.style.width = Math.round(d6d.length / 64 * 100) + '%';
    } else if (state.tab === 'xudong') {
      var d6x = done6Of('xudong');
      progressText.textContent = '伏羲卦序 · 已点亮 ' + d6x.length + ' / 64 卦';
      progressFill.style.width = Math.round(d6x.length / 64 * 100) + '%';
    } else if (state.tab === 'taiyin') {
      progressText.textContent = '太阴历值日 · 平年 354 爻日 ／ 闰年 384 爻日 · 十九年七闰';
      progressFill.style.width = '100%';
    } else {
      var d6c = curDone6();
      progressText.textContent = '本页画卦独立 · 六爻卦进度 ' + d6c.length + ' / 64 卦';
      progressFill.style.width = Math.round(d6c.length / 64 * 100) + '%';
    }
  }

  // ===== 通用画卦控件 =====
  function paintYaoList(container, bits, n, onChange) {
    var names = YAO_NAMES_BY_N[n] || Y6;
    container.innerHTML = '';
    for (var i = n - 1; i >= 0; i--) {
      (function (index) {
        var value = bits[index];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'yao ' + (value === null ? 'empty' : (value === 1 ? 'yang' : 'yin'));
        btn.setAttribute('aria-label', names[index] + '，' + (value === null ? '未填' : (value === 1 ? '阳爻' : '阴爻')) + '，点击切换');
        var label = document.createElement('span');
        label.className = 'yao-label';
        label.textContent = names[index];
        var bar = document.createElement('span');
        bar.className = 'bar';
        if (value === 1) bar.appendChild(document.createElement('i'));
        else if (value === 0) { bar.appendChild(document.createElement('i')); bar.appendChild(document.createElement('i')); }
        btn.appendChild(label);
        btn.appendChild(bar);
        btn.addEventListener('click', function () {
          bits[index] = bits[index] === null ? 1 : (bits[index] === 1 ? 0 : 1);
          onChange();
        });
        container.appendChild(btn);
      })(i);
    }
  }

  function renderReading(readingEl, id, n, tabId) {
    if (!readingEl) return;
    if (!id) {
      readingEl.innerHTML = '<p class="empty-reading">' +
        (tabId === 'bixia'
          ? '画出十二辟卦之一（坤、复、临、泰、大壮、夬、乾、姤、遁、否、观、剥），此处即详列其<b>值月逻辑、所主节气物候与阴阳消息</b>。'
          : (n === 1 ? '点定初爻即成一仪' : '填满 ' + n + ' 爻即成卦') + '，卦象与解读显示于此页。') +
        '</p>';
      return;
    }
    var low = n <= 3 ? LOWER_BY_N[n] : null;
    var obj = low ? low.byId[id] : GUA_BY_ID[id];
    if (tabId === 'bixia') {
      readingEl.innerHTML = bixiaReadingMarkup(id, obj);
      return;
    }
    var labels = low ? low.labels : READING_LABELS;
    var meta, title;
    if (n === 1) {
      title = obj.title;
      meta = '两仪 · ' + obj.polarity + '　·　爻序 ' + id;
    } else if (n === 2) {
      title = obj.name + ' · ' + obj.season;
      meta = '四象 · ' + obj.jie + ' · ' + obj.dir + '　·　四象色：' + obj.colorName + '　·　爻序 ' + id;
    } else if (n === 3) {
      title = obj.name + '卦';
      meta = '先天八节第 ' + obj.jieNo + ' 卦　·　爻序 ' + id + '（自下而上）';
    } else {
      title = obj.name;
      meta = '文王卦序 ' + obj.no + '　·　阳爻 ' + obj.yang + '　·　爻序 ' + id;
    }
    var hasReading = !!(obj.reading && typeof obj.reading === 'object');
    var bodyHtml;
    if (hasReading) {
      bodyHtml = '<div class="reading-detail">';
      for (var i = 0; i < labels.length; i++) {
        bodyHtml += '<section class="reading-item">' +
          '<h3>' + (i + 1) + '. ' + escapeHtml(labels[i]) + '</h3>' +
          '<p>' + escapeHtml(obj.reading[i] || '') + '</p>' +
          '</section>';
      }
      bodyHtml += '</div>';
    } else {
      bodyHtml = '<div class="reading-body placeholder">' +
        (n === 3 ? '【该卦取象解读待补】' : '【该卦解读待补】') + '</div>';
    }
    var sourceHtml = hasReading && obj.source
      ? '<div class="reading-source">出处：' + escapeHtml(obj.source) + '</div>' : '';
    var auxHtml = (n === 6 && tabId && tabId !== 'bixia') ? sixYaoNoteMarkup(obj) : '';
    readingEl.innerHTML =
      '<div class="reading-top"><div class="gua-symbol">' + obj.symbol + '</div><div>' +
        '<p class="gua-title">' + escapeHtml(title) + '</p>' +
        '<p class="gua-meta">' + meta + '</p>' +
      '</div></div>' + bodyHtml + auxHtml + sourceHtml;
  }

  // 绑定一页画卦区。opts: prefix, showReading, delay, onCommit, onChange
  function bindDrawBox(tabId, n, opts) {
    opts = opts || {};
    var prefix = opts.prefix || tabId;
    var bits = pageBits[tabId];
    var listEl = document.getElementById(prefix + 'YaoList');
    var statusEl = document.getElementById(prefix + 'Status');
    var readingEl = opts.showReading ? document.getElementById(prefix + 'Reading') : null;
    var timer = null;

    function cancel() { if (timer !== null) { clearTimeout(timer); timer = null; } }
    function setStatus(text, done) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = 'status' + (done ? ' done' : '');
    }
    function filled() { return bits.filter(function (b) { return b !== null; }).length; }

    function refreshYao() {
      paintYaoList(listEl, bits, n, onChange);
      if (filled() < n) setStatus('已填 ' + filled() + ' / ' + n + ' 爻', false);
    }

    function commit(id) {
      var arr = n === 6 ? done6Of(tabId) : DONE_BY_N[n];
      if (arr.indexOf(id) === -1) { arr.push(id); save(n === 6 ? done6Store(tabId) : storeForN(n), arr); }
      renderReading(readingEl, id, n, tabId);
      if (opts.onCommit) opts.onCommit(id);
      updateProgress();
    }

    function onChange() {
      cancel();
      refreshYao();
      if (opts.onChange) opts.onChange();
      if (filled() < n) {
        setStatus('已填 ' + filled() + ' / ' + n + ' 爻', false);
        renderReading(readingEl, null, n, tabId);
        return;
      }
      var id = bits.join('');
      if (opts.delay) {
        setStatus('已成卦 · 稍候落图', true);
        timer = setTimeout(function () {
          timer = null;
          if (bits.join('') !== id) return;
          setStatus('已成卦', true);
          commit(id);
        }, opts.delay);
      } else {
        setStatus('已成卦', true);
        commit(id);
      }
    }

    function setBits(newBits) {
      cancel();
      for (var i = 0; i < n; i++) bits[i] = newBits[i];
      onChange();
    }
    function clear() {
      cancel();
      for (var i = 0; i < n; i++) bits[i] = null;
      onChange();
    }

    document.getElementById(prefix + 'Reset').addEventListener('click', clear);
    document.getElementById(prefix + 'Random').addEventListener('click', function () {
      var list = n <= 3 ? LOWER_BY_N[n].list : GUA;
      var obj = list[Math.floor(Math.random() * list.length)];
      setBits(obj.bits);
    });

    refreshYao();
    if (filled() === n) {
      setStatus('已成卦', true);
      renderReading(readingEl, bits.join(''), n, tabId);
    } else {
      setStatus('未成卦', false);
      renderReading(readingEl, null, n, tabId);
    }

    return {
      setBits: setBits,
      clear: clear,
      cancel: cancel,
      refreshYao: refreshYao,
      getBits: function () { return bits.slice(); }
    };
  }

  // ===== 画卦模块 HTML（每页顶部共用）=====
  function drawLayoutMarkup(n, prefix) {
    var label = n === 1 ? '画一仪 · 点击初爻分阴阳' : n === 2 ? '画一象 · 自下而上点击二爻' : '画一卦 · 自下而上点击' + n + '爻';
    var rnd = n === 1 ? '随机一仪' : n === 2 ? '随机一象' : '随机一卦';
    return '<div class="draw-layout">' +
      '<section class="board">' +
        '<div class="board-head"><span>' + label + '</span><span class="status" id="' + prefix + 'Status">未成卦</span></div>' +
        '<div class="yao-list" id="' + prefix + 'YaoList"></div>' +
        '<div class="controls">' +
          '<button type="button" id="' + prefix + 'Reset">重置</button>' +
          '<button type="button" id="' + prefix + 'Random">' + rnd + '</button>' +
        '</div>' +
        '<p class="hint">每页画卦独立：填满爻后稍候一秒落图，期间可继续改爻；落图后该卦在本页练习图中显示／变色，点击已显示／变色的卦位可取消显示、重新画卦。</p>' +
      '</section>' +
      '<section class="reading" id="' + prefix + 'Reading" aria-live="polite"></section>' +
    '</div>';
  }

  // ===== 向心八卦圆图（书页207图4-10 张远山原创）=====
  // revealed: null/'all' = 全部显示；数组 = 仅显示这些卦（练习模式，其余留空位）
  function baguaDiagramMarkup(items, title, sub, revealed) {
    var cx = 220, cy = 220, r = 132;
    var all = revealed === 'all' || revealed === null || revealed === undefined;
    function shown(id) { return all || revealed.indexOf(id) !== -1; }
    var s = '<div class="bagua-diagram"><div class="bagua-name">' + escapeHtml(title) + '</div>' +
      '<svg viewBox="0 0 440 440" class="bagua-svg xiangxin" role="img" aria-label="' + escapeHtml(title) + '">' +
      '<circle cx="220" cy="220" r="208" class="bagua-outer"/>' +
      '<circle cx="220" cy="220" r="196" class="bagua-ring2"/>' +
      '<circle cx="220" cy="220" r="72" class="bagua-inner"/>' +
      '<text x="220" y="242" text-anchor="middle" class="bagua-taiji">☯</text>';
    items.forEach(function (it) {
      var t = TRIGRAM_BY_ID[it.id];
      var ang = it.angle;
      var bits = t.bits; // [初,二,三]，初在内、三在外
      var vis = shown(it.id);
      var yTop = cy - r;
      var bars = '';
      for (var lv = 0; lv < 3; lv++) {
        var y = yTop + (2 - lv) * 15 - 15; // 爻线间距放大
        if (!vis) {
          bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="54" height="6" rx="1" class="xb hidden"/>';
        } else if (bits[lv] === 1) {
          bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="54" height="6" rx="1" class="xb yang"/>';
        } else {
          bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="25" height="6" rx="1" class="xb yin"/>' +
                  '<rect x="' + (cx + 2) + '" y="' + (y - 3) + '" width="25" height="6" rx="1" class="xb yin"/>';
        }
      }
      var nameY = yTop - 46;
      var jieY = yTop + 40;
      var counter = 'rotate(' + (-ang) + ' ' + cx + ' ' + nameY + ')';
      var counter2 = 'rotate(' + (-ang) + ' ' + cx + ' ' + jieY + ')';
      s += '<g class="bagua-node xiangxin' + (vis ? ' shown' : ' hidden-node') + '" data-tri="' + it.id + '" tabindex="0" role="button" transform="rotate(' + ang + ' ' + cx + ' ' + cy + ')" aria-label="' + t.name + '卦 ' + it.dir + (vis ? '（已显示，点击取消）' : '（未显示）') + '">' +
        '<rect x="' + (cx - 36) + '" y="' + (yTop - 26) + '" width="72" height="76" rx="6" class="bagua-node-bg"/>' +
        bars +
        '<text x="' + cx + '" y="' + nameY + '" text-anchor="middle" transform="' + counter + '" class="xb-name">' + t.name + '</text>' +
        (it.jie ? '<text x="' + cx + '" y="' + jieY + '" text-anchor="middle" transform="' + counter2 + '" class="xb-jie">' + it.jie + '</text>' : '') +
        '</g>';
    });
    s += '</svg><div class="bagua-sub">' + escapeHtml(sub) + '</div></div>';
    return s;
  }

  // ===== 通用 1~2 爻向心练习圆图（两仪图、四象图）=====
  // 与八卦图同构：上北下南、左西右东；练习模式 revealed 为已画出的 id 数组。
  function lowDiagramMarkup(opts) {
    var cx = 220, cy = 220, r = 132;
    var all = opts.revealed === 'all' || opts.revealed === null || opts.revealed === undefined;
    function shown(id) { return all || opts.revealed.indexOf(id) !== -1; }
    var n = opts.n;
    var s = '<div class="bagua-diagram"><div class="bagua-name">' + escapeHtml(opts.title) + '</div>' +
      '<svg viewBox="0 0 440 440" class="bagua-svg xiangxin" role="img" aria-label="' + escapeHtml(opts.title) + '">' +
      '<circle cx="220" cy="220" r="208" class="bagua-outer"/>' +
      '<circle cx="220" cy="220" r="196" class="bagua-ring2"/>' +
      '<circle cx="220" cy="220" r="' + (opts.innerR || 72) + '" class="bagua-inner"/>' +
      '<text x="220" y="' + (220 + (opts.taijiFs || 58) * 0.36).toFixed(1) + '" text-anchor="middle" class="bagua-taiji" style="font-size:' + (opts.taijiFs || 58) + 'px">☯</text>';
    opts.items.forEach(function (it) {
      var obj = opts.byId[it.id], ang = it.angle, vis = shown(it.id);
      var yTop = cy - r, bars = '';
      for (var lv = 0; lv < n; lv++) {
        var y = yTop + (n - 1 - 2 * lv) * 7.5; // 初爻在内（下）、上爻在外（上）
        if (!vis) bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="54" height="6" rx="1" class="xb hidden"/>';
        else if (obj.bits[lv] === 1) bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="54" height="6" rx="1" class="xb yang"/>';
        else bars += '<rect x="' + (cx - 27) + '" y="' + (y - 3) + '" width="25" height="6" rx="1" class="xb yin"/>' +
          '<rect x="' + (cx + 2) + '" y="' + (y - 3) + '" width="25" height="6" rx="1" class="xb yin"/>';
      }
      var nameY = yTop + (opts.nameOffset === undefined ? -46 : opts.nameOffset);
      var jieY = yTop + (opts.labelOffset === undefined ? 40 : opts.labelOffset);
      var counter = 'rotate(' + (-ang) + ' ' + cx + ' ' + nameY + ')';
      var counter2 = 'rotate(' + (-ang) + ' ' + cx + ' ' + jieY + ')';
      s += '<g class="bagua-node xiangxin' + (vis ? ' shown' : ' hidden-node') + '" ' + opts.attr + '="' + it.id +
        '" tabindex="0" role="button" transform="rotate(' + ang + ' ' + cx + ' ' + cy + ')" aria-label="' +
        escapeHtml(it.name || obj.name) + (vis ? '（已显示，点击取消）' : '（未显示）') + '">' +
        '<rect x="' + (cx - 36) + '" y="' + (yTop - 26) + '" width="72" height="76" rx="6" class="bagua-node-bg"/>' +
        bars +
        '<text x="' + cx + '" y="' + nameY + '" text-anchor="middle" transform="' + counter + '" class="xb-name"' +
        (it.nameColor ? ' style="fill:' + it.nameColor + '"' : '') + '>' + escapeHtml(it.name || obj.name) + '</text>' +
        (it.label ? '<text x="' + cx + '" y="' + jieY + '" text-anchor="middle" transform="' + counter2 + '" class="xb-jie">' + escapeHtml(it.label) + '</text>' : '') +
        '</g>';
    });
    s += '</svg><div class="bagua-sub">' + escapeHtml(opts.sub) + '</div></div>';
    return s;
  }

  function liangyiDiagramMarkup(revealed) {
    return lowDiagramMarkup({
      attr: 'data-liangyi', n: 1, revealed: revealed, byId: LIANGYI_BY_ID,
      title: '两仪图 · 一画开天（向心）',
      sub: '上北（冬至位）阴仪「⚋」为芴·圭影·阴仪32卦；下南（夏至位）阳仪「⚊」为芒·太阳·阳仪32卦。默认不显示，画出即显示，点击已显示可取消。',
      items: [
        { id: '0', angle: 0, name: '阴仪', label: '北 · 冬至 · 芴', nameColor: 'var(--xuanwu-mo)' },
        { id: '1', angle: 180, name: '阳仪', label: '南 · 夏至 · 芒', nameColor: 'var(--zhuque-zhu)' }
      ]
    });
  }

  function sixiangDiagramMarkup(revealed) {
    return lowDiagramMarkup({
      attr: 'data-sixiang', n: 2, revealed: revealed, byId: SIXIANG_BY_ID,
      innerR: 56, taijiFs: 44, // 四象节点少，内圆略收，使节气标签落在内圆与卦象之间、不与名相撞
      title: '一年四象分卦值季图 · 向心',
      sub: '上北太阴（冬·冬至）、右东少阳（春·春分）、下南太阳（夏·夏至）、左西少阴（秋·秋分）。二爻向心：初爻在内、二爻在外；点击已显示可取消重画。',
      items: [
        { id: '00', angle: 0, name: '太阴', label: '北 · 冬至 · 冬', nameColor: 'var(--xuanwu-mo)' },
        { id: '01', angle: 90, name: '少阳', label: '东 · 春分 · 春', nameColor: 'var(--qinglong-qing)' },
        { id: '11', angle: 180, name: '太阳', label: '南 · 夏至 · 夏', nameColor: 'var(--zhuque-zhu)' },
        { id: '10', angle: 270, name: '少阴', label: '西 · 秋分 · 秋' }
      ]
    });
  }

  // ===== 先天六十四卦圆图序（邵雍/图3-8）=====
  // position 0 = 正顶（南）乾；顺时针每步先天二进制 63→0，position 32 = 正底（北）坤之前
  function xiantianCircleSeq() {
    var seq = [];
    for (var p = 0; p < 64; p++) {
      seq.push((63 - p).toString(2).padStart(6, '0'));
    }
    return seq; // [乾,夬,...,坤]
  }

  // ===== 通用：向心六爻卦圆图 =====
  // opts: {size, guas:[{id,label,sub}], center:'taiji'|'compass'|'dipper', innerRings, reverse, clockwise, dim}
  function circleGuaMarkup(opts) {
    var size = opts.size || 560;
    var cx = size / 2, cy = size / 2;
    var R = size * 0.40;          // 卦符环半径
    var labelR = opts.labelR || (size * 0.465);    // 外圈标签半径
    var guas = opts.guas;
    var n = guas.length;
    // 卦宽随卦数自适应：不超过每卦弧长的一定比例，保证卦与卦之间留出间距
    var arcPerGua = 2 * Math.PI * R / n;
    var barW = Math.max(12, Math.min(size * 0.052, arcPerGua * 0.60));
    var yinGap = opts.yinGap === undefined ? 5 : opts.yinGap; // 阴爻两横中间断口
    var rev = !!opts.reverse;     // 视觉翻转（天盘/地盘、顺/逆时针）
    // 卦线尺寸随图放大，保证大图里卦象、卦名同步变大
    var barH = Math.max(3.4, size * 0.0046);
    var stepY = Math.max(7.5, size * 0.0099);
    var labelFs = opts.labelFs || Math.max(9, size * 0.017);   // 节气/卦名字号随图放大（可覆盖）
    var taijiFs = Math.max(62, size * 0.12);
    // 外圈四卦（乾坤否泰）：图3-8在四个正方位外侧各放一个放大卦象+卦名
    var outerFour = opts.outerFour || null;
    var dizhiRing = opts.dizhiRing || null;   // 外圈十二地支（时辰）环
    var pad = opts.pad === undefined ? (outerFour ? size * 0.21 : 0) : opts.pad; // 外圈四卦需要额外边距
    var vb = (-pad) + ' ' + (-pad) + ' ' + (size + 2 * pad) + ' ' + (size + 2 * pad);
    var extraCls = (outerFour ? ' cg-large' : '') + (opts.bigLabels ? ' cg-big-label' : '');
    var s = '<svg viewBox="' + vb + '" class="circle-gua-svg' + extraCls + '" role="img" aria-label="' + escapeHtml(opts.title || '卦圆图') + '">';

    // 背景环
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (labelR + 8) + '" class="cg-outer"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (R - 26) + '" class="cg-ring"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (size * 0.17) + '" class="cg-inner"/>';

    // 环形文字通用绘制（时辰/节气），沿圆周向心排布；startDeg 可让某节气正对指定方位
    function ringText(items, radius, fontPx, cls, startDeg, ccw) {
      var out = '';
      var step = 360 / items.length;
      for (var i = 0; i < items.length; i++) {
        var a = (startDeg || 0) + (ccw ? -i : i) * step;
        var r = a * Math.PI / 180;
        var x = cx + radius * Math.sin(r);
        var y = cy - radius * Math.cos(r);
        out += '<text x="' + x + '" y="' + y + '" text-anchor="middle" transform="rotate(' + a + ' ' + x + ' ' + y + ')" class="' + cls + '" font-size="' + fontPx + '">' + escapeHtml(items[i]) + '</text>';
      }
      return out;
    }
    // 外圈十二地支（时辰）环：子居正顶（0°），顺时针
    if (dizhiRing) {
      s += ringText(DIZHI, dizhiRing.r || (size * 0.475), dizhiRing.fontPx || Math.max(11, size * 0.022), 'cg-dizhi', opts.dizhiStartDeg || 0, !!dizhiRing.ccw);
    }
    // 二十四节气环：原书天盘/伏羲钟冬至居子位（7.5°），地盘夏至居顶（7.5°）
    if (opts.jieqiRing) {
      s += ringText(opts.jieqiSeq || JIEQI_DONGZHI, opts.jieqiRing.r || (size * 0.45),
        opts.jieqiRing.fontPx || Math.max(8, size * 0.015), 'cg-jieqi',
        opts.jieqiStartDeg === undefined ? 7.5 : opts.jieqiStartDeg, !!opts.jieqiRing.ccw);
    }

    // 每卦：沿半径方向向心绘制六爻（初爻在内、上爻在外；或按 reverse）
    guas.forEach(function (item, i) {
      var base = (opts.guaStartDeg || 0) + i / n * 360;
      var ang = opts.ccw ? (360 - base) : base;
      var rad = ang * Math.PI / 180;
      var g = GUA_BY_ID[item.id];
      var gx = cx + R * Math.sin(rad);
      var gy = cy - R * Math.cos(rad);
      var rot = 'rotate(' + ang + ' ' + gx + ' ' + gy + ')';
      var bars = '';
      var bits = g.bits; // [初..上]
      // 向心排布：初爻在内（下方）、上爻在外（上方），令文字与卦象同向
      for (var lv = 0; lv < 6; lv++) {
        var yy = gy + (2.5 - lv) * stepY;
        var b = bits[lv]; // 各盘均按正置卦象：初在内、上在外
        if (b === 1) {
          bars += '<rect x="' + (gx - barW / 2) + '" y="' + (yy - barH / 2) + '" width="' + barW + '" height="' + barH + '" rx=".6" class="cgb yang"/>';
        } else {
          var seg = (barW - yinGap) / 2;
          bars += '<rect x="' + (gx - barW / 2) + '" y="' + (yy - barH / 2) + '" width="' + seg + '" height="' + barH + '" rx=".6" class="cgb yin"/>' +
                  '<rect x="' + (gx + barW / 2 - seg) + '" y="' + (yy - barH / 2) + '" width="' + seg + '" height="' + barH + '" rx=".6" class="cgb yin"/>';
        }
      }
      var lit = curDone6().indexOf(item.id) !== -1;
      var lx = cx + labelR * Math.sin(rad);
      var ly = cy - labelR * Math.cos(rad);
      // 标签与卦象同角度（ang）向心旋转：文字上方 = 上爻方向，下方 = 初爻方向
      var labelTransform = 'rotate(' + ang + ' ' + lx + ' ' + ly + ')';
      s += '<g class="cg-gua' + (lit ? ' lit' : '') + '" data-gua="' + item.id + '" tabindex="0" role="button" title="' + g.name + '">' +
        '<circle cx="' + gx + '" cy="' + gy + '" r="' + (barW * 0.75) + '" class="cg-hit"/>' +
        '<g transform="' + rot + '">' + bars + '</g>' +
        (item.label ? '<text x="' + lx + '" y="' + ly + '" text-anchor="middle" transform="' + labelTransform + '" class="cg-label" font-size="' + labelFs + '">' + escapeHtml(item.label) + '</text>' : '') +
        '</g>';
    });

    // 中心：原书太极图（黑/白两仪含鱼眼）
    function taijiSvg(cx0, cy0, r0, rot) {
      var p = 'M ' + cx0 + ',' + (cy0 - r0) + ' A ' + r0 + ',' + r0 + ' 0 0,1 ' + cx0 + ',' + (cy0 + r0) +
        ' A ' + (r0 / 2) + ',' + (r0 / 2) + ' 0 0,1 ' + cx0 + ',' + cy0 +
        ' A ' + (r0 / 2) + ',' + (r0 / 2) + ' 0 0,0 ' + cx0 + ',' + (cy0 - r0) + ' Z';
      return '<g transform="rotate(' + (rot || 0) + ' ' + cx0 + ' ' + cy0 + ')">' +
        '<circle cx="' + cx0 + '" cy="' + cy0 + '" r="' + r0 + '" class="cg-taiji-bg"/>' +
        '<path d="' + p + '" class="cg-taiji-dark"/>' +
        '<circle cx="' + cx0 + '" cy="' + (cy0 - r0 / 2) + '" r="' + (r0 / 8) + '" class="cg-taiji-bg"/>' +
        '<circle cx="' + cx0 + '" cy="' + (cy0 + r0 / 2) + '" r="' + (r0 / 8) + '" class="cg-taiji-dark"/>' +
        '</g>';
    }
    if (opts.center === 'taiji') {
      s += taijiSvg(cx, cy, opts.taijiR || (size * 0.15), opts.taijiRotate || (rev ? 180 : 0));
    } else if (opts.center === 'compass') {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (size * 0.15) + '" class="cg-taiji-bg"/>' +
           '<text x="' + cx + '" y="' + (cy + 8) + '" text-anchor="middle" class="cg-center-char">' + escapeHtml(opts.centerChar || '北') + '</text>';
    } else if (opts.center === 'dipper') {
      var tr = opts.taijiR || (size * 0.28);
      s += taijiSvg(cx, cy, tr, opts.taijiRotate === undefined ? 135 : opts.taijiRotate);
      // 伏羲钟中央北斗七星指针（图6-2）：灰色折柄指针，上白点、下黑点
      var topY = cy - tr * 0.80, midY = cy + tr * 0.06, elbowY = cy + tr * 0.22;
      s += '<path d="M ' + cx + ',' + topY + ' L ' + cx + ',' + midY +
           ' L ' + (cx - tr * 0.20) + ',' + midY + ' L ' + (cx - tr * 0.20) + ',' + elbowY +
           ' L ' + (cx + tr * 0.04) + ',' + elbowY + '" class="cg-dipper-hand"/>' +
           '<circle cx="' + cx + '" cy="' + (cy - tr * 0.48) + '" r="' + (tr * 0.11) + '" class="cg-dipper-white"/>' +
           '<circle cx="' + cx + '" cy="' + (cy + tr * 0.56) + '" r="' + (tr * 0.10) + '" class="cg-dipper-black"/>';
    }

    // 外圈四卦：四个正方位外侧各放一个放大的六爻卦象 + 卦名（图3-8）
    if (outerFour) {
      var ogW = size * 0.055;          // 卦线宽（缩小）
      var ogBarH = Math.max(4, size * 0.009);  // 卦线高（缩小）
      var ogStep = Math.max(9, size * 0.017);  // 爻间距（缩小）
      // 乾坤（上下）离节气环远一些；否泰（左右）稍远一点
      var ogRv = outerFour.rV || size * 0.60;  // 上下卦半径
      var ogRh = outerFour.rH || size * 0.56;  // 左右卦半径
      function outerGua(pos, id) {
        if (!id || !GUA_BY_ID[id]) return '';
        var g = GUA_BY_ID[id];
        var ang = pos === 'top' ? 0 : pos === 'right' ? 90 : pos === 'bottom' ? 180 : 270;
        var rad = ang * Math.PI / 180;
        var ogR = (pos === 'top' || pos === 'bottom') ? ogRv : ogRh;
        var ox = cx + ogR * Math.sin(rad);
        var oy = cy - ogR * Math.cos(rad);
        var b = '';
        for (var lv = 0; lv < 6; lv++) {
          var yy = oy + (2.5 - lv) * ogStep;
          if (g.bits[lv] === 1) {
            b += '<rect x="' + (ox - ogW / 2) + '" y="' + (yy - ogBarH / 2) + '" width="' + ogW + '" height="' + ogBarH + '" rx="1" class="ogb yang"/>';
          } else {
            var seg = (ogW - size * 0.012) / 2;
            b += '<rect x="' + (ox - ogW / 2) + '" y="' + (yy - ogBarH / 2) + '" width="' + seg + '" height="' + ogBarH + '" rx="1" class="ogb yin"/>' +
                 '<rect x="' + (ox + ogW / 2 - seg) + '" y="' + (yy - ogBarH / 2) + '" width="' + seg + '" height="' + ogBarH + '" rx="1" class="ogb yin"/>';
          }
        }
        var nameR = ogR + ogStep * 3.6;
        var nameY = cy - nameR * Math.cos(rad);
        var nameX = cx + nameR * Math.sin(rad);
        var oneName = ({ '000000': '坤', '111111': '乾', '111000': '泰', '000111': '否' })[id] || g.name.charAt(g.name.length - 1); // 外圈四正单字卦名
        return '<g class="outer-gua">' + b +
          '<text x="' + nameX + '" y="' + nameY + '" text-anchor="middle" class="og-name">' + escapeHtml(oneName) + '</text></g>';
      }
      s += outerGua('top', outerFour.top) + outerGua('right', outerFour.right) +
           outerGua('bottom', outerFour.bottom) + outerGua('left', outerFour.left);
    }
    s += '</svg>';
    return s;
  }

  // ===== 先天六十四卦方图 8×8 =====
  function matrix64Markup() {
    var order = TRIGRAM_ORDER;
    var html = '<div class="matrix-scroll"><p class="swipe-hint">左右滑动查看完整 8×8 方图</p><div class="matrix64"><div class="m64-head">下＼上</div>';
    order.forEach(function (uid) {
      var u = TRIGRAM_BY_ID[uid];
      html += '<div class="m64-head"><span class="m64-sym">' + u.symbol + '</span><span>' + u.name + ' ' + parseInt(uid, 2) + '</span></div>';
    });
    order.forEach(function (lid) {
      var l = TRIGRAM_BY_ID[lid];
      html += '<div class="m64-head"><span class="m64-sym">' + l.symbol + '</span><span>' + l.name + ' ' + parseInt(lid, 2) + '</span></div>';
      order.forEach(function (uid) {
        var id = lid + uid;
        var g = GUA_BY_ID[id];
        var done = curDone6().indexOf(id) !== -1;
        html += '<button type="button" class="m64-cell' + (done ? ' done' : '') + '" data-gua="' + id + '" title="' + g.name + ' · 文王序' + g.no + '">' +
          '<span class="m64-gua">' + g.symbol + '</span><span class="m64-name">' + shortName(g.name) + '</span>' +
          '<span class="m64-no">' + g.no + '</span></button>';
      });
    });
    return html + '</div></div>';
  }

  // ===== 太阳轨迹 · 八节卦值二十四节气（七集六阶右半）=====
  function trigramSymbolByName(name) {
    for (var i = 0; i < TRIGRAMS.length; i++) {
      if (TRIGRAMS[i].name === name) return TRIGRAM_BY_ID[TRIGRAMS[i].bits.join('')].symbol;
    }
    return '';
  }
  // currentId: 当前画出的六爻卦 id；乾坤纯卦两块全显，其余按所属仪只显一块，未成卦显提示
  // ===== 成卦后的值日与逐爻值日说明（依张远山老师核定值日算法）=====
  // 内圈60卦360爻，1爻1日；外圈四正（泰/乾/否/坤）按季末、年末计日。
  function guaDutyMarkup(id) {
    var g = GUA_BY_ID[id];
    if (!g) return '';
    var common = [], leap = [];
    // 闰年表比平年表多 1 日（闰年年末坤上卦为第 366 日），须按闰年表长度遍历，否则会漏掉坤卦上卦
    for (var d = 1; d < FUXI_DUTY_LEAP.length; d++) {
      if (d < FUXI_DUTY_COMMON.length && FUXI_DUTY_COMMON[d].no === g.no) common.push(FUXI_DUTY_COMMON[d]);
      if (FUXI_DUTY_LEAP[d].no === g.no) leap.push(FUXI_DUTY_LEAP[d]);
    }
    if (!common.length) return '';
    var inner = common[0].kind === 'inner';
    var head = '<div class="duty-card-head"><b>' + escapeHtml(g.name) + '</b> 值日 · ' +
      (inner ? '内圈 60 卦之一，六爻各计 1 日，共 <b>6 日</b>' :
        (g.no === 2 ? '外圈四正·年末正卦，上下两个三爻卦各计 1 日，共 <b>2 日</b>（平年归余于终）' :
          g.no === 1 ? '外圈四正·夏至正卦，平年整卦计 1 日，闰年「归余于中」上下卦各计 1 日共 2 日' :
            '外圈四正·季末正卦，整卦计 <b>1 日</b>')) + '</div>';
    var rows = '';
    if (inner) {
      for (var b = 0; b < 6; b++) {
        var c = common[b], l = leap[b];
        rows += '<tr><th>' + Y6[b] + '（' + (b + 1) + '爻）</th>' +
          '<td>第 ' + c.day + ' 日（第 ' + c.month + ' 月）</td>' +
          '<td>第 ' + l.day + ' 日（第 ' + l.month + ' 月）</td></tr>';
      }
    } else {
      var seen = {};
      for (var i = 0; i < common.length; i++) {
        var key = common[i].part || 'single';
        if (seen[key]) continue;
        seen[key] = 1;
        var lab = key === 'lower' ? '下卦三爻（' + g.lower + '）' : key === 'upper' ? '上卦三爻（' + g.upper + '）' : '整卦六爻';
        var lc = common[i];
        // 闰年同部位条目优先（坤：下卦 365、上卦 366）；无同部位条目时（乾平年为整卦、闰年拆为上下）取该卦全部闰年日
        var lp = leap.filter(function (x) { return (x.part || 'single') === key; });
        if (!lp.length) lp = leap;
        rows += '<tr><th>' + lab + '</th><td>第 ' + lc.day + ' 日</td><td>第 ' + lp.map(function (x) { return x.day; }).join('、') + ' 日</td></tr>';
      }
    }
    return '<section class="qiji-duty"><h4>本卦值日 · 逐爻值日</h4>' + head +
      '<div class="qiji-duty-wrap"><table class="qiji-duty-table"><thead><tr><th>爻位</th><th>平年（365 日）</th><th>闰年（366 日）</th></tr></thead><tbody>' +
      rows + '</tbody></table></div>' +
      '<p class="qiji-duty-note">依《伏羲之道》分卦值日：内圈 60 卦 360 爻「1 爻 1 日」，四正卦各计 1 日，每季 91 日；平年「归余于终」冬至坤卦上下卦各计 1 日（第 364、365 日），闰年「归余于中」夏至乾卦上下卦各计 1 日（第 182、183 日）。一日始于<b>子初 23:00</b>（换日以子初为界，23:00–01:00 为子时），复卦初阳为新年第一日（冬至）。本卡为太阳历 365／366 日的逐爻值日；太阴历 354／384 爻日的值日推演见「太阴历值日」页。</p>' +
      '</section>';
  }

  function solarIntroMarkup(currentId) {
    var yang = [['震', '立春', '立春·雨水·惊蛰'], ['离', '春分', '春分·清明·谷雨'], ['兑', '立夏', '立夏·小满·芒种'], ['乾', '夏至', '夏至·小暑·大暑']];
    var yin = [['巽', '立秋', '立秋·处暑·白露'], ['坎', '秋分', '秋分·寒露·霜降'], ['艮', '立冬', '立冬·小雪·大雪'], ['坤', '冬至', '冬至·小寒·大寒']];
    function rows(list) {
      return list.map(function (r) {
        return '<div class="solar-row"><span class="solar-sym">' + trigramSymbolByName(r[0]) + '</span>' +
          '<span class="solar-gua">' + r[0] + '</span>' +
          '<span class="solar-jie">' + r[1] + '</span>' +
          '<span class="solar-qi">' + r[2] + '</span></div>';
      }).join('');
    }
    var head = '<div class="solar-intro">' +
      '<div class="solar-title">太阳轨迹 · 八节卦值二十四节气</div>' +
      '<p class="solar-desc">张远山将先天八卦正名为「八节卦」，以八卦分主八节、每节三气，共二十四节气。上半年太阳北归、下半年太阳南藏，与七集六阶左右两仪相应（书页162、192）。画出卦后，按其所属之仪显示对应半年轨迹；乾坤纯卦则两仪并见。</p>';

    if (!currentId) {
      return head + '<div class="solar-empty">请先在左侧画出六爻卦，此处将按该卦所属之仪显示上/下半年太阳轨迹。</div></div>';
    }
    var gua = GUA_BY_ID[currentId];
    var k = gua.yang;
    var body;
    if (k === 0 || k === 6) {
      body = '<div class="solar-half up"><div class="solar-half-head">上半年 · 太阳北归 · 阳气渐长（阳仪 ↑）</div>' + rows(yang) + '</div>' +
             '<div class="solar-half down"><div class="solar-half-head">下半年 · 太阳南藏 · 阴气渐长（阴仪 ↓）</div>' + rows(yin) + '</div>';
    } else {
      var list = sortByIdAsc(GUA.filter(function (g) { return g.yang === k; }));
      var idx = list.findIndex(function (g) { return g.id === currentId; });
      var half = Math.ceil(list.length / 2);
      if (idx < half) {
        body = '<div class="solar-half down active"><div class="solar-half-head">下半年 · 太阳南藏 · 阴气渐长（阴仪 ↓）· 本卦属此仪</div>' + rows(yin) + '</div>';
      } else {
        body = '<div class="solar-half up active"><div class="solar-half-head">上半年 · 太阳北归 · 阳气渐长（阳仪 ↑）· 本卦属此仪</div>' + rows(yang) + '</div>';
      }
    }
    return head + body + guaDutyMarkup(currentId) + '</div>';
  }

  // ===== 七集六阶 · 象数两仪山（图3-5）=====
  function renderQiji() {
    var v = VIEW.qiji;
    panel.innerHTML =
      '<div class="view-panel qiji-page">' +
        '<h2>' + v.title + '</h2>' +
        '<p class="view-note">' + v.note + '</p>' +
        '<div class="qiji-stage">' +
          '<div class="qiji-top">' +
            '<section class="qiji-draw">' +
              '<div class="qiji-draw-head"><span>画一卦 · 自下而上点击六爻</span>' +
                '<span class="status" id="qijiStatus">未成卦</span></div>' +
              '<div class="yao-list" id="qijiYaoList"></div>' +
              '<div class="controls">' +
                '<button type="button" id="qijiReset">重置</button>' +
                '<button type="button" id="qijiRandom">随机一卦</button>' +
              '</div>' +
              '<p class="hint">六爻填满后稍候一秒方在图中落卦；期间继续改爻则取消。点亮的卦位可点击熄灭重画。</p>' +
            '</section>' +
            '<section class="qiji-solar" id="qijiSolar">' + solarIntroMarkup(null) + '</section>' +
          '</div>' +
          '<section class="qiji-figure">' +
            '<p class="swipe-hint">左右滑动查看完整七集六阶图</p>' +
            '<div class="qiji-flanks"><span class="flank down">↓ 阴仪 · 阳爻下动 · 下半年南藏</span>' +
            '<span class="flank up">上半年北归 · 阳爻上动 · 阳仪 ↑</span></div>' +
            '<div class="qiji-mountain" id="qijiMountain"></div>' +
          '</section>' +
        '</div>' +
      '</div>';

    var mountain = document.getElementById('qijiMountain');
    var solarEl = document.getElementById('qijiSolar');

    function refreshSolar() {
      var b = activeBox ? activeBox.getBits() : pageBits.qiji;
      var filled = b.every(function (x) { return x !== null; });
      solarEl.innerHTML = solarIntroMarkup(filled ? b.join('') : null);
    }

    function refreshFigure() {
      var b = activeBox ? activeBox.getBits() : pageBits.qiji;
      var currentId = b.every(function (x) { return x !== null; }) && done6Of('qiji').indexOf(b.join('')) !== -1 ? b.join('') : null;
      mountain.innerHTML = '';
      for (var k = 0; k <= 6; k++) {
        var list = sortByIdAsc(GUA.filter(function (g) { return g.yang === k; }));
        var row = document.createElement('div');
        row.className = 'qiji-row';
        var lab = document.createElement('span');
        lab.className = 'qiji-rowlabel';
        lab.textContent = k === 0 ? '坤 · 0阳' : (k === 6 ? '乾 · 6阳' : k + '阳 · ' + list.length);
        row.appendChild(lab);
        var cells = document.createElement('div');
        cells.className = 'qiji-cells';
        if (k === 0 || k === 6) {
          cells.appendChild(makeCell(list[0], currentId));
        } else {
          var half = Math.ceil(list.length / 2);
          var lwrap = document.createElement('span');
          lwrap.className = 'qiji-side left';
          list.slice(0, half).forEach(function (g) { lwrap.appendChild(makeCell(g, currentId)); });
          var taiji = document.createElement('span');
          taiji.className = 'qiji-taiji';
          taiji.textContent = '☯';
          var rwrap = document.createElement('span');
          rwrap.className = 'qiji-side right';
          list.slice(half).forEach(function (g) { rwrap.appendChild(makeCell(g, currentId)); });
          cells.appendChild(lwrap);
          cells.appendChild(taiji);
          cells.appendChild(rwrap);
        }
        row.appendChild(cells);
        mountain.appendChild(row);
      }
    }

    function makeCell(gua, currentId) {
      var lit = done6Of('qiji').indexOf(gua.id) !== -1;
      var isCurrent = currentId === gua.id;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'qiji-cell' + (lit ? ' lit' : ' blank') + (isCurrent ? ' current' : '');
      b.title = gua.name + ' · 文王序' + gua.no + (lit ? ' · 点击熄灭，可重新画' : '（未画出）');
      if (lit) {
        var sym = document.createElement('span');
        sym.className = 'qiji-sym';
        sym.textContent = gua.symbol;
        var nm = document.createElement('span');
        nm.className = 'qiji-name';
        nm.textContent = shortName(gua.name) + (isSymmetric(gua) ? '◌' : '');
        b.appendChild(sym);
        b.appendChild(nm);
      } else {
        var dot = document.createElement('span');
        dot.className = 'qiji-blank';
        dot.textContent = '·';
        b.appendChild(dot);
      }
      b.addEventListener('click', function () {
        var qd = done6Of('qiji');
        var idx = qd.indexOf(gua.id);
        if (idx !== -1) {
          if (activeBox && activeBox.getBits().join('') === gua.id) activeBox.clear();
          qd.splice(idx, 1);
          save(done6Store('qiji'), qd);
          refreshAll();
          updateProgress();
        }
      });
      return b;
    }

    function refreshAll() { refreshFigure(); refreshSolar(); }

    activeBox = bindDrawBox('qiji', 6, {
      prefix: 'qiji', showReading: false, delay: 1000,
      onCommit: refreshAll,
      onChange: refreshAll
    });
    refreshAll();
  }

  // ===== 各页特有卦图 =====
  function bixiaMarkup() {
    var nos = [24, 19, 11, 34, 43, 1, 44, 33, 12, 20, 23, 2];
    var labels = ['复', '临', '泰', '大壮', '夬', '乾', '姤', '遁', '否', '观', '剥', '坤'];
    var phases = ['阳息·一阳', '阳息·二阳', '阳息·三阳', '阳息·四阳', '阳息·五阳', '阳息·六阳',
      '阴消·一阴', '阴消·二阴', '阴消·三阴', '阴消·四阴', '阴消·五阴', '阴消·六阴'];
    var html = '<div class="bixia-grid">';
    for (var i = 0; i < nos.length; i++) {
      var g = GUA.find(function (x) { return x.no === nos[i]; });
      var done = done6Of('bixia').indexOf(g.id) !== -1;
      html += '<button type="button" class="bixia-cell' + (done ? ' done' : '') + '" data-gua="' + g.id + '" title="' + g.name + ' · 文王序' + g.no + '">' +
        '<span class="bixia-step">' + (i + 1) + '</span>' +
        '<span class="bixia-sym">' + g.symbol + '</span>' +
        '<span class="bixia-name">' + labels[i] + '</span>' +
        '<span class="bixia-phase">' + phases[i] + '</span>' +
        '</button>';
    }
    html += '</div>' +
      '<p class="extra-hint">十二辟卦为七集六阶中抽取的十二个「分阶标志」，阳息自复一阳至乾六阳，阴消自姤一阴至坤六阴。张远山谓「辟训开辟」，即开辟太阳北归南藏、圭影南缩北伸的十二分阶，兼及天文，每阶长度不等，并非通行的均匀「十二月卦」（书页162）。点击任一卦仅填入本页画卦区；已变色的卦可点击取消显示、重新画卦。</p>';
    return html;
  }

  function slotsMarkup(count, columns) {
    var html = '<div class="slot-grid" style="grid-template-columns:repeat(' + columns + ',minmax(0,1fr))">';
    for (var i = 0; i < count; i++) html += '<div class="slot">待填</div>';
    return html + '</div>';
  }

  // 二十四节气（顺序自立春）
  var JIEQI = ['立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种','夏至','小暑','大暑',
    '立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪','冬至','小寒','大寒'];
  // 十二地支（子=北=坤位起，顺时针）
  var DIZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  // 原书各圆图的二十四节气环：天盘/伏羲钟自冬至起顺时针，地盘自夏至起顺时针
  var JIEQI_DONGZHI = ['冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种',
    '夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪'];
  var JIEQI_XIAZHI = ['夏至','小暑','大暑','立秋','处暑','白露','秋分','寒露','霜降','立冬','小雪','大雪',
    '冬至','小寒','大寒','立春','雨水','惊蛰','春分','清明','谷雨','立夏','小满','芒种'];
  // 原书图3-8天盘、图6-2伏羲钟的六十四卦「伏羲初始卦序」（即分卦值日的逐卦次序）：
  // 自冬至后复卦初阳起，内圈60卦每卦6爻、外圈四正（泰/乾/否/坤）插于季末年末，共64卦。
  function fuxiInitialSeq() {
    var seq = [];
    function pushNo(no) { var g = GUA.find(function (x) { return x.no === no; }); if (g) seq.push(g.id); }
    for (var m = 0; m < 12; m++) {
      FUXI_MONTH_GUAS[m].forEach(pushNo);
      if (m === 2) pushNo(11);      // 泰 · 春分 · 季末第91日
      else if (m === 5) pushNo(1);  // 乾 · 夏至 · 季末第182日（闰183日）
      else if (m === 8) pushNo(12); // 否 · 秋分 · 季末第273日（闰274日）
    }
    pushNo(2);                      // 坤 · 冬至 · 年末第364/365日（闰365/366日）
    return seq;                     // 64 卦，[0]=复、[15]=泰、[31]=乾、[47]=否、[63]=坤
  }
  // 原书图版展示组件
  function bookFigMarkup(src, alt, caption) {
    return '<figure class="book-fig"><img src="' + src + '" alt="' + escapeHtml(alt) + '" loading="lazy">' +
      '<figcaption>' + caption + '</figcaption></figure>';
  }

  // 逐月六十卦值日表（按原书书页170 表3-1「伏羲六十四卦分卦值日表」：太阳历地支月 / 太阴历月 / 内圈每月五卦 / 外圈四正原位 / 值日归属）
  function fuxiDutyTableMarkup() {
    var DIZHI_M = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    var TAIYIN_M = ['十一月', '十二月', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月'];
    var OUTER = {
      2: '<b>16 泰</b><small>第 91 日 · 春分</small>',
      5: '<b>32 乾</b><small>平 182 日 · 闰 182–183 日 · 夏至</small>',
      8: '<b>48 否</b><small>平 273 日 · 闰 274 日 · 秋分</small>',
      11: '<b>64 坤</b><small>下 364 上 365 日 · 闰 365／366 日 · 冬至</small>'
    };
    var rows = '', baseC = 1, baseL = 1;
    for (var m = 0; m < 12; m++) {
      var guas = FUXI_MONTH_GUAS[m].map(function (no) {
        var g = GUA.find(function (x) { return x.no === no; });
        return g ? g.name.replace(/为.*/, '') + '<i>' + no + '</i>' : String(no);
      }).join(' · ');
      rows += '<tr><td class="ft-month">' + DIZHI_M[m] + '月<small>第 ' + (m + 1) + ' 月</small></td>' +
        '<td>' + TAIYIN_M[m] + '</td>' +
        '<td class="ft-days">平 ' + baseC + '–' + (baseC + 29) + '<br>闰 ' + baseL + '–' + (baseL + 29) + '</td>' +
        '<td class="ft-guas">' + guas + '</td>' +
        '<td class="ft-outer">' + (OUTER[m] || '') + '</td>' +
        (m === 0 ? '<td rowspan="6" class="fuxi-half">上半年<br>复至乾</td>' : '') +
        (m === 6 ? '<td rowspan="6" class="fuxi-half">下半年<br>姤至坤</td>' : '') +
        '</tr>';
      baseC += 30; baseL += 30;
      if (m === 2 || m === 5 || m === 8) { baseC += 1; baseL += (m === 5 ? 2 : 1); }
    }
    return '<details class="linear-list fuxi-duty-list"><summary>展开：表3-1 · 伏羲六十四卦分卦值日表（太阳历 365 日 / 闰 366 日）</summary>' +
      '<div class="fuxi-duty-wrap"><table class="fuxi-duty-table t31"><thead><tr><th>太阳历<span>（地支月）</span></th><th>太阴历</th><th>日序<span>（平／闰）</span></th>' +
      '<th>内圈 60 卦 · 每月 5 卦（卦名＋文王序）</th><th>外圈 4 卦 · 原位</th><th>值日</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      '<p class="extra-hint">表列次第依原书表3-1（书页170）：左起太阳历地支月（子月至亥月，即第 1–12 月）、太阴历月（十一月至次年十月）、太阳历日序、内圈每月五卦、外圈四正原位与值日序位、值日归属（上半年复至乾／下半年姤至坤）。内圈 60 卦 × 6 爻 = 360 日（1 爻 1 日）；外圈四正各计 1 日——泰第 91 日、乾平年第 182 日（闰年下卦 182、上卦 183 日）、否平年 273 日（闰年 274 日）、坤平年下 364 上 365 日（闰年 365／366 日）；平年「归余于终」在冬至坤卦，闰年「归余于中」在夏至乾卦，故夏至及其后日序闰年顺延 1 日。表内逐卦日序与各卦解读所载「第 N 日」相应；凡及闰年，逐卦值日区间另见「伏羲卦序」页。</p></details>';
  }

  // ===== 伏羲卦序 · 爻动全貌（第三章第六节，书页169–170）=====
  // 爻动序：阳仪 32 卦（复→乾，爻动序位 1–32）＋ 阴仪 32 卦（姤→坤，33–64），共 64 卦、爻动 64 次（末卦坤→首卦复循环一次）。
  // 与分卦值日序（fuxiInitialSeq，图3-8 天盘）仅差四正移位：泰 值日位次 16 → 爻动序位 12，否 值日位次 48 → 爻动序位 43，
  // 乾、坤两序同为 32、64（书页170：「爻动序位」布卦之后不再使用，四正因位于外圈季末而两序有别）。
  var FUXI_YAO = ['初', '二', '三', '四', '五', '上'];
  var FUXI_CN = ['零', '一', '二', '三', '四', '五', '六'];
  var FUXI_FOUR_NO = { 11: 1, 1: 2, 12: 3, 2: 4 }; // 泰、乾、否、坤（外圈第 1–4）
  var FUXI_XD_CACHE = null;
  function guaIdByNo(no) {
    for (var i = 0; i < GUA.length; i++) if (GUA[i].no === no) return GUA[i].id;
    return null;
  }
  function fuxiXudongData() {
    if (FUXI_XD_CACHE) return FUXI_XD_CACHE;
    var seq = fuxiInitialSeq().slice(); // 值日序 64 卦
    var taiId = guaIdByNo(11), fouId = guaIdByNo(12);
    seq.splice(seq.indexOf(taiId), 1); seq.splice(11, 0, taiId);   // 泰移至三阳首（序位 12）
    seq.splice(seq.indexOf(fouId), 1); seq.splice(42, 0, fouId);   // 否移至三阴首（序位 43）
    // 值日位次：扫描平年值日表，某卦首次出现即其位次（坤连续两日只计一次）
    var dutyPos = {}, n = 0, prevNo = -1;
    for (var d = 1; d < FUXI_DUTY_COMMON.length; d++) {
      var it = FUXI_DUTY_COMMON[d];
      if (it.no === prevNo) continue;
      prevNo = it.no; n++;
      dutyPos[guaIdByNo(it.no)] = n;
    }
    // 平／闰年日序跨度
    var range = {};
    [false, true].forEach(function (leap) {
      var cal = leap ? FUXI_DUTY_LEAP : FUXI_DUTY_COMMON;
      for (var i = 1; i < cal.length; i++) {
        var id = guaIdByNo(cal[i].no), day = cal[i].day;
        if (!range[id]) range[id] = { c: [day, day], l: [day, day] };
        var r = leap ? range[id].l : range[id].c;
        if (day < r[0]) r[0] = day;
        if (day > r[1]) r[1] = day;
      }
    });
    var byId = {};
    for (var k = 0; k < 64; k++) {
      var id = seq[k], g = GUA_BY_ID[id], pg = GUA_BY_ID[seq[(k + 63) % 64]];
      var lost = [], gain = [], all = [];
      for (var y = 0; y < 6; y++) {
        if (g.bits[y] !== pg.bits[y]) {
          all.push(y);
          if (g.bits[y] === 1) gain.push(y); else lost.push(y);
        }
      }
      var moved, movedTitle;
      if (!all.length) { moved = '—'; movedTitle = '与前卦相同'; }
      else if (all.length === 6) { moved = '六爻翻转'; movedTitle = '六爻阴阳全变（原书唯一一例）'; }
      else if (lost.length === 1 && gain.length === 1) {
        moved = FUXI_YAO[lost[0]] + '→' + FUXI_YAO[gain[0]];
        movedTitle = '阳爻由' + FUXI_YAO[lost[0]] + '爻移至' + FUXI_YAO[gain[0]] + '爻（' + FUXI_YAO[lost[0]] + '爻阳变阴、' + FUXI_YAO[gain[0]] + '爻阴变阳）';
      } else if (!lost.length && gain.length === 1) {
        moved = FUXI_YAO[gain[0]] + '生阳'; movedTitle = FUXI_YAO[gain[0]] + '爻 阴→阳';
      } else if (lost.length === 1 && !gain.length) {
        moved = FUXI_YAO[lost[0]] + '变阴'; movedTitle = FUXI_YAO[lost[0]] + '爻 阳→阴';
      } else {
        moved = all.map(function (q) { return FUXI_YAO[q]; }).join('');
        movedTitle = '变动爻位：' + all.map(function (q) { return FUXI_YAO[q] + '爻（' + (g.bits[q] ? '阴→阳' : '阳→阴') + '）'; }).join('、');
      }
      byId[id] = {
        xu: k + 1, id: id, no: g.no, name: g.name, symbol: g.symbol, yang: g.yang,
        yi: k < 32 ? '阳仪' : '阴仪',
        ji: k < 32 ? g.yang : 6 - g.yang,
        moved: moved, movedTitle: movedTitle,
        dutyPos: dutyPos[id], dc: range[id].c, dl: range[id].l,
        fourNo: FUXI_FOUR_NO[g.no] || 0
      };
    }
    FUXI_XD_CACHE = { order: seq, byId: byId };
    return FUXI_XD_CACHE;
  }
  function xudongTableMarkup(yi) {
    var d = fuxiXudongData(), start = yi === 'yang' ? 0 : 32, rows = '', curJi = -1;
    for (var k = start; k < start + 32; k++) {
      var inf = d.byId[d.order[k]];
      if (inf.ji !== curJi) {
        curJi = inf.ji;
        var cnt = 0, jj = k;
        while (jj < start + 32 && d.byId[d.order[jj]].ji === curJi) { cnt++; jj++; }
        rows += '<tr class="xd-group"><td colspan="5">' + FUXI_CN[curJi] + (yi === 'yang' ? '阳' : '阴') + ' · ' + cnt + ' 卦</td></tr>';
      }
      var rc = inf.dc, rl = inf.dl;
      var rTxt = rc[0] === rc[1] ? '第 ' + rc[0] + ' 日' : '第 ' + rc[0] + '–' + rc[1] + ' 日';
      var lTxt = rl[0] === rl[1] ? '第 ' + rl[0] + ' 日' : '第 ' + rl[0] + '–' + rl[1] + ' 日';
      var fourCls = inf.dutyPos !== inf.xu ? ' xd-shift' : '';
      rows += '<tr class="xd-row" data-gua="' + inf.id + '" title="点击填入画卦区；已点亮再点即熄灭重画">' +
        '<td class="xd-xu">' + inf.xu + '</td>' +
        '<td class="xd-gua"><span class="xd-sym">' + inf.symbol + '</span>' + inf.name.replace(/为.*/, '') + (inf.fourNo ? '<sup class="xd-four">四正' + inf.fourNo + '</sup>' : '') + '</td>' +
        '<td class="xd-move" title="' + escapeHtml(inf.movedTitle) + '">' + inf.moved + '</td>' +
        '<td class="xd-pos' + fourCls + '" title="' + (inf.dutyPos !== inf.xu ? '值日位次 ' + inf.dutyPos + '（爻动序位 ' + inf.xu + '）' : '与爻动序位一致') + '">' + inf.dutyPos + '</td>' +
        '<td class="xd-day" title="闰年 ' + lTxt + '">' + rTxt + '</td>' +
        '</tr>';
    }
    return '<table class="xd-table"><thead><tr><th>序</th><th>卦</th><th title="与前卦相比阴阳变化的爻位（初爻居下）">动爻</th><th title="值日位次（分卦值日序）">值日</th><th title="平年日序（悬停见闰年）">日序</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }
  function xudongStatsMarkup() {
    var items = [
      ['64', '卦 · 阳仪 32（复→乾）＋ 阴仪 32（姤→坤）'],
      ['64', '次爻动 · 上动 46 · 进阶 12 · 下动 5 · 六爻翻转 1（随→蛊）'],
      ['4', '正卦两序有别 · 泰 12→16 · 乾 32→32 · 否 43→48 · 坤 64→64'],
      ['365 / 366', '值日 · 内圈 60×6＝360 ＋ 四正 4 ＋ 归余 1（闰年再＋1）']
    ];
    var h = '<div class="xd-stats">';
    items.forEach(function (it) {
      h += '<div class="xd-stat"><b>' + it[0] + '</b><span>' + it[1] + '</span></div>';
    });
    return h + '</div>';
  }
  function xudongDrawResultMarkup(id) {
    var d = fuxiXudongData(), inf = d.byId[id];
    if (!inf) return '';
    var g = GUA_BY_ID[id];
    var rTxt = inf.dc[0] === inf.dc[1] ? '第 ' + inf.dc[0] + ' 日' : '第 ' + inf.dc[0] + '–' + inf.dc[1] + ' 日';
    var jiTxt = FUXI_CN[inf.ji] + (inf.yi === '阳仪' ? '阳' : '阴');
    return '<div class="xd-result-inner">' +
      '<span class="xd-result-sym">' + g.symbol + '</span>' +
      '<div class="xd-result-txt">' +
        '<b>' + escapeHtml(g.name) + '<small>文王序 ' + g.no + '</small></b>' +
        '<em>' + inf.yi + ' · 七集' + jiTxt + ' · 爻动序位 ' + inf.xu + ' / 64 · 值日位次 ' + inf.dutyPos + ' / 64</em>' +
        '<em>动爻 ' + inf.moved + '（' + escapeHtml(inf.movedTitle) + '） · 平年值日 ' + rTxt + '</em>' +
      '</div></div>';
  }
  function renderXudong() {
    var v = VIEW.xudong, d = fuxiXudongData();
    panel.innerHTML = '<div class="view-panel xudong-page">' +
      '<h2>' + v.title + '</h2>' +
      '<p class="view-note">' + v.note + '</p>' +
      '<section class="xd-draw" id="xdDraw">' +
        '<div class="xd-draw-head"><span>画一卦 · 自下而上点击六爻</span><span class="status" id="xudongStatus">未成卦</span></div>' +
        '<div class="xd-draw-body">' +
          '<div class="yao-list" id="xudongYaoList"></div>' +
          '<div class="xd-draw-side">' +
            '<div class="controls">' +
              '<button type="button" id="xudongReset">重置</button>' +
              '<button type="button" id="xudongRandom">随机一卦</button>' +
            '</div>' +
            '<p class="hint">六爻填满后稍候一秒落卦，期间继续改爻则取消；落卦后该卦在下方两表中原位点亮，点亮的行再点即熄灭重画。</p>' +
            '<div class="xd-result" id="xudongResult"></div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      xudongStatsMarkup() +
      '<div class="xd-cols">' +
        '<section class="xd-col"><h3>阳仪 32 卦<span>爻动序位 1–32 · 自复一阳至乾六阳 · 应上半年太阳北归</span></h3>' + xudongTableMarkup('yang') + '</section>' +
        '<section class="xd-col"><h3>阴仪 32 卦<span>爻动序位 33–64 · 自姤一阴至坤六阴 · 应下半年太阳南藏</span></h3>' + xudongTableMarkup('yin') + '</section>' +
      '</div>' +
      '<p class="extra-hint"><b>读表</b>　<b>序</b>＝伏羲爻动序位（与前一卦「坤→复」首尾相接循环计数，共 64 次）；<b>卦</b>＝卦象、卦名，上标「四正1–4」为外圈泰、乾、否、坤（原书外圈第 1–4）；<b>动爻</b>＝本卦与其前一卦相比阴阳发生变化的爻位——「初→二」表示阳爻由初爻进至二爻，「上生阳」「上变阴」为单爻生变，列出两个以上爻位者为多爻并动（原书 12 卦「进阶」即在此列），「六爻翻转」仅随→蛊一例；<b>值日</b>＝分卦值日序位次（图3-8 天盘），加粗者与爻动序位不同，即四正移位（泰 16、否 48、坤 64；乾两序同为 32）；<b>日序</b>＝平年第 N 日（悬停可见闰年日序：夏至后顺延 1 日，乾 182–183、否 274、坤 365–366）。原书以箭头标示四类爻动（↗ 上动 46、→ 进阶 12、↘ 下动 5、↓ 六爻翻转 1），本表不复制箭头，改记本卦与前卦相比阴阳变化的爻位，以免与「主动爻」相混。太阴历 354／384 爻日推演另见「太阴历值日」页。</p>' +
      '</div>';

    var resultEl = document.getElementById('xudongResult');
    function refreshXd() {
      var b = activeBox ? activeBox.getBits() : pageBits.xudong;
      var filled = b.every(function (x) { return x !== null; });
      var cur = filled ? b.join('') : null;
      panel.querySelectorAll('.xd-row[data-gua]').forEach(function (tr) {
        var id = tr.getAttribute('data-gua');
        var lit = done6Of('xudong').indexOf(id) !== -1;
        tr.classList.toggle('lit', lit);
        tr.classList.toggle('xd-cur', id === cur);
      });
      resultEl.innerHTML = cur ? xudongDrawResultMarkup(cur) : '<p class="xd-result-empty">成卦后此处显示该卦的爻动序位、值日位次与变动爻位。</p>';
    }
    activeBox = bindDrawBox('xudong', 6, { delay: 1000, onCommit: refreshXd, onChange: refreshXd });
    refreshXd();
    bindExtraClick();
  }

  // ===== 六爻卦解读附注：卦序定位 · 逐爻值日 · 编者按 =====
  var QIANKUN_EDITOR_NOTE = '<div class="editor-note"><b>编者按</b>　原书此处以「四年一闰」「校正四年总偏差」为说（张远山写作时的换算口径）。值日依张远山核定：以相邻两次真实冬至交节的东八区民用日差定岁长，平年「归余于终」（冬至坤卦上下两卦各计 1 日，全年 365 日）、闰年「归余于中」（夏至乾卦上下两卦各计 1 日，全年 366 日），子初 23:00 换日。故「上卦计第 183 日校正四年总偏差」（乾）、「四年一闰则顺延至第 366 日」（坤）两处按语，读作对岁余的处理；原书原文照录，日序以核定值日法为准。</div>';
  function sixYaoNoteMarkup(g) {
    var d = fuxiXudongData(), inf = d.byId[g.id];
    if (!inf) return '';
    var jiTxt = FUXI_CN[inf.ji] + (inf.yi === '阳仪' ? '阳' : '阴');
    var rTxt = inf.dc[0] === inf.dc[1] ? '第 ' + inf.dc[0] + ' 日' : '第 ' + inf.dc[0] + '–' + inf.dc[1] + ' 日';
    var lTxt = inf.dl[0] === inf.dl[1] ? '第 ' + inf.dl[0] + ' 日' : '第 ' + inf.dl[0] + '–' + inf.dl[1] + ' 日';
    var sameDay = inf.dl[0] === inf.dc[0] && inf.dl[1] === inf.dc[1];
    var h = '<section class="six-note"><h4>此卦在伏羲卦序中的位置</h4>' +
      '<div class="six-note-grid">' +
        '<div><span>伏羲爻动序位</span><b>' + inf.xu + ' <small>/ 64</small></b><em>' + inf.yi + ' · 七集 ' + jiTxt + '</em></div>' +
        '<div><span>值日位次</span><b>' + inf.dutyPos + ' <small>/ 64</small></b><em>' + (inf.fourNo ? '外圈四正第 ' + inf.fourNo + ' · 爻动序位 ' + inf.xu : '内圈 60 卦 · 与爻动序位一致') + '</em></div>' +
        '<div><span>平年值日</span><b>' + rTxt + '</b><em>' + (sameDay ? '闰年同日' : '闰年 ' + lTxt) + '</em></div>' +
      '</div>';
    var bx = -1;
    for (var i = 0; i < BIXIA_NOS.length; i++) if (BIXIA_NOS[i] === g.no) { bx = i; break; }
    if (bx !== -1) {
      h += '<p class="six-note-tip">此卦兼为十二辟卦之一，值 <b>' + DIZHI[bx] + '月</b>（正对中气 ' + JIEQI_DONGZHI[bx * 2] + '，辖 ' + JIEQI_DONGZHI[bx * 2] + '·' + JIEQI_DONGZHI[(bx * 2 + 1) % 24] + ' 六候）：<b>月层级</b>的值月逻辑（一卦一月 30 日、下卦主中气三候、上卦主节三候）见「十二辟卦」标签页；下表为<b>日层级</b>的逐爻值日。</p>';
    }
    h += '</section>';
    h += guaDutyMarkup(g.id);
    if (g.no === 1 || g.no === 2) h += QIANKUN_EDITOR_NOTE;
    return h;
  }

  // ===== 太阴历 354 / 384 日值日推演（第四章二、四、八节；书页183–184、191–193、231 前后） =====
  // 原书明定（书页183–184）：太阴历平年 354 日 = 59 卦 × 6 爻 = 354 爻/日；
  // 太阴历闰年 384 日 = 64 卦 × 6 爻 = 384 爻/日；「太阴历闰年的总日数，等于伏羲六十四卦的总爻数，并非巧合，
  // 因为伏羲六十四卦正是专为阴阳合历创制的历法计算尺」。主图（图3-8.1）既可分卦值日太阳历，也可分卦值日太阴历。
  // 本页据主图「值日卦序」＝伏羲初始卦序（fuxiInitialSeq，图3-8 天盘）逐卦逐爻排成 384 爻线性日序，
  // 并补出朔望月大小月划分、立春起点换算与十九年七闰年表；后三者属按原书规则的推演，页内逐处标注。
  var TY_CACHE = null;
  function taiyinData() {
    if (TY_CACHE) return TY_CACHE;
    var seq = fuxiInitialSeq();
    var line = [];                    // 主图 384 爻/日线性序（line[day-1]）
    seq.forEach(function (id, k) {
      var g = GUA_BY_ID[id];
      for (var b = 0; b < 6; b++) line.push({ day: k * 6 + b + 1, xu: k + 1, yao: b, id: id, g: g });
    });
    // 朔望月：平年 12 月＝6 小月 29 日＋6 大月 30 日＝354 日；闰年 13 月＝6 小＋7 大＝384 日
    function months(leap) {
      var arr = [], start = 1, cnt = leap ? 13 : 12;
      for (var m = 0; m < cnt; m++) {
        var big = (m % 2 === 1) || (leap && m === 12);
        var days = big ? 30 : 29;
        arr.push({ m: m + 1, big: big, days: days, start: start, end: start + days - 1, leapMonth: !!(leap && m === 12) });
        start += days;
      }
      return arr;
    }
    // 太阳历值日反查：该卦该爻在「内圈 60 卦 360 爻＋外圈四正各计 1 日」压缩后的 365/366 日历中的日序
    var solar = {};
    [false, true].forEach(function (leap) {
      var cal = leap ? FUXI_DUTY_LEAP : FUXI_DUTY_COMMON, key = leap ? 'l' : 'c';
      for (var d = 1; d < cal.length; d++) {
        var it = cal[d], id2 = guaIdByNo(it.no);
        if (!solar[id2]) solar[id2] = { c: [], l: [] };
        solar[id2][key].push({ day: it.day, yao: it.kind === 'inner' ? it.yao : -1, part: it.part || 'single', outer: it.kind === 'outer' });
      }
    });
    TY_CACHE = { seq: seq, line: line, months: months, solar: solar };
    return TY_CACHE;
  }
  // 主图第 N 爻 → 太阳历值日对照文字
  function tySolarText(item) {
    var s = taiyinData().solar[item.id];
    if (!s) return '—';
    var hit = s.c.filter(function (x) { return x.yao === item.yao; });
    if (hit.length) {
      var l = s.l.filter(function (x) { return x.yao === item.yao; });
      return '平年第 ' + hit[0].day + ' 日' + (l.length && l[0].day !== hit[0].day ? '（闰年第 ' + l[0].day + ' 日）' : '');
    }
    if (s.c.length && s.c[0].outer) {
      return '平年第 ' + s.c.map(function (x) { return x.day; }).join('、') + ' 日 · 外圈四正整卦计 1 日（太阴历则六爻各 1 日）';
    }
    return '—';
  }
  function tyMonthOf(day, leap) {
    var ms = taiyinData().months(leap);
    for (var i = 0; i < ms.length; i++) if (day >= ms[i].start && day <= ms[i].end) return ms[i];
    return ms[ms.length - 1];
  }
  // 太阴历日序 → 主图 384 爻线序（冬至起：日 1 = 主图第 1 爻复初爻；立春起：移后 45 爻/日 = 主图第 46 爻小过四爻）
  function tyResolve(day, leap, startMode) {
    var total = leap ? 384 : 354;
    day = Math.max(1, Math.min(total, Math.round(day)));
    var offset = startMode === 'lichun' ? 45 : 0;
    var raw = day - 1 + offset;
    var lineDay = (raw % 384) + 1;
    var d = taiyinData();
    return {
      day: day, total: total, leap: leap, startMode: startMode, offset: offset,
      month: tyMonthOf(day, leap), lineDay: lineDay, wrap: raw >= 384,
      item: d.line[lineDay - 1]
    };
  }
  function tyResultHtml(r) {
    var it = r.item, g = it.g, fourNo = FUXI_FOUR_NO[g.no] || 0;
    var yaoName = FUXI_YAO[it.yao] + '爻';
    var yinYang = g.bits[it.yao] === 1 ? '阳爻' : '阴爻';
    var rows = [
      ['太阴历日序', '第 <b>' + r.day + '</b> 日 <small>/ ' + r.total + ' 日</small>', (r.leap ? '闰年 · 13 朔望月 · 384 日' : '平年 · 12 朔望月 · 354 日')],
      ['所属朔望月', '第 <b>' + r.month.m + '</b> 月 <small>月内第 ' + (r.day - r.month.start + 1) + ' 日</small>', (r.month.big ? '大月 30 日' : '小月 29 日') + (r.month.leapMonth ? ' · 闰月' : '') + ' · 第 ' + r.month.start + '–' + r.month.end + ' 日'],
      ['主图 384 爻线序', '第 <b>' + r.lineDay + '</b> 爻 <small>/ 384</small>', r.startMode === 'lichun' ? '立春起（太阴历表象），移后 45 爻/日' + (r.wrap ? '；已跨 384 爻循环回卷' : '') : '冬至起（主图本质），日 1＝复初爻'],
      ['值日卦', '<span class="ty-sym">' + g.symbol + '</span><b>' + escapeHtml(g.name) + '</b>', '伏羲初始卦序第 ' + it.xu + ' 卦 · 文王序第 ' + g.no + ' 卦' + (fourNo ? ' · 外圈四正第 ' + fourNo : ' · 内圈 60 卦')],
      ['值日爻', '<b>' + yaoName + '</b> <small>' + yinYang + '</small>', '本卦六爻之第 ' + (it.yao + 1) + ' 爻，太阴历 1 爻 1 日'],
      ['太阳历值日对照', tySolarText(it), '四正卦在太阳历压缩为 1 日，太阴历按 6 爻各值 1 日，故两套日序自泰（第 91 日）后错开']
    ];
    var h = '<div class="ty-result-grid">';
    rows.forEach(function (x) {
      h += '<div class="ty-result-cell"><span>' + x[0] + '</span><div>' + x[1] + '</div><em>' + x[2] + '</em></div>';
    });
    return h + '</div>';
  }
  function tyMonthsMarkup(leap) {
    var d = taiyinData(), ms = d.months(leap), rows = '';
    ms.forEach(function (m) {
      var a = d.line[m.start - 1], b = d.line[m.end - 1];
      var span = a.xu === b.xu ? '第 ' + a.xu + ' 卦 ' + FUXI_YAO[a.yao] + '→' + FUXI_YAO[b.yao] + '爻' :
        '第 ' + a.xu + ' 卦 ' + FUXI_YAO[a.yao] + '爻 → 第 ' + b.xu + ' 卦 ' + FUXI_YAO[b.yao] + '爻';
      rows += '<tr' + (m.leapMonth ? ' class="ty-leap-month"' : '') + '><td class="ty-mno">第 ' + m.m + ' 月' + (m.leapMonth ? '<i>闰</i>' : '') + '</td>' +
        '<td>' + (m.big ? '大月' : '小月') + '</td><td>' + m.days + ' 日</td>' +
        '<td class="ty-range">第 ' + m.start + '–' + m.end + ' 日</td>' +
        '<td class="ty-guas">' + span + '</td></tr>';
    });
    return '<div class="ty-months-wrap"><table class="ty-table ty-months-table"><thead><tr><th>朔望月</th><th>大小</th><th>日数</th><th>太阴历日序</th><th>覆盖主图卦爻（冬至起口径）</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  // 64 卦 × 6 爻 = 384 爻/日全表（闰年全值日，平年只用前 59 卦 354 爻）
  function ty384Markup() {
    var d = taiyinData(), rows = '';
    d.seq.forEach(function (id, k) {
      var g = GUA_BY_ID[id], fourNo = FUXI_FOUR_NO[g.no] || 0, kk = k + 1;
      var days = kk * 6 - 5 + '–' + (kk * 6);
      var inCommon = kk <= 59;
      var solarTxt = d.solar[id] && d.solar[id].c.length
        ? (d.solar[id].c[0].outer ? '第 ' + d.solar[id].c.map(function (x) { return x.day; }).join('、') + ' 日（整卦 1 日）'
          : '第 ' + d.solar[id].c[0].day + '–' + d.solar[id].c[5].day + ' 日')
        : '—';
      // 立春起口径：主图第 N 爻对应的太阴历闰年日序为 (N-46+384)%384+1
      var lc = ((kk * 6 - 5 - 46 + 384) % 384) + 1;
      rows += '<tr' + (inCommon ? '' : ' class="ty-not-duty"') + '>' +
        '<td class="ty-xu">' + kk + '</td>' +
        '<td class="ty-gua"><span class="ty-sym">' + g.symbol + '</span>' + escapeHtml(g.name) + (fourNo ? '<sup>四正' + fourNo + '</sup>' : '') + '</td>' +
        '<td class="ty-wen">' + g.no + '</td>' +
        '<td class="ty-days">' + days + '</td>' +
        '<td class="ty-yaos">' + FUXI_YAO.map(function (y, i) { return '<span title="' + y + '爻 · 闰年第 ' + (kk * 6 - 5 + i) + ' 日">' + y + '</span>'; }).join('') + '</td>' +
        '<td class="ty-common">' + (inCommon ? '值日' : '不值日') + '</td>' +
        '<td class="ty-solar">' + solarTxt + '</td>' +
        '<td class="ty-lichun" title="立春起口径下本卦初爻的太阴历闰年日序">闰 ' + lc + '–' + (lc + 5 > 384 ? 384 : lc + 5) + (lc + 5 > 384 ? '／1–' + (lc + 5 - 384) : '') + '</td>' +
        '</tr>';
    });
    return '<div class="ty-384-wrap"><table class="ty-table ty-384-table"><thead><tr>' +
      '<th title="伏羲初始卦序（图3-8 天盘值日卦序）">序</th><th>卦 <span>（文王序见右）</span></th><th>文王序</th>' +
      '<th title="太阴历闰年 384 日中该卦六爻所占日序（冬至起口径）">闰年日序<span>（384 日）</span></th>' +
      '<th title="初爻在下， hover 见逐爻日序">六爻</th><th title="平年 354 日＝前 59 卦 354 爻">平年</th>' +
      '<th title="内圈 60 卦 360 爻＋外圈四正各计 1 日的太阳历 365／366 日历">太阳历值日</th>' +
      '<th title="每十九年始于立春，移后 45 爻/日；本列示立春起口径下该卦六爻的闰年日序">立春起日序</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  // 十九年七闰：原书只给出总数与置闰法，以下 19 行是按原书口径构造的一组自洽示意排布
  function ty19Markup() {
    var leapYears = [3, 6, 8, 11, 14, 17, 19];
    var bigToSmall = [19];       // 7 闰月中 1 个为小月 29 日（383 日）
    var smallToBig = [1, 4, 7, 10, 13]; // 太阳历 5 闰日：5 个朔望小月改为大月（355 日）
    var rows = '', sum = 0;
    for (var y = 1; y <= 19; y++) {
      var isLeap = leapYears.indexOf(y) !== -1;
      var extra = smallToBig.indexOf(y) !== -1;
      var smallLeap = bigToSmall.indexOf(y) !== -1;
      var days = isLeap ? (smallLeap ? 383 : 384) : (extra ? 355 : 354);
      sum += days;
      var note = [];
      if (isLeap) note.push(smallLeap ? '闰月为小月 29 日' : '闰月为大月 30 日');
      if (extra) note.push('太阳历闰日：一小月改大月');
      if (y === 1) note.push('十九年始于「朔旦冬至」');
      rows += '<tr' + (isLeap ? ' class="ty-leap-year"' : '') + '><td class="ty-xu">' + y + '</td>' +
        '<td>' + (isLeap ? '闰年' : '平年') + '</td><td>' + (isLeap ? 13 : 12) + '</td>' +
        '<td class="ty-days">' + days + ' 日</td><td class="ty-note">' + (note.join(' · ') || '—') + '</td>' +
        '<td class="ty-sum">' + sum + '</td></tr>';
    }
    return '<div class="ty-19-wrap"><table class="ty-table ty-19-table"><thead><tr><th>年次</th><th>年型</th><th>朔望月</th><th>年日数</th><th>说明</th><th>累计日数</th></tr></thead><tbody>' +
      rows + '</tbody></table></div>' +
      '<div class="ty-calc-note"><b>原书算式（书页183–184）</b>　不含闰日的太阳历十九平年常数 19×365＝6935 日；不含闰月的太阴历十九平年常数 19×354＝6726 日（228 朔望月）；两者差 209 日，恰为 7 个朔望闰月（6 大月 180 日＋1 小月 29 日）；含闰月不含太阳历闰日时 228 太阳月＝235 朔望月＝6935 日；再计入太阳历十九年的 5 闰日（把 5 个朔望小月改为大月），得<b>阴阳合历十九年总日数 6940 日</b>，即公元前 433 年希腊默冬所提「默冬周期」，比龙山中期「伏羲布卦」创制「十九年七闰」晚两千年。原书只明定「十九年七闰」与 6940 日总数，具体置闰年次由「无中气之月置闰」定；上表为按该口径构造的一组<b>自洽示意</b>（闰年 7 个、其中 1 个闰月为小月，5 个太阳历闰日分散在 5 个平年），非原书明定的年次。</div>';
  }
  function tyStatsMarkup() {
    var items = [
      ['354', '平年 · 12 朔望月 = 6 小月 29 日 + 6 大月 30 日 = 59 卦 × 6 爻'],
      ['384', '闰年 · 13 朔望月 = 6 小月 + 7 大月 = 64 卦 × 6 爻（伏羲六十四卦总爻数）'],
      ['45', '爻/日 · 太阴历每十九年始于立春，较太阳历冬至起点移后 45°、3 节气、7.5 卦'],
      ['6940', '日 · 十九年七闰（默冬周期）＝ 6726 常数 + 209 闰月日 + 5 太阳历闰日']
    ];
    var h = '<div class="ty-stats">';
    items.forEach(function (it) { h += '<div class="ty-stat"><b>' + it[0] + '</b><span>' + it[1] + '</span></div>'; });
    return h + '</div>';
  }
  function renderTaiyin() {
    var v = VIEW.taiyin;
    panel.innerHTML = '<div class="view-panel taiyin-page">' +
      '<h2>' + v.title + '</h2>' +
      '<p class="view-note">' + v.note + '</p>' +
      tyStatsMarkup() +
      '<section class="ty-calc"><h3>值日推演器<span>选年型、起点与日序，逐日换算为伏羲卦爻</span></h3>' +
        '<div class="ty-controls">' +
          '<label>年型 <select id="tyYear"><option value="common">平年 · 354 日 · 12 月</option><option value="leap">闰年 · 384 日 · 13 月</option></select></label>' +
          '<label>起点 <select id="tyStart"><option value="dongzhi">冬至起 · 主图本质</option><option value="lichun">立春起 · 太阴历表象（移后 45 爻/日）</option></select></label>' +
          '<label class="ty-day-ctl">日序 <input type="range" id="tyRange" min="1" max="354" value="1">' +
            '<input type="number" id="tyNum" min="1" max="354" value="1"><span id="tyTotal">/ 354</span></label>' +
        '</div>' +
        '<div id="tyResult" class="ty-result"></div>' +
      '</section>' +
      '<section class="ty-months"><h3>朔望月 · 值日区间<span id="tyMonthsTitle">平年 12 月 · 354 日</span></h3><div id="tyMonths">' + tyMonthsMarkup(false) + '</div></section>' +
      '<details class="linear-list ty-list"><summary>展开：伏羲六十四卦 384 爻值日全表（闰年 384 日 / 平年前 354 爻）</summary>' + ty384Markup() +
        '<p class="extra-hint">按主图（图3-8.1）「值日卦序」＝伏羲初始卦序（图3-8 天盘，同「伏羲卦序」页所列值日位次）逐卦逐爻排成 384 爻/日：第 k 卦六爻占闰年第 6k−5 至 6k 日。平年 354 日只用前 59 卦（复…震），末 5 卦（坎、豫、比、剥、坤）共 30 爻不值日——恰好是一个朔望大月 30 日；闰年置闰即补回这 5 卦，故「太阴历闰年总日数＝伏羲六十四卦总爻数」。「太阳历值日」列为同一卦在「内圈 60 卦 360 爻＋外圈四正各计 1 日」压缩后的 365／366 日历中的日序：四正卦（泰 16、乾 32、否 48、坤 64）在太阳历各只计 1 日，太阴历则六爻各值 1 日，因此两套日序自第 91 日（泰）后逐卦错开；「立春起日序」列示按太阴历表象起点换算后该卦六爻所占闰年日序（悬停六爻可见逐爻日序）。</p></details>' +
      '<details class="linear-list ty-list"><summary>展开：十九年七闰推演（19 年示意年表 · 6940 日核算）</summary>' + ty19Markup() + '</details>' +
      '<p class="extra-hint"><b>原书所定与本页推演</b>　原书明定者为：太阴历平年 354 日＝59 卦×6 爻、闰年 384 日＝64 卦×6 爻（第四章第二节「从圆图纹到日月易：日月为易」末，书页183–184）；主图（图3-8.1）既可分卦值日太阳历、也可分卦值日太阴历；1 复初爻为冬至后一日、太阳历第 1 日，8 小过第三爻为第 45 日，「立春」始于第四爻、第 46 日，第二副图换算为太阴历即移后 45°、3 节气、7.5 卦、45 爻/日（第四章第四节「太阴历换算图」，书页191–193）；彝族《彝族源流》「乾生十二子、坤生十三子」、《土鲁窦吉》「平年 354 日、闰年 384 日」见第四章第八节所引。本页把 384 爻按主图值日卦序排成线性日序，并推演 12／13 朔望月大小月、立春起点换算与十九年七闰年表；大小月交替与置闰年次原书未逐一明定（实际置闰由「无中气之月置闰」定），此三事为依原书规则的推演。太阳历 365／366 日的逐爻值日另见「分卦值日」「伏羲卦序」两页。</p>' +
      '</div>';
    var yearEl = document.getElementById('tyYear'), startEl = document.getElementById('tyStart');
    var rangeEl = document.getElementById('tyRange'), numEl = document.getElementById('tyNum');
    var totalEl = document.getElementById('tyTotal'), resultEl = document.getElementById('tyResult');
    var monthsEl = document.getElementById('tyMonths'), monthsTitle = document.getElementById('tyMonthsTitle');
    function refresh() {
      var leap = yearEl.value === 'leap', total = leap ? 384 : 354;
      if (+numEl.value > total) numEl.value = total;
      var r = tyResolve(+numEl.value, leap, startEl.value);
      rangeEl.max = numEl.max = total;
      totalEl.textContent = '/ ' + total;
      rangeEl.value = numEl.value = r.day;
      resultEl.innerHTML = tyResultHtml(r);
      monthsEl.innerHTML = tyMonthsMarkup(leap);
      monthsTitle.textContent = (leap ? '闰年 13 月 · 384 日' : '平年 12 月 · 354 日') + (r.startMode === 'lichun' ? ' · 卦爻区间表仍按冬至起口径' : '');
    }
    yearEl.addEventListener('change', refresh);
    startEl.addEventListener('change', refresh);
    rangeEl.addEventListener('input', function () { numEl.value = rangeEl.value; refresh(); });
    numEl.addEventListener('input', function () { rangeEl.value = numEl.value; refresh(); });
    refresh();
  }

  // 分卦值日 · 天盘／地盘画卦图：复刻「伏羲钟」钟面样板并按原书图3-8 还原：
  // 内环六十卦（切向六爻 + 统一字号的卦名，不含四正卦）→ 360 条节气芒线（自节气圆环向外，一日一爻一条）
  // → 二十四节气内圈（统一字号、竖线分隔）→ 中心太极（含阴阳鱼眼）；
  // 四正卦（坤／乾／泰／否）只缩为半幅置于圈外，同样可点击画卦；取消时钟计时（时辰、时分秒、指针、星图、值卦）。
  function zhiriPanMarkup(kind) {
    var isTian = kind !== 'di';
    var seq = fuxiInitialSeq();
    var tianOrder = [seq[63]].concat(seq.slice(0, 63)); // 64 卦：坤正顶，顺时针自复初阳起
    var four = {};
    [seq[63], seq[15], seq[31], seq[47]].forEach(function (id) { four[id] = 1; }); // 坤、泰、乾、否
    var tian60 = tianOrder.filter(function (id) { return !four[id]; }); // 内环只留 60 卦（复起、剥终）
    var order = [];
    if (isTian) order = tian60;
    // 地盘：与天盘镜像逆排（乾坤易位、乾正顶）——天盘 60 卦为「复起、剥终」，天盘中乾位（180°）两侧为夬(29)、姤(30)，
    // 以乾位为镜像轴折叠即得地盘：自顶（乾位）起顺时针 夬、大有、大壮……复、剥、比……姤（右邻夬、左邻姤，底接复、剥），
    // 与图3-8 地盘一致（不是把天盘整体转 180°，那样顶会是姤）。
    else { for (var k = 0; k < 60; k++) order.push(tian60[(29 - k + 60) % 60]); }
    var terms = isTian ? JIEQI_DONGZHI : JIEQI_XIAZHI;
    var dir = isTian ? 1 : -1; // 天盘节气顺时针自冬至起，地盘节气逆时针自夏至起（均按原书图3-8）
    var doneArr = done6Of('zhiri');
    var byId = {};
    GUA.forEach(function (g) { byId[g.id] = g; });
    var s = '<svg class="fz-dial zh-dial" viewBox="-140 -30 1400 1390" role="img" aria-label="' +
      (isTian ? '分卦值日 · 顺时针旋转的天盘图' : '分卦值日 · 逆时针旋转的地盘图') + '">';
    s += '<circle cx="560" cy="670" r="492" class="fz-rim"/>';
    for (var q = 0; q < 4; q++) {
      s += '<path d="' + fzArcLine(492, q * 90 - 44, q * 90 + 44) + '" fill="none" stroke="' + FZ_INK + '" stroke-width="2"/>';
    }
    // 内环六十卦：每卦占 6°（6 爻 6 日），沿圆周切向排六爻（初爻在内、上爻在外），卦名在内侧统一字号；默认灰度，成卦后才点亮
    order.forEach(function (id, i) {
      var aB = i * 6, aC = aB + 3;
      var b1 = fzPt(424, aB), b2 = fzPt(490, aB);
      var g = byId[id], nm = fzShortName(g.name), bars = '';
      var isLit = doneArr.indexOf(id) !== -1;
      for (var y = 0; y < 6; y++) {
        var r = 438 + y * 8.2;
        var da = 12.5 / r / FZ_RAD, ga = 2.6 / r / FZ_RAD;
        var cls = g.bits[y] ? 'fz-bar yang' : 'fz-bar yin';
        bars += g.bits[y]
          ? '<path d="' + fzArcLine(r, aC - da, aC + da) + '" class="' + cls + '"/>'
          : '<path d="' + fzArcLine(r, aC - da, aC - ga) + '" class="' + cls + '"/>' +
            '<path d="' + fzArcLine(r, aC + ga, aC + da) + '" class="' + cls + '"/>';
      }
      var np = fzPt(414, aC);
      var name = '<text x="' + np[0].toFixed(2) + '" y="' + (np[1] + 4.5).toFixed(2) +
        '" class="fz-gua-name" font-size="14.5" font-weight="500' +
        '" text-anchor="middle" transform="rotate(' + aC + ' ' + np[0].toFixed(2) + ' ' + np[1].toFixed(2) + ')">' + nm + '</text>';
      s += '<g class="fz-gua' + (isLit ? ' lit' : '') + '" data-gua="' + id + '" tabindex="0" role="button" title="' + escapeHtml(g.name) + '">' +
        '<path d="' + fzArcPath(424, 491, aB, aB + 6) + '" class="fz-hit"/>' + bars + name + '</g>' +
        '<line x1="' + b1[0].toFixed(2) + '" y1="' + b1[1].toFixed(2) + '" x2="' + b2[0].toFixed(2) + '" y2="' + b2[1].toFixed(2) +
        '" stroke="#d9cfba" stroke-width=".6"/>';
    });
    [0, 15, 30, 45].forEach(function (i) {
      var dp = fzPt(490, i * 6);
      s += '<circle cx="' + dp[0].toFixed(2) + '" cy="' + dp[1].toFixed(2) + '" r="2.4" fill="' + FZ_RED + '"/>';
    });
    // 二十四节气内圈（天盘顺时针自冬至起、地盘逆时针自夏至起）：全部同一字号，相邻节气以竖向分隔线隔开
    s += '<circle cx="560" cy="670" r="352" fill="none" stroke="' + FZ_INK + '" stroke-width="1.3"/>';
    s += '<circle cx="560" cy="670" r="286" fill="none" stroke="' + FZ_INK + '" stroke-width="1.2"/>';
    for (var k = 0; k < 24; k++) {
      var a = dir * (k * 15 + 7.5), ab = dir * (k * 15);
      var d1 = fzPt(287, ab), d2 = fzPt(351, ab);
      s += '<line x1="' + d1[0].toFixed(2) + '" y1="' + d1[1].toFixed(2) + '" x2="' + d2[0].toFixed(2) + '" y2="' + d2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="1.3"/>';
      var norm = ((a % 360) + 360) % 360;
      var tp = fzPt(319, a), rot = a + (norm > 90 && norm < 270 ? 180 : 0);
      s += '<text x="' + tp[0].toFixed(2) + '" y="' + (tp[1] + 6).toFixed(2) + '" class="fz-term" data-term="' + terms[k] +
        '" fill="' + FZ_INK + '" font-size="18" font-weight="500' +
        '" text-anchor="middle" transform="rotate(' + rot.toFixed(2) + ' ' + tp[0].toFixed(2) + ' ' + tp[1].toFixed(2) + ')">' +
        terms[k] + '</text>';
    }
    // 节气芒线：一周共 360 条（24 节气 × 15 日，对应内环 60 卦 × 6 爻），以 r=352 圆环为起点向外；
    // 每 15 条为节气界长芒、每 5 条为候界中芒，其余为日芒
    for (var li = 0; li < 360; li++) {
      var la = li, jie = li % 15 === 0, hou = li % 5 === 0;
      var h1 = fzPt(352, la), h2 = fzPt(jie ? 406 : hou ? 398 : 388, la);
      s += '<line x1="' + h1[0].toFixed(2) + '" y1="' + h1[1].toFixed(2) + '" x2="' + h2[0].toFixed(2) + '" y2="' + h2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="' + (jie ? 1.9 : hou ? 1.25 : .75) + '"/>';
    }
    // 中心太极图（原书黑白阴阳鱼，含阴阳鱼眼）：天盘取常位旋转 135°；地盘不是再转 180°，而是以水平线为轴上下翻折 180°（镜像）
    (function () {
      var r0 = 278, cx = 560, cy = 670;
      var tf = isTian ? 'rotate(135 560 670)'
        : 'translate(560 670) scale(1 -1) translate(-560 -670) rotate(135 560 670)';
      var p = 'M ' + cx + ',' + (cy - r0) + ' A ' + r0 + ',' + r0 + ' 0 0,1 ' + cx + ',' + (cy + r0) +
        ' A ' + (r0 / 2) + ',' + (r0 / 2) + ' 0 0,1 ' + cx + ',' + cy +
        ' A ' + (r0 / 2) + ',' + (r0 / 2) + ' 0 0,0 ' + cx + ',' + (cy - r0) + ' Z';
      var er = (r0 * 0.115).toFixed(1);
      s += '<g transform="' + tf + '">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r0 + '" class="zh-taiji-bg"/>' +
        '<path d="' + p + '" class="zh-taiji-dark"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - r0 / 2) + '" r="' + er + '" class="zh-taiji-eye dark"/>' +
        '<circle cx="' + cx + '" cy="' + (cy + r0 / 2) + '" r="' + er + '" class="zh-taiji-eye light"/></g>';
    })();
    // 圈外四正卦（坤上、乾下、泰右、否左）：只置于圈外，卦象缩为原来的半幅，同样可点击画卦（data-gua 与环内同名卦联动明暗）
    function outerGua(pos, id) {
      var g = byId[id];
      if (!g) return '';
      var ang = pos === 'top' ? 0 : pos === 'right' ? 90 : pos === 'bottom' ? 180 : 270;
      var rad = ang * FZ_RAD;
      var r = (pos === 'top' || pos === 'bottom') ? 524 : 520;
      var ox = 560 + r * Math.sin(rad), oy = 670 - r * Math.cos(rad);
      var W = 32, H = 5, step = 9.5, gap = 4;
      var b = '';
      for (var lv = 0; lv < 6; lv++) {
        var yy = oy + (2.5 - lv) * step;
        if (g.bits[lv]) b += '<rect x="' + (ox - W / 2) + '" y="' + (yy - H / 2) + '" width="' + W + '" height="' + H + '" rx="1" class="zhob yang"/>';
        else b += '<rect x="' + (ox - W / 2) + '" y="' + (yy - H / 2) + '" width="' + ((W - gap) / 2) + '" height="' + H + '" rx="1" class="zhob yin"/>' +
                  '<rect x="' + (ox + gap / 2) + '" y="' + (yy - H / 2) + '" width="' + ((W - gap) / 2) + '" height="' + H + '" rx="1" class="zhob yin"/>';
      }
      var oneName = ({ '000000': '坤', '111111': '乾', '111000': '泰', '000111': '否' })[id] || '';
      var nr = 580, nx = 560 + nr * Math.sin(rad), ny = 670 - nr * Math.cos(rad) + 8;
      var isLit = doneArr.indexOf(id) !== -1;
      return '<g class="zh-outer-gua fz-gua' + (isLit ? ' lit' : '') + '" data-gua="' + id + '" tabindex="0" role="button" title="' + escapeHtml(g.name) + '">' +
        '<circle cx="' + ox.toFixed(2) + '" cy="' + oy.toFixed(2) + '" r="30" class="zh-og-hit"/>' + b +
        '<text x="' + nx.toFixed(2) + '" y="' + ny.toFixed(2) + '" text-anchor="middle" class="zh-og-name">' + oneName + '</text></g>';
    }
    var four = isTian
      ? { top: '000000', bottom: '111111', right: '111000', left: '000111' }
      : { top: '111111', bottom: '000000', right: '111000', left: '000111' };
    s += outerGua('top', four.top) + outerGua('right', four.right) + outerGua('bottom', four.bottom) + outerGua('left', four.left);
    return s + '</svg>';
  }

  // 分卦值日：天盘／地盘两张画卦图（复刻伏羲钟样板，去时钟计时，只保留原书图3-8 内容）
  function zhiriMarkup() {
    return '<div class="book-inter-title">交互绘卦版（依原书图3-8 复原）</div>' +
      '<div class="zh-pan-list">' +
        '<div class="zh-pan-block"><h4>1 · 顺时针旋转的天盘图</h4>' + zhiriPanMarkup('tian') +
          '<p class="cg-cap">原书图3-8「伏羲初始卦序太极图·神农归藏历分卦值日图」天盘（顺时针旋转）：外圈四正卦上坤（冬至）、下乾（夏至）、右泰（春分）、左否（秋分）；内环六十卦（复起、剥终，每卦 6° 当 6 爻 6 日）；其内为自节气圆环向外的一周 360 条芒线（一日一爻一条，节气界长芒、候界中芒），再内为二十四节气内圈（自冬至起顺时针一周），中心太极含阴阳鱼眼；圈外四正卦象缩为半幅，可点击画卦。</p></div>' +
        '<div class="zh-pan-block"><h4>2 · 逆时针旋转的地盘图</h4>' + zhiriPanMarkup('di') +
          '<p class="cg-cap">原地盘（逆时针旋转）：乾坤易位（上乾、下坤），右泰、左否不变；内环六十卦与天盘<b>镜像逆排</b>——乾正顶（右邻夬、左邻姤），自乾起顺时针逐卦<b>递减</b>（夬、大有、大壮……直至复、剥、比……姤）；二十四节气自夏至起逆时针一周，与天盘阴阳相错；中心太极为天盘以水平线为轴上下翻折的镜像（非旋转），亦含阴阳鱼眼；圈外四正卦象同缩半幅、可点击画卦。</p></div>' +
      '</div>' +
      '<p class="extra-hint">两张图依原书图3-8 复原（天盘图顺时针旋转、地盘图逆时针旋转，即「天左旋，地右旋」）：<b>内环六十卦（切向六爻，天盘复起剥终、地盘乾起姤终）</b>、<b>节气芒线一周 360 条（以圆环为起点向外，24 节气 × 15 日，对应 60 卦 × 6 爻）</b>、<b>二十四节气内圈</b>、<b>中心太极（阴阳鱼眼；地盘为上下翻折镜像）</b>、<b>圈外四正卦（坤、乾、泰、否，卦象半幅）</b>。原书曰：冬至坤卦之时，太阳位于南回归线上空；夏至乾卦之时，太阳位于北回归线上空；春分泰卦、秋分否卦之时，太阳位于赤道上空。内环六十卦与圈外四正卦默认灰度，只有画卦成卦（六爻填满稍候一秒落图）后才点亮为阳爻朱砂红、阴爻墨黑；点击任一卦位（环内或圈外四正）填入本页上方画卦区，已点亮的卦位点击即取消显示、恢复灰度，可重新画卦。天盘自冬至起顺时针、地盘自夏至起逆时针，二十四节气各一周；四正卦只在圈外出现一次，不与内环重复。</p>' +
      fuxiDutyTableMarkup();
  }

  // 十二辟卦：按原书图4-5「十二地支分名值月图」、图4-6「伏羲十二辟卦功能图」排布交互画卦图
  // 沿用分卦值日钟面画卦样板（默认灰度、成卦点亮、点击已点亮卦位恢复灰度），取消时钟计时
  var BIXIA_NOS = [2, 24, 19, 11, 34, 43, 1, 44, 33, 12, 20, 23]; // 子坤起顺时针至亥剥
  var BIXIA_SHORT = ['坤', '复', '临', '泰', '大壮', '夬', '乾', '姤', '遁', '否', '观', '剥'];
  // 七十二候（自冬至起，每节气三候、每候五日；依《月令七十二候集解》与书图4-6）
  var BIXIA_HOU = [
    '蚯蚓结','麋角解','水泉动', '雁北乡','鹊始巢','雉始雊', '鸡始乳','征鸟厉疾','水泽腹坚',
    '东风解冻','蛰虫始振','鱼上冰', '獭祭鱼','鸿雁来','草木萌动', '桃始华','仓庚鸣','鹰化为鸠',
    '玄鸟至','雷乃发声','始电', '桐始华','田鼠化为鴽','虹始见', '萍始生','鸣鸠拂其羽','戴胜降于桑',
    '蝼蝈鸣','蚯蚓出','王瓜生', '苦菜秀','靡草死','麦秋至', '螳螂生','鵙始鸣','反舌无声',
    '鹿角解','蜩始鸣','半夏生', '温风至','蟋蟀居宇','鹰始鸷', '腐草为萤','土润溽暑','大雨时行',
    '凉风至','白露降','寒蝉鸣', '鹰乃祭鸟','天地始肃','禾乃登', '鸿雁来','玄鸟归','群鸟养羞',
    '雷始收声','蛰虫坯户','水始涸', '鸿雁来宾','雀入大水为蛤','菊有黄华', '豺乃祭兽','草木黄落','蛰虫咸俯',
    '水始冰','地始冻','雉入大水为蜃', '虹藏不见','天气上升地气下降','闭塞而成冬', '鹖鴠不鸣','虎始交','荔挺出'
  ];
  // 中心「太阳历计算尺」：12 扇区 × 6 层 = 72 格，按十二辟卦六爻（初爻在内、上爻在外）阴墨阳白消长成螺旋
  function bixiaSpiralMarkup(rMax) {
    var s = '', rings = 6, step = rMax / rings;
    for (var i = 0; i < 12; i++) {
      var g = GUA.find(function (x) { return x.no === BIXIA_NOS[i]; });
      if (!g) continue;
      for (var y = 0; y < rings; y++) {
        var r1 = y * step, r2 = (y + 1) * step, a1 = i * 30 - 15, a2 = a1 + 30;
        var col = g.bits[y] ? '#faf7ef' : FZ_INK;
        if (y === 0) {
          var p1 = fzPt(r2, a1), p2 = fzPt(r2, a2);
          s += '<path d="M560 670L' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
            'A' + r2.toFixed(2) + ' ' + r2.toFixed(2) + ' 0 0 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2) + 'Z" fill="' + col + '"/>';
        } else {
          s += '<path d="' + fzArcPath(r1, r2, a1, a2) + '" fill="' + col + '"/>';
        }
      }
    }
    for (var y = 1; y <= rings; y++) {
      s += '<circle cx="560" cy="670" r="' + (y * step).toFixed(2) + '" fill="none" stroke="' + (y === rings ? FZ_INK : '#8c8375') +
        '" stroke-width="' + (y === rings ? 1.4 : .7) + '"/>';
    }
    for (var i = 0; i < 12; i++) {
      var p = fzPt(rMax, i * 30 - 15);
      s += '<line x1="560" y1="670" x2="' + p[0].toFixed(2) + '" y2="' + p[1].toFixed(2) + '" stroke="#8c8375" stroke-width=".7"/>';
    }
    return s;
  }
  function bixiaDialMarkup(kind) {
    var isFunc = kind === 'func'; // 图4-5 分名值月图 / 图4-6 功能图
    var doneArr = done6Of('bixia'), byId = {};
    GUA.forEach(function (g) { byId[g.id] = g; });
    var s = '<svg class="fz-dial zh-dial" viewBox="-140 -30 1400 1390" role="img" aria-label="' +
      (isFunc ? '伏羲十二辟卦功能图' : '十二地支分名值月图') + '">';
    var rSpiral = isFunc ? 190 : 232;
    s += bixiaSpiralMarkup(rSpiral);
    // 十二地支 + 十二辟卦（子坤正顶、午乾正底、卯泰正右、酉否正左）：默认灰度、成卦点亮、点击画卦
    var rBar0 = isFunc ? 256 : 266, barStep = isFunc ? 7.5 : 13, halfLen = isFunc ? 22 : 30;
    var rName = isFunc ? 238 : 354, fName = isFunc ? 18 : 20;
    var rDizhi = isFunc ? 212 : 408, fDizhi = isFunc ? 17 : 22;
    var rHit1 = isFunc ? 200 : 232, rHit2 = isFunc ? 300 : 446;
    for (var i = 0; i < 12; i++) {
      var a = i * 30, g = byId[GUA.find(function (x) { return x.no === BIXIA_NOS[i]; }).id];
      var isLit = doneArr.indexOf(g.id) !== -1, bars = '';
      for (var y = 0; y < 6; y++) {
        var r = rBar0 + y * barStep;
        var da = halfLen / r / FZ_RAD, ga = 2.5 / r / FZ_RAD;
        var cls = g.bits[y] ? 'fz-bar yang' : 'fz-bar yin';
        bars += g.bits[y]
          ? '<path d="' + fzArcLine(r, a - da, a + da) + '" class="' + cls + '"/>'
          : '<path d="' + fzArcLine(r, a - da, a - ga) + '" class="' + cls + '"/>' +
            '<path d="' + fzArcLine(r, a + ga, a + da) + '" class="' + cls + '"/>';
      }
      var np = fzPt(rName, a), dp = fzPt(rDizhi, a);
      var rot = a + (a > 90 && a < 270 ? 180 : 0);
      var nm = '<text x="' + np[0].toFixed(2) + '" y="' + (np[1] + fName * .35).toFixed(2) +
        '" class="fz-gua-name" font-size="' + fName + '" font-weight="500' +
        '" text-anchor="middle" transform="rotate(' + rot + ' ' + np[0].toFixed(2) + ' ' + np[1].toFixed(2) + ')">' +
        BIXIA_SHORT[i] + '</text>';
      var dz = '<text x="' + dp[0].toFixed(2) + '" y="' + (dp[1] + fDizhi * .35).toFixed(2) +
        '" fill="' + FZ_INK + '" font-size="' + fDizhi + '" font-weight="500' +
        '" text-anchor="middle" transform="rotate(' + rot + ' ' + dp[0].toFixed(2) + ' ' + dp[1].toFixed(2) + ')">' +
        DIZHI[i] + '</text>';
      s += '<g class="fz-gua' + (isLit ? ' lit' : '') + '" data-gua="' + g.id + '" tabindex="0" role="button" title="' +
        escapeHtml(DIZHI[i] + ' · ' + g.name) + '">' +
        '<path d="' + fzArcPath(rHit1, rHit2, a - 15, a + 15) + '" class="fz-hit"/>' + bars + nm + dz + '</g>';
    }
    if (!isFunc) {
      // 图4-5：十二扇区分隔线与外缘
      s += '<circle cx="560" cy="670" r="446" class="fz-rim"/>';
      for (var q = 0; q < 12; q++) {
        var b1 = fzPt(rSpiral, q * 30 - 15), b2 = fzPt(446, q * 30 - 15);
        s += '<line x1="' + b1[0].toFixed(2) + '" y1="' + b1[1].toFixed(2) + '" x2="' + b2[0].toFixed(2) + '" y2="' + b2[1].toFixed(2) +
          '" stroke="#d9cfba" stroke-width=".8"/>';
      }
      return s + '</svg>';
    }
    // 图4-6：72 候环（加宽栏位、放大候名字号）→ 24 节气内圈（放大）→ 360 芒线 → 四周八方标识
    var rHou0 = 300, rHou1 = 416;
    s += '<circle cx="560" cy="670" r="' + rHou0 + '" class="fz-rim"/>';
    s += '<circle cx="560" cy="670" r="' + rHou1 + '" fill="none" stroke="' + FZ_INK + '" stroke-width="1.2"/>';
    for (var hi = 0; hi < 72; hi++) {
      var ha = hi * 5, aCen = ha + 2.5;
      var d1 = fzPt(rHou0, ha), d2 = fzPt(rHou1, ha);
      s += '<line x1="' + d1[0].toFixed(2) + '" y1="' + d1[1].toFixed(2) + '" x2="' + d2[0].toFixed(2) + '" y2="' + d2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="' + (hi % 3 === 0 ? 1.2 : .6) + '"/>';
      var chars = BIXIA_HOU[hi].split('');
      var stepC = Math.min(17, 108 / chars.length), fsC = Math.min(15, stepC * .9);
      // 首字中心距外圈 rHou1 留 16px：字高 15（半高 7.5）＋基线居中偏移，
      // 字顶约在 rHou1−8.5 处，不再越过 r=416 圆环被「吃掉」；整串向内仍有充足空间。
      chars.forEach(function (ch, ci) {
        var pt = fzPt(rHou1 - 16 - ci * stepC, aCen);
        s += '<text x="' + pt[0].toFixed(2) + '" y="' + (pt[1] + fsC * .35).toFixed(2) + '" fill="' + FZ_INK +
          '" font-size="' + fsC.toFixed(1) + '" text-anchor="middle" transform="rotate(' + aCen.toFixed(2) +
          ' ' + pt[0].toFixed(2) + ' ' + pt[1].toFixed(2) + ')">' + ch + '</text>';
      });
    }
    var rTerm0 = rHou1, rTerm1 = 476, rTerm = (rTerm0 + rTerm1) / 2;
    s += '<circle cx="560" cy="670" r="' + rTerm1 + '" fill="none" stroke="' + FZ_INK + '" stroke-width="1.3"/>';
    for (var k = 0; k < 24; k++) {
      var a = k * 15 + 7.5, ab = k * 15;
      var t1 = fzPt(rTerm0, ab), t2 = fzPt(rTerm1, ab);
      s += '<line x1="' + t1[0].toFixed(2) + '" y1="' + t1[1].toFixed(2) + '" x2="' + t2[0].toFixed(2) + '" y2="' + t2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="1.3"/>';
      var tp = fzPt(rTerm, a), trot = a + (a > 90 && a < 270 ? 180 : 0);
      s += '<text x="' + tp[0].toFixed(2) + '" y="' + (tp[1] + 7).toFixed(2) + '" class="fz-term" data-term="' + JIEQI_DONGZHI[k] +
        '" fill="' + FZ_INK + '" font-size="21" font-weight="600' +
        '" text-anchor="middle" transform="rotate(' + trot + ' ' + tp[0].toFixed(2) + ' ' + tp[1].toFixed(2) + ')">' +
        JIEQI_DONGZHI[k] + '</text>';
    }
    for (var li = 0; li < 360; li++) {
      var jie = li % 15 === 0, hou = li % 5 === 0;
      var h1 = fzPt(rTerm1, li), h2 = fzPt(jie ? 526 : hou ? 514 : 504, li);
      s += '<line x1="' + h1[0].toFixed(2) + '" y1="' + h1[1].toFixed(2) + '" x2="' + h2[0].toFixed(2) + '" y2="' + h2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="' + (jie ? 1.9 : hou ? 1.25 : .75) + '"/>';
    }
    // 四周八方标识：北（冬至正上）、东北、东（春分正右）、东南、南（夏至正下）、西南、西（秋分正左）、西北
    var BAFANG = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
    BAFANG.forEach(function (lbl, bi) {
      var ba = bi * 45, bp = fzPt(562, ba), brot = ba + (ba > 90 && ba < 270 ? 180 : 0);
      s += '<text x="' + bp[0].toFixed(2) + '" y="' + (bp[1] + 11).toFixed(2) + '" class="fz-bafang" fill="' + FZ_INK +
        '" font-size="' + (lbl.length === 1 ? 34 : 30) + '" font-weight="700" letter-spacing="2"' +
        '" text-anchor="middle" transform="rotate(' + brot + ' ' + bp[0].toFixed(2) + ' ' + bp[1].toFixed(2) + ')">' + lbl + '</text>';
    });
    return s + '</svg>';
  }
  function bixiaPanelsMarkup() {
    return '<div class="book-inter-title">交互绘卦版（依原书图4-5、图4-6 排布）</div>' +
      '<div class="zh-pan-list">' +
        '<div class="zh-pan-block"><h4>1 · 十二地支分名值月图（原书图4-5）</h4>' + bixiaDialMarkup('month') +
          '<p class="cg-cap">原书图4-5「十二地支分名值月图：太阳历计算尺」（书页188）：十二辟卦居内圈，十二地支围外圈，两者逐一对应；子坤正顶（冬至·六阴）、丑复、寅临、卯泰正右（春分）、辰大壮、巳夬、午乾正底（夏至·六阳）、未姤、申遁、酉否正左（秋分）、戌观、亥剥。十二地支十二等分太阳一年周行的区间，每支各占 30°；中心为 12 扇区 × 6 层的阴阳消长计算尺。十二卦位默认灰度，成卦后点亮，可点击画卦。</p></div>' +
        '<div class="zh-pan-block"><h4>2 · 伏羲十二辟卦功能图（原书图4-6）</h4>' + bixiaDialMarkup('func') +
          '<p class="cg-cap">原书图4-6「伏羲十二辟卦功能图」：自内向外为中心阴阳消长螺旋计算尺 → 十二地支与十二辟卦（每卦 6 爻）→ 七十二候栏（每候 5 日，候名沿径向排布）→ 二十四节气内圈（冬至正顶顺时针一周，每节气 15 日）→ 自圆环向外一周 360 条芒线（一日一条，节气界长芒、候界中芒），四周标<b>北、东北、东、东南、南、西南、西、西北</b>八方。每卦分为下卦、上卦，分别对应太阳历每月二节气；下卦对应上半月一节气十五日，上卦对应下半月一节气十五日；三爻分别对应一节气三物候，一爻对应一物候五日。合计二十四节气、七十二物候、三百六十日。</p></div>' +
      '</div>' +
      '<p class="extra-hint">两张图依《伏羲之道》图4-5（书页188）、图4-6 排布：<b>中心十二扇区六层阴阳消长计算尺</b>、<b>十二地支与十二辟卦（子坤正顶、午乾正底、卯泰正右、酉否正左）</b>、<b>七十二候与二十四节气内圈、四周八方标识</b>、<b>自圆环向外一周 360 条节气芒线</b>。十二辟卦默认灰度，只有画卦成卦（六爻填满稍候一秒落图）后才点亮为阳爻朱砂红、阴爻墨黑；点击任一卦位填入本页上方画卦区，已点亮的卦位点击即取消显示、恢复灰度，可重新画卦。丑复至巳夬为阳息（太阳北移、「归」），未姤至亥剥为阴消（太阳南移、「藏」）；张远山谓「辟训开辟」，十二辟卦即开辟太阳北归南藏、圭影南缩北伸的十二分阶，每阶长度不等，非均匀「十二月卦」。</p>';
  }

  // 十二辟卦专属解读：画出对应辟卦后，右侧「解读」栏主要讲其值月逻辑（地支月、正对中气、所辖二气六候、阴阳消息与图位）
  var BIXIA_POS = ['正北（正上）', '北偏东', '东北', '正东（正右）', '东偏南', '东南',
    '正南（正下）', '南偏西', '西南', '正西（正左）', '西偏北', '西北'];
  var BIXIA_YAO_NAMES = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
  function bixiaReadingMarkup(id, obj) {
    var idx = -1;
    for (var i = 0; i < 12; i++) {
      var gg = GUA.find(function (x) { return x.no === BIXIA_NOS[i]; });
      if (gg && gg.id === id) { idx = i; break; }
    }
    // 原书逐卦取象详释（折叠附后，不喧宾夺主）
    var rawHtml = '';
    if (obj.reading && typeof obj.reading === 'object') {
      var det = '<div class="reading-detail">';
      for (var k = 0; k < READING_LABELS.length; k++) {
        det += '<section class="reading-item"><h3>' + (k + 1) + '. ' + escapeHtml(READING_LABELS[k]) + '</h3>' +
          '<p>' + escapeHtml(obj.reading[k] || '') + '</p></section>';
      }
      det += '</div>';
      rawHtml = '<details class="bixia-src"><summary>原书逐卦取象详释（张远山《伏羲之道》第三章 · 书页155–167）</summary>' + det + '</details>';
    }
    if (idx === -1) {
      return '<div class="reading-top"><div class="gua-symbol">' + obj.symbol + '</div><div>' +
          '<p class="gua-title">' + escapeHtml(obj.name) + '</p>' +
          '<p class="gua-meta">文王卦序 ' + obj.no + '　·　阳爻 ' + obj.yang + '　·　不在十二辟卦之列</p>' +
        '</div></div>' +
        '<div class="bixia-non"><b>此卦不主值月。</b>十二辟卦（十二消息卦）只有十二个：' +
        BIXIA_SHORT.map(function (nm, j) { return DIZHI[j] + '·' + nm; }).join('、') +
        '。十二辟卦是太阳历的「月层级」标尺：一卦值一地支月（30 日），正对一个中气，下卦主中气三候、上卦主其后的节三候，六爻应六候三十日；其余五十二卦属分卦值日的「日层级」（六十卦三百六十爻，一爻一日）。请画出十二辟卦之一，此处即显示其值月逻辑。</div>' + rawHtml;
    }
    var dz = DIZHI[idx], termA = JIEQI_DONGZHI[idx * 2], termB = JIEQI_DONGZHI[idx * 2 + 1];
    var bits = obj.id.split(''), hou = BIXIA_HOU.slice(idx * 6, idx * 6 + 6);
    var yang = obj.yang, pos = BIXIA_POS[idx], ang = idx * 30;
    var msg, phase, msgItem;
    if (idx === 0) {
      msg = '六阴 · 阴极阳生';
      phase = '坤为阴消第 6 阶（六阴）之终，亦是阳息之始：冬至一阳来复，复卦初阳为新年第一日。';
    } else if (idx <= 5) {
      msg = '阳息第 ' + idx + ' 阶 · ' + idx + '阳' + (6 - idx) + '阴';
      phase = '属阳息（太阳北归，「归」）：自复一阳逐爻生至夬五阳，阳爻自下而上递生，太阳北行、圭影渐短。';
    } else if (idx === 6) {
      msg = '六阳 · 阳极阴生';
      phase = '乾为阳息第 6 阶（六阳）之极，亦是阴消之始：夏至一阴始姤，太阳北至而将南返，圭影最短。';
    } else {
      msg = '阴消第 ' + (idx - 6) + ' 阶 · ' + (idx - 6) + '阴' + (12 - idx) + '阳';
      phase = '属阴消（太阳南藏，「藏」）：自姤一阴逐爻生至剥五阴，阴爻自下而上递生，太阳南行、圭影渐长。';
    }
    if (idx === 3 || idx === 9) {
      msgItem = '三阳三阴，阴阳均平，为十二辟卦中的<b>四正卦</b>之一，正对' + (idx === 3 ? '春分' : '秋分') + '（二分）。';
    } else if (idx === 0 || idx === 6) {
      msgItem = (idx === 0 ? '六阴之极，正对冬至（北）' : '六阳之极，正对夏至（南）') + '，为十二辟卦中的<b>四正卦</b>之一。';
    } else {
      msgItem = yang + ' 阳 ' + (6 - yang) + ' 阴、' + (6 - Math.min(yang, 6 - yang)) + ' 爻不变，正对中气 ' + termA + '。';
    }
    // 六爻六候：每爻一候五日，下卦三爻主中气三候，上卦三爻主节三候
    var yaoHtml = '<section class="reading-item bixia-wide"><h3>六爻六候 · 一爻一候五日，六爻三十日</h3><div class="bixia-yao">';
    for (var y = 0; y < 6; y++) {
      var isYang = bits[y] === '1';
      var term = y < 3 ? termA : termB;
      var seg = y < 3 ? '下卦' : '上卦';
      var ci = y % 3;
      yaoHtml += '<div class="bixia-yao-row' + (isYang ? '' : ' yin') + '">' +
        '<b aria-hidden="true">' + (isYang ? '<i class="yang"></i>' : '<i class="yin"></i><i class="yin"></i>') + '</b>' +
        '<span>' + BIXIA_YAO_NAMES[y] + ' · ' + seg + '</span>' +
        '<em>' + term + (ci === 0 ? '初候' : ci === 1 ? '二候' : '三候') + ' ' + hou[y] +
        '（第 ' + (y * 5 + 1) + '–' + (y * 5 + 5) + ' 日）</em></div>';
    }
    yaoHtml += '</div></section>';
    var idxChips = '<div class="bixia-read-idx" aria-label="十二辟卦次第（自子坤顺时针至亥剥）">' +
      BIXIA_SHORT.map(function (nm, j) {
        return '<span' + (j === idx ? ' class="cur"' : '') + '>' + DIZHI[j] + '·' + nm + '</span>';
      }).join('') + '</div>';
    return '<div class="reading-top"><div class="gua-symbol">' + obj.symbol + '</div><div>' +
        '<p class="gua-title">' + escapeHtml(obj.name) + ' · 值' + dz + '月</p>' +
        '<p class="gua-meta">十二辟卦第 ' + (idx + 1) + ' 卦（自子坤起顺时针）　·　正对中气 ' + termA +
        '　·　阳爻 ' + yang + '　·　爻序 ' + obj.id + '</p>' +
      '</div></div>' +
      idxChips +
      '<div class="bixia-summary">' +
        '<div><small>地支月</small><b>' + dz + '月</b></div>' +
        '<div><small>正对中气</small><b>' + termA + '</b></div>' +
        '<div><small>所辖二气</small><b>' + termA + ' · ' + termB + '</b></div>' +
        '<div><small>阴阳消息</small><b>' + msg + '</b></div>' +
      '</div>' +
      '<div class="reading-detail">' +
        '<section class="reading-item"><h3>值月逻辑 · 一卦一月，两气六候三十日</h3>' +
          '<p><b>' + dz + '月</b>自中气 <b>' + termA + '</b> 起算，一卦值一月 30 日，恰领两气——<b>' + termA +
          '（中气）</b>与<b>' + termB + '</b>（节）。下卦（初、二、三爻）主 ' + termA + ' 三候，上卦（四、五、上爻）主 ' +
          termB + ' 三候；每爻主一候 5 日，六爻六候合 30 日。卦位正对中气 <b>' + termA + '</b>（钟面 ' + ang + '°，' + pos + '）。</p></section>' +
        '<section class="reading-item"><h3>阴阳消息 · ' + msg + '</h3>' +
          '<p>' + phase + '</p><p>' + msgItem + '</p></section>' +
        yaoHtml +
        '<section class="reading-item"><h3>图位 · 图4-5 值月图与图4-6 功能图</h3>' +
          '<p>原书图4-5「十二地支分名值月图」：十二地支与十二辟卦向心环绕，' + dz + '·' + BIXIA_SHORT[idx] +
          ' 居钟面 ' + ang + '°（' + pos + '）。中心「太阳历计算尺」12 扇区 × 6 层共 72 格，第 ' + (idx + 1) +
          ' 扇区（自子起顺时针）自内而外的六层，正是此卦初爻至上爻的阴阳记录。图4-6 向外再加七十二候栏、二十四节气内圈与 360 条日芒，应七十二物候、二十四节气、三百六十日。</p></section>' +
        '<section class="reading-item"><h3>分阶辨析 · 月层级与日层级不同</h3>' +
          '<p>张远山指出，十二辟卦为七集六阶中抽取的十二个「分阶标志」，爻动分阶、兼及天文，每阶长度不等，并非通行均匀的「十二月卦」。本页一卦一月是太阳历的<b>月层级</b>标尺；分卦值日「六十卦 360 爻、1 爻 1 日」是<b>日层级</b>，两套层级各司其职、不可混用。</p></section>' +
      '</div>' +
      '<p class="bixia-read-note">此处随所画之卦即时切换：画出任一辟卦，即显示其值月逻辑。</p>' +
      rawHtml;
  }

  // ===== 图5-13 正二进制六十四卦方圆图（张远山原创，书页230）=====
  // 正二进制三爻序（初爻→上爻，阳=1）：坤000、震100、坎010、兑110、艮001、离101、巽011、乾111；
  // 按「上爻为高位」读数即 坤000 震001 坎010 兑011 艮100 离101 巽110 乾111。
  function zhengRev3(v) {
    return parseInt(v.toString(2).padStart(3, '0').split('').reverse().join(''), 2);
  }
  function zhengGuaId(r, c) {
    var lower = zhengRev3(c).toString(2).padStart(3, '0'); // 下卦：初→上
    var upper = zhengRev3(r).toString(2).padStart(3, '0'); // 上卦：初→上
    return lower + upper;
  }
  function zhengBinarySeq() {
    var seq = [];
    for (var k = 0; k < 64; k++) seq.push(zhengGuaId(Math.floor(k / 8), k % 8));
    return seq;
  }
  // 图5-13 圆图：自正顶稍右起顺时针，右半 0→31、左半 63→32（正二进制方图卦号）
  function zhengCircleSeq() {
    var seq = [];
    for (var k = 0; k < 64; k++) {
      var n = k < 32 ? k : 95 - k;
      seq.push(zhengGuaId(Math.floor(n / 8), n % 8));
    }
    return seq;
  }
  // 圆图：64 卦依正二进制卦序向心环绕（八卦方位上北下南、左西右东），卦象初爻在内、上爻在外
  function zhengCircleMarkup() {
    var seq = zhengCircleSeq(), doneArr = done6Of('fangyuan'), byId = {};
    GUA.forEach(function (g) { byId[g.id] = g; });
    var s = '<svg class="fz-dial fy-circle" viewBox="-120 -30 1360 1360" role="img" aria-label="正二进制六十四卦圆图（图5-13）">';
    s += '<circle cx="560" cy="670" r="518" class="fz-rim"/>';
    s += '<circle cx="560" cy="670" r="330" class="fz-rim"/>';
    for (var i = 0; i < 64; i++) {
      var aC = i * 5.625 + 2.8125, aB = i * 5.625;
      var g = byId[seq[i]], isLit = doneArr.indexOf(g.id) !== -1, bars = '';
      var r0 = 420;
      // 每卦占 5.625°（r≈420–470 处格宽约 41–46px）：爻线半弧长固定 14.5px（总 29px），
      // 相邻卦之间留 12–17px 清晰断口，既不像旧版 44px 那样相连，也不致过碎。
      for (var y = 0; y < 6; y++) {
        var r = r0 + y * 10;
        var da = 14.5 / r / FZ_RAD, ga = 2.2 / r / FZ_RAD;
        var cls = g.bits[y] ? 'fz-bar yang' : 'fz-bar yin';
        bars += g.bits[y]
          ? '<path d="' + fzArcLine(r, aC - da, aC + da) + '" class="' + cls + '"/>'
          : '<path d="' + fzArcLine(r, aC - da, aC - ga) + '" class="' + cls + '"/>' +
            '<path d="' + fzArcLine(r, aC + ga, aC + da) + '" class="' + cls + '"/>';
      }
      var np = fzPt(396, aC), bp = fzPt(350, aC);
      var rot = aC + (aC > 90 && aC < 270 ? 180 : 0);
      var bNo = i < 32 ? i : 95 - i;
      var name = '<text x="' + np[0].toFixed(2) + '" y="' + (np[1] + 6).toFixed(2) +
        '" class="fz-gua-name" font-size="17" font-weight="500" text-anchor="middle" transform="rotate(' +
        rot.toFixed(3) + ' ' + np[0].toFixed(2) + ' ' + np[1].toFixed(2) + ')">' + fzShortName(g.name) + '</text>';
      var num = '<text x="' + bp[0].toFixed(2) + '" y="' + (bp[1] + 3.5).toFixed(2) +
        '" fill="#8c8375" font-size="11" text-anchor="middle" transform="rotate(' +
        rot.toFixed(3) + ' ' + bp[0].toFixed(2) + ' ' + bp[1].toFixed(2) + ')">' + bNo + '</text>';
      s += '<g class="fz-gua' + (isLit ? ' lit' : '') + '" data-gua="' + g.id +
        '" tabindex="0" role="button" title="' + escapeHtml(g.name + ' · 正二进制 ' + bNo) + '">' +
        '<path d="' + fzArcPath(335, 510, aB, aB + 5.625) + '" class="fz-hit"/>' + bars + name + num + '</g>';
      var d1 = fzPt(335, aB), d2 = fzPt(510, aB);
      s += '<line x1="' + d1[0].toFixed(2) + '" y1="' + d1[1].toFixed(2) + '" x2="' + d2[0].toFixed(2) + '" y2="' + d2[1].toFixed(2) +
        '" stroke="#d9cfba" stroke-width=".6"/>';
    }
    // 上北下南、左西右东
    [['北', 0], ['东', 90], ['南', 180], ['西', 270]].forEach(function (it) {
      var dp = fzPt(554, it[1]);
      s += '<text x="' + dp[0].toFixed(2) + '" y="' + (dp[1] + 9).toFixed(2) + '" fill="' + FZ_INK +
        '" font-size="28" font-weight="700" text-anchor="middle">' + it[0] + '</text>';
    });
    s += '<circle cx="560" cy="670" r="240" fill="none" stroke="#d9cfba" stroke-width=".8"/>';
    s += '<text x="560" y="648" fill="' + FZ_INK + '" font-size="30" font-weight="600" text-anchor="middle">正二进制</text>';
    s += '<text x="560" y="692" fill="' + FZ_INK + '" font-size="26" font-weight="500" text-anchor="middle">六十四卦圆图</text>';
    s += '<text x="560" y="730" fill="#8c8375" font-size="16" text-anchor="middle">上北下南 · 左西右东 · 卦象冲圆心</text>';
    return s + '</svg>';
  }
  // 方图：行＝上卦（坤宫至乾宫），列＝下卦，均按正二进制序；格内标「卦名＋六位二进制＝数列」
  function zhengMatrix64Markup() {
    var triNames = ['坤', '震', '坎', '兑', '艮', '离', '巽', '乾'];
    var triSyms = ['☷', '☳', '☵', '☱', '☶', '☲', '☴', '☰'];
    var triIds = [];
    for (var i = 0; i < 8; i++) triIds.push(zhengRev3(i).toString(2).padStart(3, '0'));
    var html = '<div class="matrix-scroll"><div class="matrix64 fy-matrix"><div class="m64-head">上＼下</div>';
    triNames.forEach(function (nm, c) {
      html += '<div class="m64-head"><span class="m64-sym">' + triSyms[c] + '</span><span>' + nm + ' ' + c.toString(2).padStart(3, '0') + '</span></div>';
    });
    triNames.forEach(function (nm, r) {
      html += '<div class="m64-head"><span class="m64-sym">' + triSyms[r] + '</span><span>' + nm + '宫 ' + r.toString(2).padStart(3, '0') + '</span></div>';
      for (var c = 0; c < 8; c++) {
        var n = r * 8 + c, id = zhengGuaId(r, c), g = GUA_BY_ID[id];
        var done = curDone6().indexOf(id) !== -1, bits = n.toString(2).padStart(6, '0');
        html += '<button type="button" class="m64-cell' + (done ? ' done' : '') + '" data-gua="' + id +
          '" title="' + escapeHtml(g.name + ' · 正二进制 ' + n + '（' + bits + '）') + '">' +
          '<span class="m64-gua">' + g.symbol + '</span><span class="m64-name">' + shortName(g.name) + '</span>' +
          '<span class="m64-no">' + bits + '=' + n + '</span></button>';
      }
    });
    return html + '</div></div>';
  }
  // 图5-13：圆图与方图上下放置（方图无法嵌入圆圈，依用户要求上下排布）
  // ===== 第五章（下编）伏羲初始卦序探索史与逆／正二进制对照（书页248–311）=====
  function fangyuanHistoryMarkup() {
    var items = [
      ['孔子晚年治易，始悟历法初义', '书页 251'],
      ['帛书属性八宫，初探伏羲卦序', '书页 255'],
      ['孟喜双圈卦序，符合双圈卦数', '书页 266'],
      ['京房伦理八宫，耽溺卜筮人运', '书页 278'],
      ['邵雍先天八宫，中断卦序探索', '书页 288'],
      ['朱熹后天八宫，重排京房八宫', '书页 309'],
      ['结语 · 复原伏羲初义，始于现代考古', '书页 311']
    ];
    var lis = items.map(function (it) {
      return '<li>' + it[0] + ' <span>' + it[1] + '</span></li>';
    }).join('');
    return '<details class="linear-list fy-history"><summary>卦序探索史：下编「伏羲初始卦序探索史」（第五章，书页248–311）</summary>' +
      '<div class="fy-history-body">' +
        '<ol class="fy-timeline">' + lis + '</ol>' +
        '<div class="fy-bin">' +
          '<div class="fy-bin-card"><b>逆二进制 · 邵雍先天方图（图5-11、表5-7）</b><br>以<b>初爻为最高位</b>，阳＝1、阴＝0，故乾 111111＝63、坤 000000＝0，八卦序为乾7 兑6 离5 震4 巽3 坎2 艮1 坤0；方图行（下卦）、列（上卦）皆按「乾兑离震巽坎艮坤」。「六十四卦」页的 8×8 方图即此序（每格卦旁数字为逆二进制值）。例：复（地雷复）＝100000＝32，震（初爻为阳）＝100＝4。</div>' +
          '<div class="fy-bin-card"><b>正二进制 · 张远山（图5-13、表5-11）</b><br>以<b>初爻为最低位</b>，坤 000000＝0 → 乾 111111＝63，八卦序为坤0 震1 坎2 兑3 艮4 离5 巽6 乾7，方图行列皆按「坤震坎兑艮离巽乾」。张远山据表5-11 互换 28 组 56 卦，使圆图 64 卦与方图 64 格同处一个 0–63 的数序；本页圆图（右半 0→31、左半 63→32）与方图即按此排列。例：复＝000001＝1，震（初阳）＝001＝1。</div>' +
        '</div>' +
      '</div>' +
      '<p class="extra-hint">两套编码只是对同一组卦象的数序约定：逆二进制把从下至上的六爻转换为从左至右进位的数列（初爻为最高位），乾 111111＝63、坤 000000＝0，邵雍先天方图（图5-11、表5-7）用之；正二进制反之，从右至左进位（初爻为最低位），坤 000000＝0、乾 111111＝63，张远山「正二进制六十四卦方圆图」（图5-13、表5-11）用之。同一卦在两种编码下所得之数不同（如复：32 对 1；震：4 对 1）。「六十四卦」页方图用逆二进制并标其数，本页方圆图用正二进制。张远山在第五章内容提要指出：战国以降「伏羲象数易」总共排出异于《周易》的四种原创卦序、三种衍生卦序，全都不合阴阳本质、象数二义、爻动原理、太极原理，故两千多年探索伏羲初始卦序未能成功；伏羲初义的复原，始于现代考古（第五章结语）。第六章「伏羲钟」即其总图。</p></details>';
  }

  // ===== 上编「陶器之道，开天辟地」源流年表（第一章 连山历、第二章 归藏历，书页10–120）=====
  function shangbianTimelineMarkup() {
    var chapters = [
      {
        title: '第一章　伏羲连山历（前 6000—前 3000，先仰韶—仰韶）—— 上古四千年伏羲族天文历法史（上）',
        rows: [
          ['前 6000', '先仰韶早', '甘肃大地湾', '伏羲连山历起源', '16'],
          ['前 5200', '先仰韶晚', '陕西宝鸡北首岭', '伏羲连山历东传', '38'],
          ['前 5000', '仰韶初', '陕西西安半坡', '伏羲连山历东传', '40'],
          ['前 5000', '仰韶初', '河南舞阳贾湖', '伏羲连山历东传', '42'],
          ['前 4500', '仰韶早', '河南濮阳西水坡', '伏羲连山历东传', '44'],
          ['前 4000', '仰韶中', '河南洛阳、郑州', '伏羲连山历东传', '48'],
          ['前 3500', '仰韶晚', '江苏邳县大墩子', '伏羲连山历东传', '50'],
          ['前 6000—前 3000', '—', '—', '伏羲连山历的天文学基础：浑天说', '54']
        ]
      },
      {
        title: '第二章　神农归藏历（前 3000—前 2000，龙山期）—— 上古四千年伏羲族天文历法史（下）',
        rows: [
          ['前 3500—前 3000', '仰韶—龙山', '山东莒县陵阳河', '太昊氏、少昊氏为东扩伏羲支族', '64'],
          ['前 3000', '龙山初', '安徽含山凌家滩', '东夷族改造连山历', '75'],
          ['前 2500', '龙山中', '甘肃、青海', '伏羲六十四卦完成', '78'],
          ['前 2500', '龙山中', '河南淮阳平粮台', '太昊氏东都', '84'],
          ['前 2500', '龙山中', '—', '连山历河图转换为归藏历太极图', '87'],
          ['前 2200', '龙山晚', '山西襄汾陶寺', '太极台「浑夕之山」', '99'],
          ['前 2100', '龙山末', '山西襄汾陶寺', '阴阳合历「肥遗盘」', '104'],
          ['前 2000', '龙山终', '—', '黄帝族南下入主中原：炎黄之战', '109'],
          ['尾声', '—', '—', '黄帝族平毁太极台：盖天说取代浑天说、浑夕说', '114'],
          ['结语', '—', '—', '炎黄同族，天下一家；阴阳互补，太极圆满', '120']
        ]
      }
    ];
    var body = '';
    chapters.forEach(function (ch) {
      body += '<tr class="origin-chapter"><td colspan="5">' + ch.title + '</td></tr>';
      ch.rows.forEach(function (r) {
        body += '<tr><td class="og-year">' + r[0] + '</td><td>' + r[1] + '</td><td class="og-place">' + r[2] + '</td><td>' + r[3] + '</td><td class="og-page">' + r[4] + '</td></tr>';
      });
    });
    return '<details class="linear-list sol-origin"><summary>上编「陶器之道，开天辟地」源流年表：伏羲连山历 → 神农归藏历（前 6000—前 2000，书页 10–120）</summary>' +
      '<div class="origin-wrap"><table class="origin-table"><thead><tr><th>年代（约）</th><th>分期</th><th>遗址／地域</th><th>关键进展</th><th>书页</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="extra-hint">上编两章是一条线：<b>第一章 连山历</b>（前 6000—前 3000）起于甘肃大地湾，东传北首岭、半坡、贾湖、西水坡、洛阳郑州、邳县大墩子，其天文学基础为浑天说；<b>第二章 归藏历</b>（前 3000—前 2000）经陵阳河、凌家滩（东夷族改造连山历）→ 甘青（六十四卦完成）→ 平粮台 →「连山历河图转换为归藏历太极图」→ 陶寺太极台「浑夕之山」→ 陶寺「肥遗盘」（阴阳合历），至炎黄之战、黄帝族平毁太极台，盖天说取代浑天说与浑夕说。中编（第三、四章）是这套图像历的卦象复原——本页与各画卦页所据；下编（第五、六章）是卦序源流与伏羲钟。注：括号内为公元前约数，分期（先仰韶—仰韶—龙山）与族属推断为张远山的一家考订，学界另有不同解读。</p></details>';
  }

  function fangyuanMarkup() {
    return '<div class="zh-pan-list">' +
      '<div class="zh-pan-block"><h4>1 · 正二进制六十四卦圆图（图5-13 · 上北下南）</h4>' + zhengCircleMarkup() +
        '<p class="cg-cap">张远山原创「正二进制六十四卦圆图」：自正顶稍右起顺时针，右半依正二进制 0→31、左半 63→32；每卦六爻冲圆心（初爻在内、上爻在外），卦名与正二进制数列沿圆环顺读，四周标北、东、南、西。</p></div>' +
      '<div class="zh-pan-block"><h4>2 · 正二进制六十四卦方图（图5-13 · 8×8）</h4>' + zhengMatrix64Markup() +
        '<p class="cg-cap">行＝上卦（坤宫 000 至乾宫 111），列＝下卦，均按正二进制序「坤、震、坎、兑、艮、离、巽、乾」；格内为六位正二进制数与 0–63 数列（阳＝1、阴＝0），依张远山《伏羲之道》表5-11「邵雍逆二进制六十四卦方图卦数勘误表」互换 28 组 56 卦，与邵雍先天方图卦位互异。</p></div>' +
      '</div>' +
      '<p class="extra-hint">本页依张远山《伏羲之道》<b>图5-13「正二进制六十四卦方圆图」（张远山原创，书页230）</b>分为两图：圆图在上、方图在下。张远山先改邵雍先天圆图为上北下南、左西右东，再将卦象卦名改为冲圆心，最后据表5-11 互换 28 组 56 卦，得正二进制方圆图；卦象按<b>阳＝1、阴＝0</b>编号，坤 000000＝0、复 000001＝1、…、乾 111111＝63。圆图 64 卦与方图 64 格默认灰度，成卦（六爻填满稍候一秒落图）后才点亮为阳爻朱砂红／阴爻墨黑；点击任一卦位可填入本页画卦区，点击已点亮卦位即恢复灰度可重画。</p>';
  }

  // ===== 伏羲钟：复刻「伏羲钟 · 望舒月鉴」钟面布局（全站统一阳爻朱砂红／阴爻墨黑 + 通用画卦交互）=====
  var FZ_CX = 560, FZ_CY = 670, FZ_RAD = Math.PI / 180;
  var FZ_RED = '#a4332f', FZ_INK = '#26221e'; // 与其它画卦页一致：阳爻朱砂、阴爻墨黑（无透明度）
  var FZ_DARK = '#4a4640'; // 顶部「值卦」冠中非当前爻的深灰
  // 十二时辰扇形淡彩（纯色实色、无透明度；子丑寅…顺时针，按四象系传统色取极浅调）
  var FZ_SC_TINT = ['#e9e3d8', '#f0e7d4', '#e7ebdb', '#dfeae3', '#e4ebe0', '#f1e5d7',
    '#f3dcd1', '#f1e6cf', '#efe9d8', '#ece6dc', '#eae2d5', '#e7e3da'];
  var FZ_TWO = {
    '明夷': 1, '大过': 1, '小过': 1, '归妹': 1, '大壮': 1, '小畜': 1, '大有': 1,
    '中孚': 1, '大畜': 1, '既济': 1, '未济': 1, '噬嗑': 1, '同人': 1, '无妄': 1, '家人': 1
  };
  function fzShortName(name) {
    if (name.indexOf('为') !== -1) return name.charAt(0);
    var tail = name.slice(-2);
    return FZ_TWO[tail] ? tail : name.slice(-1);
  }
  function fzPt(r, a) {
    var t = a * FZ_RAD;
    return [FZ_CX + r * Math.sin(t), FZ_CY - r * Math.cos(t)];
  }
  function fzArcPath(r1, r2, a1, a2) {
    if (a2 - a1 > 359.8) a2 = a1 + 359.8;
    var la = (a2 - a1) > 180 ? 1 : 0;
    var p1 = fzPt(r2, a1), p2 = fzPt(r2, a2), p3 = fzPt(r1, a2), p4 = fzPt(r1, a1);
    return 'M' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
      'A' + r2 + ' ' + r2 + ' 0 ' + la + ' 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2) +
      'L' + p3[0].toFixed(2) + ' ' + p3[1].toFixed(2) +
      'A' + r1 + ' ' + r1 + ' 0 ' + la + ' 0 ' + p4[0].toFixed(2) + ' ' + p4[1].toFixed(2) + 'Z';
  }
  function fzArcLine(r, a1, a2) {
    var p1 = fzPt(r, a1), p2 = fzPt(r, a2);
    return 'M' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) +
      'A' + r + ' ' + r + ' 0 0 1 ' + p2[0].toFixed(2) + ' ' + p2[1].toFixed(2);
  }
  function fzQOf(a) { return Math.floor(((((a % 360) + 360) % 360) + 45) % 360 / 90); }
  function fzPad(n) { return (n < 10 ? '0' : '') + n; }

  // 北天极拱极星图：北斗七星（大熊座 α–η）与北极七星（小熊座「小北斗」七亮星，俗称北极七星）
  // 坐标取 J2000 赤经（小时）／赤纬（度）／视星等，按当前真实时刻的地方恒星时实时投影。
  var FZ_BEIDOU = [
    { n: '天枢', ra: 11.0621, dec: 61.7510, mag: 1.79 }, // α UMa Dubhe
    { n: '天璇', ra: 11.0307, dec: 56.3824, mag: 2.37 }, // β UMa Merak
    { n: '天玑', ra: 11.8972, dec: 53.6948, mag: 2.44 }, // γ UMa Phecda
    { n: '天权', ra: 12.2570, dec: 57.0326, mag: 3.31 }, // δ UMa Megrez
    { n: '玉衡', ra: 12.9005, dec: 55.9598, mag: 1.77 }, // ε UMa Alioth
    { n: '开阳', ra: 13.3988, dec: 54.9254, mag: 2.23 }, // ζ UMa Mizar
    { n: '摇光', ra: 13.7923, dec: 49.3133, mag: 1.86 }  // η UMa Alkaid
  ];
  var FZ_BEIDOU_LINKS = [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]];
  var FZ_BEIJIXING = [
    { n: '北极星', ra: 2.5303, dec: 89.2641, mag: 1.98 }, // α UMi 勾陈一（距北天极 0.736°）
    { n: '勾陈二', ra: 17.5369, dec: 86.5863, mag: 4.35 }, // δ UMi Yildun
    { n: '勾陈三', ra: 16.7661, dec: 82.0373, mag: 4.21 }, // ε UMi
    { n: '勾陈四', ra: 15.7343, dec: 77.7945, mag: 4.29 }, // ζ UMi
    { n: '增九', ra: 16.2917, dec: 75.7553, mag: 4.95 },   // η UMi 勾陈增九
    { n: '太子', ra: 15.3455, dec: 71.8340, mag: 3.00 },   // γ UMi 北极一
    { n: '帝', ra: 14.8451, dec: 74.1555, mag: 2.08 }      // β UMi 北极二
  ];
  var FZ_BEIJIXING_LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  // 东八区标准经线 120°E 的地方平恒星时（度）：GMST = 280.46061837 + 360.98564736629 × (JD − J2000)
  function fzLocalSiderealDeg(ms) {
    var d = ms / 86400000 + 2440587.5 - 2451545.0;
    var gmst = ((280.46061837 + 360.98564736629 * d) % 360 + 360) % 360;
    return (gmst + 120) % 360;
  }
  // 面向北天仰望、以北天极为心的极坐标投影：
  // 时角 H = LST − α（向西为正）；东天在右、西天在左，故屏幕角 a = −H；
  // 半径 r = 3.6 × 极距(90° − δ)，最远星「摇光」(40.69°) 落在 r≈146.5，星名不出 r=170 中心圆。
  function fzStarXY(star, lstDeg) {
    var H = ((lstDeg - star.ra * 15) % 360 + 360) % 360;
    return { x: 0, y: 0, a: ((-H) % 360 + 360) % 360, r: (90 - star.dec) * 3.6 };
  }
  function fzStarRadius(mag) { return Math.max(1.8, 4.5 - mag * 0.62); }
  // 赤道坐标 → 地平坐标（观测地取北纬 35° 中原），返回方位角（正北顺时针 0–360°）与高度角
  function fzHorizon(star, lstDeg, latDeg) {
    var H = (lstDeg - star.ra * 15) * FZ_RAD;
    var dec = star.dec * FZ_RAD, phi = latDeg * FZ_RAD;
    var x = -Math.cos(dec) * Math.sin(H);
    var y = Math.sin(dec) * Math.cos(phi) - Math.cos(dec) * Math.sin(phi) * Math.cos(H);
    var z = Math.sin(dec) * Math.sin(phi) + Math.cos(dec) * Math.cos(phi) * Math.cos(H);
    return { az: ((Math.atan2(x, y) / FZ_RAD) % 360 + 360) % 360, alt: Math.asin(Math.max(-1, Math.min(1, z))) / FZ_RAD };
  }
  function fzAzName(az) {
    return ['北', '东北', '东', '东南', '南', '西南', '西', '西北'][Math.round(az / 45) % 8];
  }

  function fuxiClockDialMarkup() {
    var seq = fuxiInitialSeq();
    var order = [seq[63]].concat(seq.slice(0, 63)); // 坤正顶(冬至)，复起，泰正右(春分)、乾正底(夏至)、否正左(秋分)
    var byId = {};
    GUA.forEach(function (g) { byId[g.id] = g; });
    var s = '<svg class="fz-dial" id="fzDial" viewBox="0 0 1120 1260" role="img" aria-label="伏羲钟 · 分卦值日实时钟面">';
    s += '<circle cx="560" cy="670" r="492" class="fz-rim"/>';
    // 外缘四正方位弧：只用墨黑细弧与朱砂四正点，无透明度
    for (var q = 0; q < 4; q++) {
      s += '<path d="' + fzArcLine(492, q * 90 - 44, q * 90 + 44) + '" fill="none" stroke="' + FZ_INK + '" stroke-width="2"/>';
    }
    s += '<path id="fzDutySector" class="fz-duty-sector" fill="none" stroke="' + FZ_RED + '" stroke-width="1.1"/>';
    // 外环：六十四卦（伏羲初始卦序；每卦沿圆周切向排六爻，初爻在内、上爻在外）
    // 与其它画卦页一致：默认全部灰度；画卦成卦（本页记录含此卦 → .lit）后才点亮为阳爻朱砂、阴爻墨黑；
    // 点击已点亮的卦位即取消显示、恢复灰度，可重新画卦。
    order.forEach(function (id, i) {
      var aC = i * 5.625, aB = aC - 2.8125;
      var b1 = fzPt(420, aB), b2 = fzPt(486, aB);
      var g = byId[id], nm = fzShortName(g.name), bars = '';
      var isLit = done6Of('fuxizhong').indexOf(id) !== -1;
      for (var y = 0; y < 6; y++) {
        var r = 433 + y * 8.6;
        var da = 12.5 / r / FZ_RAD, ga = 2.6 / r / FZ_RAD;
        var cls = g.bits[y] ? 'fz-bar yang' : 'fz-bar yin';
        bars += g.bits[y]
          ? '<path d="' + fzArcLine(r, aC - da, aC + da) + '" class="' + cls + '"/>'
          : '<path d="' + fzArcLine(r, aC - da, aC - ga) + '" class="' + cls + '"/>' +
            '<path d="' + fzArcLine(r, aC + ga, aC + da) + '" class="' + cls + '"/>';
      }
      var np = fzPt(414, aC);
      var name = '<text x="' + np[0].toFixed(2) + '" y="' + (np[1] + 4.5).toFixed(2) +
        '" class="fz-gua-name" font-size="14.5' +
        '" font-weight="500" text-anchor="middle" transform="rotate(' + aC + ' ' + np[0].toFixed(2) + ' ' + np[1].toFixed(2) + ')">' + nm + '</text>';
      s += '<g class="fz-gua' + (isLit ? ' lit' : '') + '" data-gua="' + id + '" tabindex="0" role="button" title="' + escapeHtml(g.name) + '">' +
        '<path d="' + fzArcPath(420, 490, aB, aB + 5.625) + '" class="fz-hit"/>' + bars + name + '</g>' +
        '<line x1="' + b1[0].toFixed(2) + '" y1="' + b1[1].toFixed(2) + '" x2="' + b2[0].toFixed(2) + '" y2="' + b2[1].toFixed(2) +
        '" stroke="#d9cfba" stroke-width=".6"/>';
    });
    [0, 16, 32, 48].forEach(function (i) {
      var dp = fzPt(489, i * 5.625);
      s += '<circle cx="' + dp[0].toFixed(2) + '" cy="' + dp[1].toFixed(2) + '" r="2.6" fill="' + FZ_RED + '"/>';
    });
    // 二十四节气 + 七十二候细刻（冬至居正上，单轮顺行；墨黑，当前节气朱砂）
    for (var k = 0; k < 24; k++) {
      var a = k * 15, major = k % 6 === 0, ab = a - 7.5;
      var t1 = fzPt(major ? 316 : 322, ab), t2 = fzPt(338, ab);
      s += '<line x1="' + t1[0].toFixed(2) + '" y1="' + t1[1].toFixed(2) + '" x2="' + t2[0].toFixed(2) + '" y2="' + t2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="' + (major ? 2.4 : 1.2) + '"/>';
      [-2.5, 2.5].forEach(function (hq) {
        var q1 = fzPt(341, a + hq), q2 = fzPt(347, a + hq);
        s += '<line x1="' + q1[0].toFixed(2) + '" y1="' + q1[1].toFixed(2) + '" x2="' + q2[0].toFixed(2) + '" y2="' + q2[1].toFixed(2) +
          '" stroke="' + FZ_INK + '" stroke-width=".8"/>';
      });
      var tp = fzPt(370, a), rot = a + (a > 90 && a < 270 ? 180 : 0);
      s += '<text x="' + tp[0].toFixed(2) + '" y="' + (tp[1] + 5).toFixed(2) + '" class="fz-term" data-term="' + JIEQI_DONGZHI[k] +
        '" fill="' + FZ_INK + '" font-size="' + (major ? 18 : 14.5) +
        '" font-weight="' + (major ? 700 : 400) + '" text-anchor="middle" transform="rotate(' + rot + ' ' + tp[0].toFixed(2) + ' ' + tp[1].toFixed(2) + ')">' +
        JIEQI_DONGZHI[k] + '</text>';
    }
    // 分钟环：360 根秒刻（每根 10 秒）+ 0–59 每分钟数字（统一字号 14）
    for (var si = 0; si < 360; si++) {
      var five = si % 30 === 0, mid = si % 6 === 0;
      var e1 = fzPt(five ? 278 : mid ? 282 : 284, si), e2 = fzPt(five ? 296 : mid ? 292 : 290, si);
      s += '<line class="fz-sec" x1="' + e1[0].toFixed(2) + '" y1="' + e1[1].toFixed(2) + '" x2="' + e2[0].toFixed(2) +
        '" y2="' + e2[1].toFixed(2) + '" stroke="' + FZ_INK + '" stroke-width="' + (five ? 2.2 : mid ? 1.5 : 1) +
        '" stroke-linecap="round"/>';
    }
    for (var m = 0; m < 60; m++) {
      var ma = m * 6, big = m % 15 === 0, mp = fzPt(307, ma);
      s += '<text x="' + mp[0].toFixed(2) + '" y="' + (mp[1] + 5).toFixed(2) + '" class="fz-minnum" fill="' +
        (big ? FZ_RED : FZ_INK) + '" font-size="14" font-weight="500' +
        '" text-anchor="middle">' + m + '</text>';
    }
    // 十二时辰环（子居正上，外移并收薄）：薄环淡彩，纯色面、仅极细内外界弧
    for (var ci = 0; ci < 12; ci++) {
      var c0 = ci * 30 - 15;
      s += '<path d="' + fzArcPath(249, 271, c0 + .4, c0 + 29.6) + '" class="fz-sc-arc" data-sc="' + ci +
        '" fill="' + FZ_SC_TINT[ci] + '"/>';
    }
    [249, 271].forEach(function (rr) {
      s += '<circle cx="560" cy="670" r="' + rr + '" fill="none" stroke="#d9cfba" stroke-width=".55"/>';
    });
    for (var hk = 0; hk < 48; hk++) {
      var hka = hk * 7.5, whole = hk % 2 === 0;
      var k1 = fzPt(249, hka), k2 = fzPt(whole ? 240.5 : 244.5, hka);
      s += '<line x1="' + k1[0].toFixed(2) + '" y1="' + k1[1].toFixed(2) + '" x2="' + k2[0].toFixed(2) + '" y2="' + k2[1].toFixed(2) +
        '" stroke="' + FZ_INK + '" stroke-width="' + (whole ? 1.1 : .7) + '" stroke-linecap="round"/>';
    }
    for (var zi = 0; zi < 12; zi++) {
      var zp = fzPt(260, zi * 30);
      s += '<text x="' + zp[0].toFixed(2) + '" y="' + (zp[1] + 4.2).toFixed(2) +
        '" fill="' + FZ_INK + '" font-size="13" font-weight="600" text-anchor="middle">' + DIZHI[zi] + '</text>';
    }
    // 二十四小时数字（置于时辰环内圈，0 居正上，顺时针 1…23）
    for (var h = 0; h < 24; h++) {
      var ha = h * 15, card = h % 6 === 0, hp = fzPt(221, ha);
      s += '<text class="fz-hour" data-hour="' + h + '" x="' + hp[0].toFixed(2) + '" y="' + (hp[1] + (card ? 7.5 : 6.5)).toFixed(2) +
        '" fill="' + (card ? FZ_RED : FZ_INK) + '" font-size="' + (card ? 21 : 18) +
        '" font-weight="' + (card ? 600 : 500) + '" text-anchor="middle">' + h + '</text>';
    }
    // 中心：北天极拱极星图（北斗七星 · 北极七星，取代原月球与月相）
    s += '<circle cx="560" cy="670" r="193" fill="none" stroke="' + FZ_INK + '" stroke-width="1"/>';
    for (var mj = 0; mj < 8; mj++) {
      var mja = mj * 45, mjMaj = mj % 2 === 0;
      var j1 = fzPt(187, mja), j2 = fzPt(mjMaj ? 200 : 197, mja);
      s += '<line x1="' + j1[0].toFixed(2) + '" y1="' + j1[1].toFixed(2) + '" x2="' + j2[0].toFixed(2) + '" y2="' + j2[1].toFixed(2) +
        '" stroke="' + (mjMaj ? FZ_RED : FZ_INK) + '" stroke-width="' + (mjMaj ? 1.8 : 1) + '"/>';
    }
    // 仰望北天的四个方位：上=上中天（南），右=东天升，下=下中天（北），左=西天落
    [['南·上中天', 0], ['东·升', 90], ['北·下中天', 180], ['西·落', 270]].forEach(function (it) {
      var lp = fzPt(181, it[1]);
      s += '<text x="' + lp[0].toFixed(2) + '" y="' + (lp[1] + 3.5).toFixed(2) + '" fill="' +
        (it[1] === 0 ? FZ_RED : FZ_INK) + '" font-size="10" text-anchor="middle">' + it[0] + '</text>';
    });
    // 动态历法层：节气运行弧为纯色实面、无边框，配朱砂太阳点
    s += '<path id="fzYearArc" fill="' + FZ_RED + '" stroke="none"/>';
    s += '<circle id="fzSunDot" r="4.6" fill="' + FZ_RED + '"/>';
    // 中心星图底盘与动态星层（北天极十字、北斗七星朱砂、北极七星墨黑）
    s += '<g id="fzSky"><circle cx="560" cy="670" r="170" class="fz-sky-bg"/>';
    s += '<line x1="553" y1="670" x2="567" y2="670" stroke="' + FZ_INK + '" stroke-width="1"/>' +
         '<line x1="560" y1="663" x2="560" y2="677" stroke="' + FZ_INK + '" stroke-width="1"/>';
    s += '<g id="fzSkyStars"></g></g>';
    // 时针 / 分针
    s += '<g id="fzHourHand" class="fz-hand"><path d="M560 510 L564.5 654 L563.5 686 L556.5 686 L555.5 654 Z"/></g>';
    s += '<g id="fzMinHand" class="fz-hand fz-hand-min"><path d="M560 402 L563.8 656 L563 688 L557 688 L556.2 656 Z"/></g>';
    s += '<circle cx="560" cy="670" r="8.5" class="fz-hub"/><circle cx="560" cy="670" r="3.2" class="fz-hub-core"/>';
    // 顶部「值 卦」冠：正放当日值日卦，当前值日爻朱砂高亮
    s += '<text x="560" y="22" class="fz-crown-title" text-anchor="middle">值 卦</text>';
    s += '<g id="fzCrownHex"></g><path id="fzCrownMark" class="fz-crown-mark"/>';
    s += '<text id="fzCrownName" x="486" y="90" class="fz-crown-name" text-anchor="end"></text>';
    s += '<text id="fzCrownYao" x="634" y="78" class="fz-crown-yao"></text>';
    s += '<text id="fzCrownSub" x="634" y="102" class="fz-crown-sub"></text>';
    s += '<text id="fzCrownFoot" x="560" y="138" class="fz-crown-foot" text-anchor="middle"></text>';
    return s + '</svg>';
  }
  // 按真实地方恒星时绘制北斗七星（朱砂）与北极七星（墨黑）的连线、星点、星名，并给出斗柄方位
  function fzSkyMarkup(lstDeg) {
    function compute(list) {
      return list.map(function (st) {
        var q = fzStarXY(st, lstDeg);
        var p = fzPt(q.r, q.a);
        return { n: st.n, mag: st.mag, a: q.a, r: q.r, x: p[0], y: p[1], sz: fzStarRadius(st.mag) };
      });
    }
    var bd = compute(FZ_BEIDOU), bj = compute(FZ_BEIJIXING);
    function drawGroup(list, links, col, nameCol, nameSize, labelOff) {
      var out = '';
      links.forEach(function (lk) {
        out += '<line x1="' + list[lk[0]].x.toFixed(2) + '" y1="' + list[lk[0]].y.toFixed(2) +
          '" x2="' + list[lk[1]].x.toFixed(2) + '" y2="' + list[lk[1]].y.toFixed(2) +
          '" stroke="' + col + '" stroke-width="1.4"/>';
      });
      list.forEach(function (p, idx) {
        out += '<circle cx="' + p.x.toFixed(2) + '" cy="' + p.y.toFixed(2) + '" r="' + p.sz.toFixed(2) + '" fill="' + col + '"/>';
        if (idx === 0 && list === bj) {
          // 勾陈一（北极星）：朱砂四芒星标，突出北极中枢
          var x = p.x, y = p.y, k = 9;
          out += '<path d="M' + x.toFixed(2) + ' ' + (y - k).toFixed(2) + 'L' + x.toFixed(2) + ' ' + (y + k).toFixed(2) +
            'M' + (x - k).toFixed(2) + ' ' + y.toFixed(2) + 'L' + (x + k).toFixed(2) + ' ' + y.toFixed(2) +
            '" stroke="' + FZ_RED + '" stroke-width="1.4"/>';
          out += '<text x="' + (x + 13).toFixed(2) + '" y="' + (y - 8).toFixed(2) + '" fill="' + FZ_RED +
            '" font-size="9.5" font-weight="700">' + p.n + '</text>';
        } else {
          var lp = fzPt(p.r + labelOff, p.a + (list === bd ? 4 : 8));
          out += '<text x="' + lp[0].toFixed(2) + '" y="' + (lp[1] + 3).toFixed(2) + '" fill="' + nameCol +
            '" font-size="' + nameSize + '" text-anchor="middle">' + p.n + '</text>';
        }
      });
      return out;
    }
    // 北极七星在内、北斗七星在外，斗魁／斗柄两相对望，随恒星时真实旋转
    var html = drawGroup(bj, FZ_BEIJIXING_LINKS, FZ_INK, FZ_INK, 8.5, 10) +
               drawGroup(bd, FZ_BEIDOU_LINKS, FZ_RED, FZ_RED, 9.5, 11);
    // 斗柄指向：自北天极（钟心）指向摇光的半径方向（陈遵妫「斗建」义：摇光与北极连线所在大圆方向），
    // 在仰望北天的极坐标钟面上顺时针读：上=南(0°)、右=东(90°)、下=北(180°)、左=西(270°)。
    var yg = bd[6];
    var handle = fzHandleDir(yg.a);
    var p1 = fzPt(yg.r + 6, yg.a), p2 = fzPt(158, yg.a);
    var tip = fzPt(167, yg.a), w1 = fzPt(157, yg.a - 2.4), w2 = fzPt(157, yg.a + 2.4);
    html += '<line x1="' + p1[0].toFixed(2) + '" y1="' + p1[1].toFixed(2) + '" x2="' + p2[0].toFixed(2) + '" y2="' + p2[1].toFixed(2) +
      '" stroke="' + FZ_RED + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M' + tip[0].toFixed(2) + ' ' + tip[1].toFixed(2) + 'L' + w1[0].toFixed(2) + ' ' + w1[1].toFixed(2) +
      'L' + w2[0].toFixed(2) + ' ' + w2[1].toFixed(2) + 'Z" fill="' + FZ_RED + '"/>';
    return { html: html, dir: handle.name, ang: handle.ang, card: handle.card, off: handle.off };
  }
  // 钟面方位角 a（0=上·南，顺时针）→ 斗柄所指方向名：0 南、90 东、180 北、270 西
  function fzHandleDir(a) {
    var names = ['南', '东南', '东', '东北', '北', '西北', '西', '西南'];
    return { ang: a, name: names[Math.round(a / 45) % 8] };
  }

  function fuxiClockInfoMarkup() {
    return '<aside class="fz-info">' +
      '<div class="fz-brand">伏羲<span>钟</span><i class="fz-seal">北辰</i></div>' +
      '<div class="fz-sub">北 辰 星 旋 · 分 卦 值 日</div><div class="fz-hr"></div>' +
      '<div class="fz-clock" id="fzClock">--:--:--</div>' +
      '<div class="fz-meta"><span id="fzShichen">--时</span><span id="fzWeek">星期--</span></div>' +
      '<div class="fz-rows">' +
      '<div class="fz-row"><b>公 历</b><span id="fzGreg"></span></div>' +
      '<div class="fz-row"><b>节 气</b><span id="fzTerm"></span></div>' +
      '<div class="fz-row"><b>值 日</b><span id="fzDuty"></span></div>' +
      '<div class="fz-row"><b>星 象</b><span id="fzStar"></span></div>' +
      '</div>' +
      '<p class="fz-note">东八区实时钟面；子初 23:00 换日。中心为仰望北天的拱极星图（北斗七星朱砂、北极七星墨黑），按东经 120° 真实地方恒星时随当前节气时刻旋转；朱砂箭头即斗柄所指（自北天极指向摇光），钟面上=南、右=东、下=北、左=西。外环六十四卦默认灰度，画卦成卦后才点亮，点击已点亮的卦位恢复灰度可重新画卦。</p>' +
      '</aside>';
  }

  // 伏羲钟：左侧历法读数 + 右侧复刻钟面，取代原书图片与旧圆图
  function fuxizhongMarkup() {
    return '<div class="fz-layout">' + fuxiClockInfoMarkup() +
      '<div class="fz-stage">' + fuxiClockDialMarkup() + '</div></div>' +
      '<p class="extra-hint">钟面依《伏羲之道》第六章「伏羲钟」（图6-2，书页315）：外环<b>六十四卦</b>依伏羲初始卦序（坤居冬至正上、复初阳起，泰正右春分、乾正底夏至、否正左秋分），向内依次为<b>二十四节气与七十二候</b>、<b>0–59 分钟数字与 360 秒刻</b>、<b>十二时辰薄环与内圈二十四小时数字</b>、<b>北天极拱极星图（北斗七星与北极七星）</b>，时针分针随东八区时刻运行，顶部「值卦」冠正放当日值日卦与值日爻。张远山设计伏羲钟，在伏羲初始卦序太极图上增加两项：钟面外圈加十二地支，中心加顺时针旋转的北斗七星为指针，兼秒针、分针、时针、日针、节气针，故兼有天文、历法、钟表三种功能。<b>外环六十四卦默认灰度，只有画卦成卦（六爻填满稍候一秒落图）后才点亮为阳爻朱砂红、阴爻墨黑；点击已点亮的卦位即取消显示、恢复灰度，可重新画卦</b>；顶部「值卦」冠只把当日当前值日爻画成朱砂红，其余各爻为深灰。中心星图以北极星（勾陈一，距北天极 0.74°）为轴，<b>北斗七星</b>（大熊座 α–η，朱砂）与<b>北极七星</b>（小熊座七亮星「小北斗」，墨黑）两相对望；按 J2000 赤经赤纬与东经 120° 当前真实地方恒星时投影——仰望北天，上为上中天（南）、右为东天升、下为下中天（北）、左为西天落，两七星相对绕北极星随当前节气与时刻真实旋转。<b>斗柄朝向的考订</b>：《鹖冠子·环流》「斗柄东指，天下皆春；斗柄南指，天下皆夏；斗柄西指，天下皆秋；斗柄北指，天下皆冬」说的是<b>初昏</b>（日没后约二刻半，即 36 分钟，约当戌时）所见的地平方位，不是天球赤道坐标里「天权—摇光永远指东南」的固定方向；陈遵妫《中国天文学史》释「斗建」为<b>摇光与北极连线所在大圆的方向</b>，在仰望北天的极坐标钟面上即<b>自钟心（北天极）指向摇光的半径方向</b>（朱砂箭头），按上南、右东、下北、左西读数。因岁差积累，今日初昏斗柄较古训推迟，二分二至入夜约 21 时（戌时中）斗柄方分别直指东、南、西、北，左侧「星象」栏同时给出此刻实时指向与当令之象（《史记·天官书》「斗为帝车，运于中央，临制四乡，分阴阳，建四时」）。逐日值日依张远山核定：<b>冬至是年终，坤卦上下两个三爻卦各计 1 日（年末二日）；复卦初阳是新年第一日</b>——冬至交节当日 23:00 子初前仍属旧岁年终<b>坤上卦</b>，23:00 子初换日起进入新年，冬至次日全天为第 1 日<b>复初爻</b>；内圈 60 卦 360 爻、1 爻 1 日共 360 日，外圈四正各 1 日、每季 91 日共 364 日；平年「归余于终」坤补 1 日为 365 日，闰年「归余于中」乾补 1 日为 366 日。<b>子时 23:00–01:00（子初 23:00 换日）</b>。逐卦精确日序见「分卦值日」页逐月六十卦值日表；点击钟面外环卦位填入画卦区，已变色的卦位点击即取消重画。</p>';
  }

  // 钟面天文与历法实时驱动（真实节气交节、北斗／北极七星真实方位、值日卦爻）
  var FZ_TERM_CACHE = {};
  function fzTermEvents(year) {
    if (FZ_TERM_CACHE[year]) return FZ_TERM_CACHE[year];
    var lib = window.JsEphemerisLite;
    if (!(lib && lib.getQiShuoYear)) return null;
    try {
      var data = lib.getQiShuoYear(year, {
        utcOffsetMinutes: 480, mode: 'china-astronomical',
        includeSolarTerms: true, lunarPhaseAnglesDeg: []
      });
      var list = [];
      data.events.forEach(function (e) {
        if (e.kind !== 'solar-term') return;
        var t = e.localTime;
        list.push({
          name: e.name,
          ts: Date.UTC(t.year, t.month - 1, t.day, t.hour - 8, t.minute, Math.floor(t.second || 0)),
          label: t.month + '月' + t.day + '日 ' + fzPad(t.hour) + ':' + fzPad(t.minute)
        });
      });
      list.sort(function (a, b) { return a.ts - b.ts; });
      FZ_TERM_CACHE[year] = list;
      return list;
    } catch (err) { return null; }
  }
  function startFuxiClock() {
    var lastCrownKey = '', lastSecSlot = -1;
    function tick() {
      if (state.tab !== 'fuxizhong') return;
      var dial = document.getElementById('fzDial');
      if (!dial) return;
      var now = new Date(), ts = now.getTime(), p = shanghaiParts(ts);
      var hourAngle = ((p.h + p.mi / 60 + p.s / 3600) % 24) * 15;
      var minAngle = (p.mi + p.s / 60) * 6;
      var hh = document.getElementById('fzHourHand'), mh = document.getElementById('fzMinHand');
      if (hh) hh.setAttribute('transform', 'rotate(' + hourAngle.toFixed(2) + ' 560 670)');
      if (mh) mh.setAttribute('transform', 'rotate(' + minAngle.toFixed(2) + ' 560 670)');
      // 已过秒刻朱砂、未过墨黑，整点重置（无透明度）
      var secSlot = Math.floor((p.mi * 60 + p.s) / 10);
      if (secSlot !== lastSecSlot) {
        lastSecSlot = secSlot;
        dial.querySelectorAll('.fz-sec').forEach(function (node, i) {
          node.setAttribute('stroke', i <= secSlot ? FZ_RED : FZ_INK);
        });
      }
      var scIdx = Math.floor(((p.h + 1) % 24) / 2);
      dial.querySelectorAll('.fz-hour').forEach(function (n) {
        n.classList.toggle('cur', +n.getAttribute('data-hour') === p.h);
      });
      dial.querySelectorAll('.fz-sc-arc').forEach(function (n) {
        n.classList.toggle('cur', +n.getAttribute('data-sc') === scIdx);
      });
      // 真实节气交节（东八区）与冬至起算的伏羲太阳历日序
      var all = (fzTermEvents(p.y - 1) || []).concat(fzTermEvents(p.y) || [], fzTermEvents(p.y + 1) || []);
      var curTerm = null, nextTerm = null, dongzhi = null, dayIdx = fuxiDayIndexOf(ts);
      for (var i = 0; i < all.length; i++) {
        if (fuxiDayIndexOf(all[i].ts) <= dayIdx) {
          curTerm = all[i];
          if (all[i].name === '冬至') dongzhi = all[i];
        } else if (!nextTerm) { nextTerm = all[i]; break; }
      }
      var termName = curTerm ? curTerm.name : JIEQI_DONGZHI[0];
      dial.querySelectorAll('.fz-term').forEach(function (n) {
        n.classList.toggle('cur', n.getAttribute('data-term') === termName);
      });
      var termIdx = JIEQI_DONGZHI.indexOf(termName);
      var frac = (curTerm && nextTerm) ? Math.max(0, Math.min(1, (ts - curTerm.ts) / (nextTerm.ts - curTerm.ts))) : 0;
      var sunAngle = ((termIdx < 0 ? 0 : termIdx) + frac) * 15;
      var yearArc = document.getElementById('fzYearArc'), sunDot = document.getElementById('fzSunDot');
      if (yearArc) yearArc.setAttribute('d', fzArcPath(332, 340, 0, Math.max(.01, sunAngle)));
      if (sunDot) { var sp = fzPt(336, sunAngle); sunDot.setAttribute('cx', sp[0].toFixed(2)); sunDot.setAttribute('cy', sp[1].toFixed(2)); }
      // 北斗七星与北极七星的真实方位（东经 120° 地方恒星时，随当前节气时刻实时旋转）
      var lstDeg = fzLocalSiderealDeg(ts), sky = fzSkyMarkup(lstDeg);
      var skyEl = document.getElementById('fzSkyStars');
      if (skyEl) skyEl.innerHTML = sky.html;
      // 精确值日卦与值日爻，顶部「值卦」冠正放（冬至当日年终坤上卦，23:00 子初换日为复初爻）
      var fy = fuxiYearFromDongzhi(ts, fzTermEvents);
      var duty = fy ? fy.duty : null, dayNo = fy ? fy.dayNo : 1,
        yearLen = fy ? fy.yearLen : 365, leap = fy ? fy.leap : false,
        yearEnd = fy ? fy.yearEnd : false;
      var crownKey = duty ? (duty.no + '|' + duty.kind + '|' + (duty.yao || 0) + '|' + (duty.part || '')) : '';
      var crownHex = document.getElementById('fzCrownHex');
      if (crownHex && crownKey !== lastCrownKey) {
        lastCrownKey = crownKey;
        var g = duty ? GUA.find(function (x) { return x.no === duty.no; }) : GUA_BY_ID['000000'];
        var from = 0, to = 6;
        if (duty && duty.kind === 'inner') { from = duty.yao; to = duty.yao + 1; }
        else if (duty && duty.part === 'lower') { from = 0; to = 3; }
        else if (duty && duty.part === 'upper') { from = 3; to = 6; }
        var lines = '';
        for (var y = 0; y < 6; y++) {
          var yPos = 116 - y * 15, cur = y >= from && y < to;
          // 值卦冠：仅当前值日爻用朱砂红（略加粗），其余各爻一律深灰
          var col = cur ? FZ_RED : FZ_DARK;
          var mk = function (x1, x2) {
            lines += '<line x1="' + x1 + '" x2="' + x2 + '" y1="' + yPos + '" y2="' + yPos +
              '" stroke="' + col + '" stroke-width="' + (cur ? 7.4 : 6.4) + '" stroke-linecap="round"' + (cur ? ' class="fz-breathe"' : '') + '/>';
          };
          if (g.bits[y]) mk(508, 612); else { mk(508, 554); mk(566, 612); }
        }
        crownHex.innerHTML = lines;
        var crownMark = document.getElementById('fzCrownMark');
        if (crownMark) {
          if (duty && duty.kind === 'zheng') crownMark.setAttribute('visibility', 'hidden');
          else {
            var ym = Math.floor((from + to - 1) / 2), yp = 116 - ym * 15;
            crownMark.setAttribute('d', 'M492 ' + (yp - 4.5) + 'L500 ' + yp + 'L492 ' + (yp + 4.5) + 'Z');
            crownMark.setAttribute('visibility', 'visible');
          }
        }
        var cn = document.getElementById('fzCrownName'); if (cn) cn.textContent = fzShortName(g.name);
        var cy = document.getElementById('fzCrownYao'); if (cy) cy.textContent = duty ?
          (duty.kind === 'inner' ? Y6[duty.yao] : duty.part === 'lower' ? '下卦三爻' : duty.part === 'upper' ? '上卦三爻' : '全卦用事') : '';
        // 当日值日卦在外环六十四卦中的朱砂描边（无透明度；与已画卦位的 .lit 变色区分）
        var dutySector = document.getElementById('fzDutySector');
        if (dutySector && duty) {
          var vseq = fuxiInitialSeq(), vorder = [vseq[63]].concat(vseq.slice(0, 63));
          var vi = vorder.indexOf(g.id);
          if (vi >= 0) {
            var va = vi * 5.625;
            dutySector.setAttribute('d', fzArcPath(428, 481, va - 2.3, va + 2.3));
          }
        }
      }
      var cs = document.getElementById('fzCrownSub'), cf = document.getElementById('fzCrownFoot');
      if (cs) cs.textContent = duty ? (duty.kind === 'inner' ? '值日第 ' + (duty.yao + 1) + '/6 日' : '外圈四正 · 整卦计 1 日') : '';
      if (cf) cf.textContent = '岁第 ' + dayNo + '/' + yearLen + ' 日 · ' + (leap ? '闰年 · 归余于中' : '平年 · 归余于终') +
        ' · 子初换日' + (yearEnd ? ' · 冬至年终' : '');
      // 左侧读数
      var set = function (id, val) { var el = document.getElementById(id); if (el) el.innerHTML = val; };
      set('fzClock', fzPad(p.h) + ':' + fzPad(p.mi) + ':' + fzPad(p.s));
      var scInfo = shichenInfo(now);
      set('fzShichen', scInfo.label);
      set('fzWeek', '星期' + '日一二三四五六'[new Date(ts + 8 * 3600000).getUTCDay()]);
      set('fzGreg', '<b>' + p.y + '年' + (p.m + 1) + '月' + p.d + '日</b>');
      set('fzTerm', '<b>' + termName + '</b> <span class="fz-dim">' + (curTerm ? curTerm.label + ' 交节' : '') + '</span>');
      set('fzDuty', duty ? '<b>' + escapeHtml(fuxiDutyText(duty)) + '</b><br><span class="fz-dim">岁第 ' + dayNo + '/' + yearLen + ' 日 · ' + (leap ? '闰年' : '平年') + '</span>' : '—');
      var lstH = Math.floor(lstDeg / 15), lstM = Math.floor((lstDeg % 15) / 0.25);
      // 当令：冬至→春分为冬（北）、春分→夏至为春（东）、夏至→秋分为夏（南）、秋分→冬至为秋（西），
      // 即《鹖冠子·环流》「斗柄东指，天下皆春；南指夏；西指秋；北指冬」的入夜当令之象。
      var season = termIdx < 0 ? '' : (termIdx < 6 ? '冬' : termIdx < 12 ? '春' : termIdx < 18 ? '夏' : '秋');
      var seasonDir = { '冬': '北', '春': '东', '夏': '南', '秋': '西' }[season] || '';
      set('fzStar', '<b>斗柄指' + sky.dir + '</b> · 钟面 ' + Math.round(sky.ang) + '°<br><span class="fz-dim">当令 ' +
        season + ' · 斗柄' + seasonDir + '指，天下皆' + season + '（入夜约 21 时）<br>恒星时 ' + fzPad(lstH) + ':' + fzPad(lstM) +
        ' · 北极星距极 0.74°</span>');
    }
    tick();
    var timer = setInterval(tick, 1000);
    return function () { clearInterval(timer); };
  }

  function extraContent(id) {
    if (id === 'draw1') {
      return '<section class="draw-extra"><h3>无极 · 太极 · 两仪（一画开天）</h3>' +
        '<div class="low-chain" aria-label="无极至八卦生成层次">' +
          '<span><b>无极恒道</b><small>宣夜说 · 宇宙总体 · 无有天极</small></span><i>→</i>' +
          '<span><b>太一常道（太极）</b><small>浑天说 · 太阳系 · 圭影可测</small></span><i>→</i>' +
          '<span class="cur"><b>两仪（阴阳）</b><small>一画开天 · 芒与芴</small></span><i>→</i>' +
          '<span><b>四象</b><small>一年四时</small></span><i>→</i>' +
          '<span><b>八卦</b><small>八节取象</small></span>' +
        '</div>' +
        '<div class="bagua-row" id="draw1Diagram">' + liangyiDiagramMarkup(done1) + '</div>' +
        '<p class="extra-hint">张远山《伏羲之道》把「无极恒道」（宣夜说·宇宙总体规律·无有天极·历法不可知）与「太一常道」（浑天说·太阳系局部规律·伏羲太极图与六十四卦所示·历法可知可得）分判开来：「伏羲画卦，一画开天」即立圭测影，以阳爻之「芒」与阴爻之「芴」分出两仪，阳仪32卦值上半年太阳历、阴仪32卦值下半年太阳历。练习模式：默认不显示，画出即显示，点击已显示可取消重画。</p></section>';
    }
    if (id === 'draw2') {
      var sxLegend = SIXIANG_LIST.map(function (x) {
        return '<span class="sol-four-item' + (x.id === '10' ? ' light' : '') + '">' +
          '<i style="background:' + x.color + '"></i>' + x.name + ' · ' + x.season + ' · ' + x.jie + ' · ' + x.dir + '</span>';
      }).join('');
      return '<section class="draw-extra"><h3>一年四象 · 分卦值季（两仪生四象）</h3>' +
        '<div class="bagua-row" id="draw2Diagram">' + sixiangDiagramMarkup(done2) + '</div>' +
        '<div class="sol-four-legend">' + sxLegend + '</div>' +
        '<p class="extra-hint">《伏羲之道》第四章第五节「太阴历表象图：“一年四象”分卦值季」：太阴配冬·冬至·北（玄武墨），少阳配春·春分·东（青龙青），太阳配夏·夏至·南（朱雀朱），少阴配秋·秋分·西（白虎白，纸上取月白调），与页首四色为纲及太阳系主图四正卦（子坤、卯泰、午乾、酉否）严格相应。四象之上各加一阴一阳即生八卦。练习模式：默认不显示，画出即显示，点击已显示可取消重画。</p></section>';
    }
    if (id === 'draw3') {
      return '<section class="draw-extra"><h3>张远山原创八卦图 · 两种（向心排布）</h3>' +
        '<div class="bagua-row" id="draw3BaguaRow">' +
          baguaDiagramMarkup(BAGUA_XIANTIAN, '伏羲先天八卦图（八节卦）', '上北下南、向心排布，三爻指向圆心；配二十四节气 · 图4-15、图5-4、书页207图4-10。', done3) +
          baguaDiagramMarkup(BAGUA_HOUTIAN, '《连山》后天八卦图（归藏）', '后天方位、向心排布，三爻指向圆心 · 张远山原创复原，图5-4。', done3) +
        '</div>' +
        '<p class="extra-hint">练习模式：图上默认不显示卦象。在上方画出某卦，稍候一秒即在此显示；点击已显示的卦位可取消显示并重新画卦。未显示的卦位可点击填入画卦区。每页独立，不跳转。</p></section>';
    }
    if (id === 'draw6') {
      return '<section class="draw-extra"><h3>六十四卦 · 先天方图（8×8）</h3>' + matrix64Markup() +
        '<p class="extra-hint">行 = 下卦，列 = 上卦，纵横皆按先天序「乾兑离震巽坎艮坤」；卦旁数字为张远山所加逆二进制数列（乾7→坤0）。变色的为各页已画出的卦；点击已变色的格可取消显示并重新画卦，未变色的格点击则填入本页上方画卦区。据图5-11、表5-7。</p></section>';
    }
    if (id === 'zhiri') {
      return '<section class="draw-extra"><h3>分卦值日 · 天盘图 / 地盘图</h3>' + zhiriMarkup() + '</section>';
    }
    if (id === 'bixia') {
      return '<section class="draw-extra"><h3>伏羲十二辟卦 · 十二地支分名值月图 / 伏羲十二辟卦功能图</h3>' + bixiaPanelsMarkup() +
        '<details class="linear-list"><summary>线性卦序对照</summary>' + bixiaMarkup() + '</details></section>';
    }
    if (id === 'fangyuan') {
      return '<section class="draw-extra"><h3>正二进制六十四卦方圆图（图5-13 · 张远山原创）</h3>' + fangyuanMarkup() +
        fangyuanHistoryMarkup() + '</section>';
    }
    if (id === 'fuxizhong') {
      return '<section class="draw-extra"><h3>伏羲钟 · 二十四节气图</h3>' + fuxizhongMarkup() + '</section>';
    }
    return '';
  }

  // 依据本页六爻画卦记录刷新本页所有六爻卦位的变色标记：
  // 方图格 / 辟卦格用 .done，向心圆图卦位用 .lit，二者同步。
  function refreshDoneMarks() {
    panel.querySelectorAll('[data-gua]').forEach(function (node) {
      var yes = curDone6().indexOf(node.getAttribute('data-gua')) !== -1;
      node.classList.toggle('done', yes);
      node.classList.toggle('lit', yes);
    });
  }

  // 绑定本页卦图点击
  // - 1/2/3爻练习图：未显示的点击填入画卦区；已显示的可点击取消显示、重新画卦
  // - 六爻卦图：画过（变色）的点击取消变色；未画过的点击填入本页画卦区
  function bindExtraClick() {
    var lowSpecs = [
      { attr: 'data-liangyi', tab: 'draw1', arr: done1, store: STORE1, byId: LIANGYI_BY_ID },
      { attr: 'data-sixiang', tab: 'draw2', arr: done2, store: STORE2, byId: SIXIANG_BY_ID },
      { attr: 'data-tri', tab: 'draw3', arr: done3, store: STORE3, byId: TRIGRAM_BY_ID }
    ];
    lowSpecs.forEach(function (sp) {
      panel.querySelectorAll('[' + sp.attr + ']').forEach(function (node) {
        function pick() {
          var id = node.getAttribute(sp.attr);
          var idx = sp.arr.indexOf(id);
          if (state.tab === sp.tab && idx !== -1) {
            // 已显示 → 取消显示
            sp.arr.splice(idx, 1);
            save(sp.store, sp.arr);
            if (activeBox && activeBox.getBits().join('') === id) activeBox.clear();
            refreshLowDiagrams();
            updateProgress();
            return;
          }
          var obj = sp.byId[id];
          if (activeBox) activeBox.setBits(obj.bits);
          scrollToBoard();
        }
        node.addEventListener('click', pick);
        node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      });
    });
    panel.querySelectorAll('[data-gua]').forEach(function (node) {
      function pick() {
        var id = node.getAttribute('data-gua');
        var arr = curDone6();
        var idx = arr.indexOf(id);
        if (idx !== -1) {
          // 已画过 → 取消变色
          arr.splice(idx, 1);
          save(done6Store(state.tab), arr);
          if (activeBox && activeBox.getBits().join('') === id) activeBox.clear();
          refreshDoneMarks();
          updateProgress();
          return;
        }
        var g = GUA_BY_ID[id];
        if (activeBox) activeBox.setBits(g.bits);
        scrollToBoard();
      }
      node.addEventListener('click', pick);
      node.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    });
  }

  // 重画 1/2/3爻页的向心练习图（练习模式按各页 done 数组显示）
  function refreshLowDiagrams() {
    if (state.tab === 'draw1') {
      var el1 = panel.querySelector('#draw1Diagram');
      if (!el1) return;
      el1.innerHTML = liangyiDiagramMarkup(done1);
    } else if (state.tab === 'draw2') {
      var el2 = panel.querySelector('#draw2Diagram');
      if (!el2) return;
      el2.innerHTML = sixiangDiagramMarkup(done2);
    } else if (state.tab === 'draw3') {
      var row = panel.querySelector('#draw3BaguaRow');
      if (!row) return;
      row.innerHTML =
        baguaDiagramMarkup(BAGUA_XIANTIAN, '伏羲先天八卦图（八节卦）', '上北下南、向心排布，三爻指向圆心；配二十四节气 · 图4-15、图5-4、书页207图4-10。', done3) +
        baguaDiagramMarkup(BAGUA_HOUTIAN, '《连山》后天八卦图（归藏）', '后天方位、向心排布，三爻指向圆心 · 张远山原创复原，图5-4。', done3);
    } else return;
    bindExtraClick();
  }
  function scrollToBoard() {
    var board = panel.querySelector('.board, .xd-draw, .qiji-draw');
    if (board) board.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ===== 太阳系模拟运行图（地轴倾角 · 黄道 · 月绕地）=====
  var solarStop = null;

  // 全图统一径向体系：侧视黄道面投影是线性压缩 (x,y)→(x,K·y)，同一黄经方位在不同半径的
  // 同心轨道上必严格共线且过椭圆中心；二分二至在黄道上相差 90°，投影后必落在两条主轴端点，
  // 故冬至·夏至在水平中心线（长轴两端）、春分·秋分在垂直中心线（短轴两端）。
  // 为兼顾此前「各环上下间距接近左右间距」的视觉要求，三环保留独立扁率，但统一按同一「屏幕方位角」定位：
  // 以节气环扁率为参考 K_REF，先把参数角 a 映射为 φ=atan2(K_REF·sin a, cos a)，
  // 再沿 φ 与各环自身椭圆求交点 ρ=r/√(cos²φ+sin²φ/K²)。K=K_REF 时恰回到 (r cos a, r K sin a)。
  var SOL_K = 0.58;        // 地轨侧视扁率（短/长轴比≈0.58）：地球运行用，保留可辨地轴倾角的侧视效果。
  var SOL_K_Q = 0.63;      // 二十四节气环独立扁率：在上下方向（春分上、秋分下）适度加宽，使其离地轨的间距接近左右方向；较上一版略收一点。
  var SOL_K_GUA = 0.68;    // 最外圈十二辟卦环独立扁率：在上下方向（泰·春分上、否·秋分下）外扩抬高，视觉更圆融。
  var SOL_RX = 278;        // 地轨长半轴
  var SOL_RY = SOL_RX * SOL_K; // 地轨短半轴（= SOL_RX·SOL_K，随扁率联动）
  var SOL_RQ = 350;        // 二十四节气环长半轴
  var SOL_RM = 430;        // 十二辟卦环长半轴
  var SOL_TILT = 23.44 * Math.PI / 180; // 黄赤交角：地轴相对黄道面法线（竖直）的倾角
  var SOL_K_REF = SOL_K_Q; // 统一方位角的参考扁率（取中间环，使节气环坐标完全不变）
  // 十二辟卦卦序（正对十二中气）：子坤、丑复……午乾、未姤……亥剥；主图卦象与爻动读数共用。
  var SOL_MONTH_NOS = [2, 24, 19, 11, 34, 43, 1, 44, 33, 12, 20, 23];
  // 四种主色 = 页首「青龙青、朱雀朱、白虎白、玄武墨四色为纲」确定的四个传统色，与 CSS :root 同源。
  // 按四象方位配四正节气：冬至(子·北)玄武墨 → 春分(卯·东)青龙青 → 夏至(午·南)朱雀朱
  // → 秋分(酉·西)白虎白 → 回冬至；tc = 自冬至起算的节气进度（0～24，含节气内小数），每 6 个节气一段。
  // 白虎白原色 #fbf8f1 与纸色几乎相同，亮爻／色带不可辨，故取略深的月白调 #e8dfcd 作设计色。
  var FOUR_COLORS = [
    { name: '玄武墨', dir: '北', jq: '冬至', hex: '#26221e', rgb: [38, 34, 30] },
    { name: '青龙青', dir: '东', jq: '春分', hex: '#3b6e68', rgb: [59, 110, 104] },
    { name: '朱雀朱', dir: '南', jq: '夏至', hex: '#a4332f', rgb: [164, 51, 47] },
    { name: '白虎白', dir: '西', jq: '秋分', hex: '#e8dfcd', rgb: [232, 223, 205] }
  ];
  // 四色之间做连续线性插值（RGB 空间，避免墨／白无色相时色相环绕失真）
  function guaTermColor(tc) {
    var t = ((tc % 24) + 24) % 24;
    var seg = Math.min(3, Math.floor(t / 6)), k = t / 6 - seg;
    var a = FOUR_COLORS[seg].rgb, b = FOUR_COLORS[(seg + 1) % 4].rgb;
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * k) + ',' +
      Math.round(a[1] + (b[1] - a[1]) * k) + ',' +
      Math.round(a[2] + (b[2] - a[2]) * k) + ')';
  }
  // 当前进度落在哪一个四色区间的渐变段（用于实时读数说明）
  function guaTermSegName(tc) {
    var t = ((tc % 24) + 24) % 24;
    var seg = Math.min(3, Math.floor(t / 6));
    return FOUR_COLORS[seg].name + ' → ' + FOUR_COLORS[(seg + 1) % 4].name;
  }
  function guaColorIsLight(css) {
    var m = css.match(/rgb\((\d+),(\d+),(\d+)\)/);
    if (!m) return false;
    return (+m[1] * 299 + +m[2] * 587 + +m[3] * 114) / 1000 > 165;
  }
  function solScreenAngle(aDeg) {
    var a = aDeg * Math.PI / 180;
    return Math.atan2(SOL_K_REF * Math.sin(a), Math.cos(a));
  }
  // 返回相对椭圆中心 (0,0) 的坐标：半径 r、自身扁率 K、参数角 aDeg，统一落在屏幕方位 φ 上
  function solRadial(r, K, aDeg) {
    var phi = solScreenAngle(aDeg), c = Math.cos(phi), s = Math.sin(phi);
    var rho = r / Math.sqrt(c * c + s * s / (K * K));
    return { x: rho * c, y: rho * s };
  }
  // 由屏幕方位角反求某扁率 K 的椭圆参数角（用于月球局部轨道，保证月球仍落在画出的轨道椭圆上）
  function solParamFromScreen(phi, K) { return Math.atan2(Math.sin(phi) / K, Math.cos(phi)); }

  function solarRingMarkup() {
    // 侧视黄道面：视线沿黄道面近水平看去，轨道投影成扁椭圆。北天极黄经约 90°（夏至点方向），
    // 其在黄道面内的投影指向图上右方，故地轴固定朝右上倾 23.44°。
    // 全图角度统一归零到椭圆主轴：冬至 0°（正右）、夏至 180°（正左）、春分 270°（正上）、秋分 90°（正下）。
    // 这不是主观摆位，而是侧视线性投影的必然结果：二分二至在黄道上相差 90°，压缩后必落在长/短轴端点，
    // 于是夏至—冬至连线严格水平、春分—秋分连线严格竖直，二者交于椭圆几何中心 (380,290)。
    // 按《伏羲之道》太极四正图（图4-5 页188、图6-2 伏羲钟）：坤正对冬至（子正·太阳历终始循环点）、
    // 乾正对夏至、泰正对春分、否正对秋分——四正卦正对二分二至，而非落在两卦分界线上。
    // 值日算法：冬至年终坤卦上下卦各计 1 日（年末二日），复卦初阳为新年第一日、冬至节气始；
    // 内圈 60 卦 360 爻 1 爻 1 日，外圈四正各计 1 日，平年归余于终 365 日、闰年归余于中 366 日。
    // 参数角随节气时间递减：a(i)=315°−15°·i，冬至(i=21)恰为 0° 正对坤(0°)，
    // 春分 270°、夏至 180°、秋分 90° 分别正对泰、乾、否，误差 0°。
    // 十二辟卦正对十二中气（冬至、大寒、雨水、春分…小雪）；分界线落在相邻两气之间，
    // 把「中气」与其后的「节」包成同一瓣（冬至·小寒＝子月、大寒·立春＝丑月），与图4-6「十二地支分名值月」一致：
    // 子月自冬至起至小寒，辟卦（坤）正对月首的中气冬至——「冬至是年终、复初阳为新年第一日、一阳来复」；
    // 换日以子初 23:00 为界（子时 23:00–01:00）。
    var terms = '', ticks = '';
    for (var i = 0; i < JIEQI.length; i++) {
      var aDeg = 315 - i * 15;
      var p = solRadial(SOL_RQ, SOL_K_Q, aDeg);
      var tx = 380 + p.x, ty = 290 + p.y;
      var major = JIEQI[i] === '春分' || JIEQI[i] === '夏至' || JIEQI[i] === '秋分' || JIEQI[i] === '冬至';
      terms += '<text x="' + tx.toFixed(2) + '" y="' + ty.toFixed(2) + '" text-anchor="middle" class="sol-season' + (major ? ' sol-season-major' : '') + '">' + JIEQI[i] + '</text>';
      var q1 = solRadial(SOL_RQ - 58, SOL_K_Q, aDeg), q2 = solRadial(SOL_RQ - 44, SOL_K_Q, aDeg);
      ticks += '<line x1="' + (380 + q1.x).toFixed(2) + '" y1="' + (290 + q1.y).toFixed(2) +
        '" x2="' + (380 + q2.x).toFixed(2) + '" y2="' + (290 + q2.y).toFixed(2) + '" class="sol-term-tick"/>';
    }
    // 饼形扇区分隔线：共 12 条，落在相邻两气之间（地支月边界），把节气环分成 12 瓣，
    // 每瓣包住一「中气」与紧随其后的「节」（冬至起月，与图4-6 十二辟卦值月一致），辟卦位正对瓣内的中气。
    // 子月这一瓣为 [337.5°, 7.5°]（跨 0°）：左边界 337.5° 在小寒(345°)与大寒(330°)之间、右边界 7.5° 在大雪(15°)与冬至(0°)之间，
    // 恰好把「冬至·小寒」包在中间，坤卦位 0° 正对瓣内中气冬至——即「大雪与冬至中间、小寒与大寒中间做分界线，
    // 所有节气以此类推」的原始要求。分界顺次为 7.5°−s×30°：集合 {7.5, 337.5, …, 307.5} 中
    // 每条线都有相差 180° 的对径线，故 12 条虚线两两构成 6 条穿过椭圆中心 (380,290) 的完整直线。
    // 关键校准：起止两端一律用 solRadial(…, SOL_K_Q, sa) 取同一屏幕方位，
    // 旧版起点误用 SOL_K、终点用 SOL_K_Q，两端极角相差 1.12°～2.30° 导致虚线不过中心。
    var sectorLines = '';
    for (var s = 0; s < 12; s++) {
      var saDeg = 7.5 - s * 30;
      var v1 = solRadial(292, SOL_K_Q, saDeg), v2 = solRadial(SOL_RQ + 14, SOL_K_Q, saDeg);
      sectorLines += '<line x1="' + (380 + v1.x).toFixed(2) + '" y1="' + (290 + v1.y).toFixed(2) +
        '" x2="' + (380 + v2.x).toFixed(2) + '" y2="' + (290 + v2.y).toFixed(2) +
        '" class="sol-sector-line"/>';
    }
    // 十二辟卦：按《伏羲之道》图4-5与本书正文——每卦正对一个中气（月之正），二分二至即四正卦所在。
    // 坤 0° 正对冬至（子正·太阳历终始循环点），泰 270° 正对春分、乾 180° 正对夏至、
    // 否 90° 正对秋分；四正卦全部落在椭圆主轴端点，分界线落在相邻两气之间、把每两个节气包成一瓣。
    // 基准 0°，随时间递减依次为（各正对中气）：
    // 子坤、丑复、寅临、卯泰、辰大壮、巳夬、午乾、未姤、申遁、酉否、戌观、亥剥。
    var monthNos = SOL_MONTH_NOS;
    var months = '', monthTicks = '';
    for (var j = 0; j < DIZHI.length; j++) {
      var maDeg = -30 * j;
      var mp = solRadial(SOL_RM, SOL_K_GUA, maDeg);
      var mx = 380 + mp.x, my = 290 + mp.y;
      var gua = GUA.find(function (g) { return g.no === monthNos[j]; });
      var lines = '';
      if (gua) {
        // 卦象统一放大：爻线宽 22、间距 3.6，自下而上绘制（阳爻实线、阴爻断开两段）。
        // 十二辟卦定十二月，全部爻线统一用 sol-gua-line 一种浅墨底色，
        // 仅当前地支月所属辟卦的卦名随节气渐变色突出，不按日逐爻点亮。
        for (var b = 0; b < 6; b++) {
          var ly = (32 - b * 3.6).toFixed(1);
          var at = 'class="sol-gua-line"';
          lines += gua.bits[b]
            ? '<line x1="-11" y1="' + ly + '" x2="11" y2="' + ly + '" ' + at + '/>'
            : '<line x1="-11" y1="' + ly + '" x2="-2.6" y2="' + ly + '" ' + at + '/><line x1="2.6" y1="' + ly + '" x2="11" y2="' + ly + '" ' + at + '/>';
        }
      }
      // 外圈卦位只标地支与卦名——所统辖的节气已在内圈节气环上，不再重复标注。
      months += '<g class="sol-month-gua" id="solGua-' + j + '" transform="translate(' + mx.toFixed(2) + ',' + my.toFixed(2) + ')">' +
        '<text y="-20" text-anchor="middle" class="sol-month-dizhi">' + DIZHI[j] + '</text>' +
        '<text y="-2" text-anchor="middle" class="sol-month-name">' + (gua ? gua.name : '') + '</text>' +
        '<g class="sol-gua-lines">' + lines + '</g></g>';
      // 放大后的卦象向下延伸到 32，卦位刻度内移到 370～382，避免与爻线相撞。
      var t1 = solRadial(SOL_RM - 60, SOL_K_GUA, maDeg), t2 = solRadial(SOL_RM - 48, SOL_K_GUA, maDeg);
      monthTicks += '<line x1="' + (380 + t1.x).toFixed(2) + '" y1="' + (290 + t1.y).toFixed(2) +
        '" x2="' + (380 + t2.x).toFixed(2) + '" y2="' + (290 + t2.y).toFixed(2) + '" class="sol-month-tick"/>';
    }
    return '<g class="sol-calendar-rings" aria-label="二十四节气与十二辟卦环">' +
      '<ellipse cx="380" cy="290" rx="' + SOL_RQ + '" ry="' + (SOL_RQ * SOL_K_Q).toFixed(2) + '" class="sol-term-ring"/>' +
      '<ellipse cx="380" cy="290" rx="' + SOL_RM + '" ry="' + (SOL_RM * SOL_K_GUA).toFixed(2) + '" class="sol-month-ring"/>' +
      '<g class="sol-sector-lines">' + sectorLines + '</g>' +
      '<g class="sol-term-ticks">' + ticks + '</g>' +
      '<g class="sol-month-ticks">' + monthTicks + '</g>' +
      '<g class="sol-season-marks">' + terms + '</g>' +
      '<g class="sol-month-marks">' + months + '</g></g>';
  }

  // ===== 二分二至 · 日照角度与月相（四图，固定节气） =====
  var IRR_EPS = SOL_TILT; // 黄赤交角 ε≈23.44°
  // 地轴空间指向基向量：north = 地轴北极方向，east = 赤道面内方向。
  // 地轴全年指向北极星、方向恒不变（相对黄道法线恒倾 23.44°）。四图按「二分一个视角、二至一个视角」绘制：
  //   二分共用「夏至点方向」视角：视线沿夏至—冬至轴，地轴的偏轴分量正沿视线被压平，
  //     故图上投影为竖直侧立（投影角 0°，但实际倾角绝非 0°，仍是 23.44°）；
  //   二至共用「春分点方向」视角：视线沿春分—秋分轴，地轴与日地连线共面，23.44° 偏轴完整显示。
  // 日地方位由视角决定（同一组内左右对调）：夏至、秋分太阳在左，春分、冬至太阳在右。
  // 二至两图地轴同一指向、统一左上倾 23.44°：夏至北极倾向左侧太阳（前倾，直射北回归线）、
  // 冬至同一指向的北极背离右侧太阳（后仰，直射南回归线）；若沿用旧「右上倾」会与直射点互相矛盾。
  function irrBasis(delta) {
    if (Math.abs(delta) < 1e-6) return { north: { x: 0, y: -1 }, east: { x: 1, y: 0 } };
    return {
      north: { x: -Math.sin(SOL_TILT), y: -Math.cos(SOL_TILT) },
      east: { x: Math.cos(SOL_TILT), y: -Math.sin(SOL_TILT) }
    };
  }
  // ===== 伏羲钟分卦值日：内圈 60 卦 360 爻 · 外圈四正 · 归余于终／归余于中 =====
  // 经咨询张远山老师并核通道友笔记，与《伏羲之道》逐卦注记（data.js）完全一致：
  // 1. 岁首与年终：冬至是年终，坤卦上下两个三爻卦各计 1 日（年末二日；平年第364、365日，
  //    闰年顺延为第365、366日）；复卦初阳（复初爻）是新年第一日，即「一阳来复，新年复始」，
  //    冬至当日 23:00 子初换日后入新年，冬至次日全天为太阳历第 1 日。
  // 2. 内圈 60 卦 × 6 爻 = 360 爻，1 爻 1 日，共 360 日（每月 5 卦 × 6 日 = 30 日，12 月共 360 日）。
  // 3. 外圈 4 正卦（春分前泰、夏至前乾、秋分前否、冬至前坤）各计 1 日；
  //    每季 3 月 90 日 + 1 正卦日 = 91 日，四季 364 日。
  // 4. 平年「归余于终」：坤卦下卦、上卦各计 1 日（较常规多 1 日），全年 365 日。
  //    闰年「归余于中」：再令夏至乾卦下卦、上卦各计 1 日（再多 1 日），全年 366 日。
  // 5. 子时自 23:00 起至次日 01:00（23:00–00:00 子初、00:00–01:00 子正）；值日换日以子初 23:00 为界。
  // 校验：复初爻第1日、谦三爻第15日冬至终、小过四爻第46日立春始、泰第91日、困初爻第92日春分始、
  // 乾第182日、姤初爻第183日夏至始、否第273日、节初爻第274日秋分始、剥上爻第363日大雪终、
  // 坤下364上365（闰年顺延365/366）——与 data.js 全部逐卦日数注记严格一致。
  // 十二个月每月 5 卦（文王卦序号），依《伏羲之道》爻动生成序排列：
  var FUXI_MONTH_GUAS = [
    [24, 7, 15, 19, 36],   // 第1月 1–30：复 师 谦 临 明夷
    [46, 40, 62, 39, 45],  // 第2月 31–60：升 解 小过 蹇 萃
    [35, 54, 55, 32, 48],  // 第3月 61–90：晋 归妹 丰 恒 井 ｜ 季末泰第91日
    [47, 31, 56, 53, 34],  // 第4月 92–121：困 咸 旅 渐 大壮
    [5, 58, 49, 28, 50],   // 第5月 122–151：需 兑 革 大过 鼎
    [57, 6, 9, 14, 43],    // 第6月 152–181：巽 讼 小畜 大有 夬 ｜ 季末乾第182日（闰年再加183日）
    [44, 13, 10, 33, 25],  // 第7月 183–212（闰 184–213）：姤 同人 履 遁 无妄
    [37, 61, 38, 26, 30],  // 第8月 213–242（闰 214–243）：家人 中孚 睽 大畜 离
    [59, 42, 21, 22, 41],  // 第9月 243–272（闰 244–273）：涣 益 噬嗑 贲 损 ｜ 季末否第273日（闰274日）
    [60, 63, 17, 18, 64],  // 第10月 274–303（闰 275–304）：节 既济 随 蛊 未济
    [20, 52, 4, 27, 3],    // 第11月 304–333（闰 305–334）：观 艮 蒙 颐 屯
    [51, 29, 16, 8, 23]    // 第12月 334–363（闰 335–364）：震 坎 豫 比 剥 ｜ 年末坤下364上365（闰365/366）
  ];
  var FUXI_SEASON_GUAS = [11, 1, 12]; // 第3、6、9月后插入外圈正卦：泰、乾、否
  function isLeapSolarYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function fuxiDutyCalendar(leap) {
    var cal = [null]; // 1-based：下标即「太阳历第 N 日」
    var d = 1;
    for (var m = 0; m < 12; m++) {
      for (var k = 0; k < 5; k++) {
        for (var b = 0; b < 6; b++) {
          cal.push({ day: d, no: FUXI_MONTH_GUAS[m][k], kind: 'inner', yao: b, month: m + 1 });
          d++;
        }
      }
      if (m === 2 || m === 5 || m === 8) {
        cal.push({ day: d, no: FUXI_SEASON_GUAS[(m - 2) / 3], kind: 'outer',
          part: (m === 5 && leap) ? 'lower' : 'single', month: m + 1 });
        d++;
        if (m === 5 && leap) {
          cal.push({ day: d, no: 1, kind: 'outer', part: 'upper', month: m + 1 });
          d++;
        }
      }
    }
    cal.push({ day: d, no: 2, kind: 'outer', part: 'lower', month: 12 }); d++;
    cal.push({ day: d, no: 2, kind: 'outer', part: 'upper', month: 12 }); d++;
    return cal;
  }
  var FUXI_DUTY_COMMON = fuxiDutyCalendar(false); // 365 日
  var FUXI_DUTY_LEAP = fuxiDutyCalendar(true);    // 366 日
  function fuxiDutyAt(day, leap) {
    var cal = leap ? FUXI_DUTY_LEAP : FUXI_DUTY_COMMON;
    return cal[Math.max(1, Math.min(cal.length - 1, day))];
  }
  function fuxiDutyText(v) {
    var g = GUA.find(function (x) { return x.no === v.no; });
    if (!g) return '';
    var pos;
    if (v.kind === 'inner') pos = Y6[v.yao] + '（第 ' + (v.yao + 1) + ' 爻）';
    else if (v.part === 'lower') pos = '下卦（' + g.lower + '，下三爻）';
    else if (v.part === 'upper') pos = '上卦（' + g.upper + '，上三爻）';
    else pos = '外圈四正·整卦计 1 日';
    return g.name + ' · ' + pos;
  }
  // 二十四节气起始值日（平年序号；闰年夏至及其后各 +1 日），与《伏羲之道》逐卦注记对应。
  var JQ_DUTY = {
    '冬至': { day: 1,   guaNo: 24, yao: 0, note: '复卦初阳 · 新年第一日' },
    '小寒': { day: 16,  guaNo: 15, yao: 3, note: '谦卦第四爻' },
    '大寒': { day: 31,  guaNo: 46, yao: 0, note: '升卦初爻' },
    '立春': { day: 46,  guaNo: 62, yao: 3, note: '小过卦第四爻' },
    '雨水': { day: 61,  guaNo: 35, yao: 0, note: '晋卦初爻' },
    '惊蛰': { day: 76,  guaNo: 55, yao: 3, note: '丰卦第四爻' },
    '春分': { day: 92,  guaNo: 47, yao: 0, note: '困卦初爻（前一日第91日为外圈正东泰卦）' },
    '清明': { day: 107, guaNo: 56, yao: 3, note: '旅卦第四爻' },
    '谷雨': { day: 122, guaNo: 5,  yao: 0, note: '需卦初爻' },
    '立夏': { day: 137, guaNo: 49, yao: 3, note: '革卦第四爻' },
    '小满': { day: 152, guaNo: 57, yao: 0, note: '巽卦初爻' },
    '芒种': { day: 167, guaNo: 9,  yao: 3, note: '小畜卦第四爻' },
    '夏至': { day: 183, guaNo: 44, yao: 0, note: '姤卦初爻（前一日第182日为外圈正南乾卦；闰年乾下182、上183，姤初爻顺延至184日）' },
    '小暑': { day: 198, guaNo: 10, yao: 3, note: '履卦第四爻' },
    '大暑': { day: 213, guaNo: 37, yao: 0, note: '家人卦初爻' },
    '立秋': { day: 228, guaNo: 38, yao: 3, note: '睽卦第四爻' },
    '处暑': { day: 243, guaNo: 59, yao: 0, note: '涣卦初爻' },
    '白露': { day: 258, guaNo: 21, yao: 3, note: '噬嗑卦第四爻' },
    '秋分': { day: 274, guaNo: 60, yao: 0, note: '节卦初爻（前一日第273日为外圈正西否卦）' },
    '寒露': { day: 289, guaNo: 17, yao: 3, note: '随卦第四爻' },
    '霜降': { day: 304, guaNo: 20, yao: 0, note: '观卦初爻' },
    '立冬': { day: 319, guaNo: 4,  yao: 3, note: '蒙卦第四爻' },
    '小雪': { day: 334, guaNo: 51, yao: 0, note: '震卦初爻' },
    '大雪': { day: 349, guaNo: 16, yao: 3, note: '豫卦第四爻；年末第364、365日坤卦下、上卦各计1日' }
  };
  function jqDutyFor(name, leap) {
    var o = JQ_DUTY[name];
    if (!o) return null;
    return { day: o.day + (leap && o.day > 182 ? 1 : 0), guaNo: o.guaNo, yao: o.yao, note: o.note };
  }
  // 十二时辰：子 23:00–01:00（23:00–00:00 子初，00:00–01:00 子正），丑 01–03 …… 亥 21–23
  // 统一按东八区（UTC+8）时钟计算，与星历库的节气交节时刻口径一致。
  function shanghaiParts(ts) {
    var d = new Date(ts + 8 * 3600000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(),
      h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds() };
  }
  function shichenInfo(dt) {
    var p = shanghaiParts(dt.getTime());
    var idx = Math.floor(((p.h + 1) % 24) / 2);
    var zhi = DIZHI[idx];
    var startH = (idx * 2 + 23) % 24, endH = (startH + 2) % 24;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var half = zhi === '子' ? (p.h >= 23 ? '子初' : '子正') : '';
    return {
      zhi: zhi, half: half,
      range: pad(startH) + ':00–' + pad(endH) + ':00',
      label: zhi + '时' + (half ? '·' + half : '') + '（' + pad(startH) + ':00–' + pad(endH) + ':00）'
    };
  }
  // 子初（23:00）换日：23:00 起即属下一伏羲历日，返回东八区民用日期 + 子初偏移的 UTC 日序号。
  function fuxiDayIndexOf(ts) {
    var p = shanghaiParts(ts);
    return Date.UTC(p.y, p.m, p.d + (p.h >= 23 ? 1 : 0)) / 86400000;
  }
  // 东八区民用日序号（不施加子初偏移），用于以真实冬至「当地日」定岁长
  function civilDayIndexOf(ts) {
    return Math.floor((ts + 8 * 3600000) / 86400000);
  }
  // 按真实冬至交节（东八区）+ 子初 23:00 换日，统一推算伏羲太阳历日序与值日卦爻：
  // 冬至当日（子初 23:00 前）仍属旧岁年终最后一日「坤上卦」；
  // 冬至当日 23:00（子初换日）起进入新年，冬至次日为第 1 日「复初爻」，一阳来复。
  // 岁长 = 相邻两次冬至的东八区民用日差（平 365 / 闰 366），平年归余于终、闰年归余于中。
  function fuxiYearFromDongzhi(ts, getTerms) {
    var p = shanghaiParts(ts), cDay = civilDayIndexOf(ts), all = [];
    [p.y - 2, p.y - 1, p.y, p.y + 1, p.y + 2].forEach(function (y) {
      var evs = getTerms(y);
      if (!evs) return;
      evs.forEach(function (e) { if (e.name === '冬至') all.push(e); });
    });
    all.sort(function (a, b) { return a.ts - b.ts; });
    var dz = [];
    for (var a = 0; a < all.length; a++) {
      if (!dz.length || civilDayIndexOf(all[a].ts) !== civilDayIndexOf(dz[dz.length - 1].ts)) dz.push(all[a]);
    }
    var k = -1;
    for (var j = 0; j < dz.length; j++) {
      if (civilDayIndexOf(dz[j].ts) <= cDay) k = j; else break;
    }
    if (k < 1 || k >= dz.length - 1) return null;
    var curD = civilDayIndexOf(dz[k].ts);
    var prevD = civilDayIndexOf(dz[k - 1].ts);
    var nextD = civilDayIndexOf(dz[k + 1].ts);
    if (cDay === curD && p.h < 23) {
      // 冬至当日 00:00–22:59：上一岁年末最后一日（坤上卦，平年第 365 / 闰年第 366 日）
      var prevLen = curD - prevD, prevLeap = prevLen >= 366;
      return { dayNo: prevLen, leap: prevLeap, yearLen: prevLen,
        dongzhi: dz[k], yearEnd: true, duty: fuxiDutyAt(prevLen, prevLeap) };
    }
    var len = nextD - curD, leap = len >= 366;
    var dayNo = Math.max(1, Math.min(len, fuxiDayIndexOf(ts) - curD));
    return { dayNo: dayNo, leap: leap, yearLen: len, dongzhi: dz[k],
      yearEnd: false, duty: fuxiDutyAt(dayNo, leap) };
  }
  // 以六爻线绘制一个卦（阳爻实线、阴爻断线），用于值日卦展示；返回 SVG 片段。
  function guaLinesSvg(gua) {
    var s = '';
    for (var b = 5; b >= 0; b--) { // 自上而下绘制：bits[5]=上爻在最上
      var y = 3 + (5 - b) * 5;
      s += gua.bits[b]
        ? '<line x1="0" y1="' + y + '" x2="26" y2="' + y + '" class="irr-gua-yang"/>'
        : '<line x1="0" y1="' + y + '" x2="11" y2="' + y + '" class="irr-gua-yin"/>' +
          '<line x1="15" y1="' + y + '" x2="26" y2="' + y + '" class="irr-gua-yin"/>';
    }
    return s;
  }

  // 四节气参数：δ 为太阳赤纬（直射点纬度），orbitParam 为卡片右上角轨道小图的地球方位角。
  // 小图与主图四正位完全一致（SVG y 向下）：夏至 180° 左端、春分 270° 上端、冬至 0° 右端、秋分 90° 下端。
  // viewGroup / view：四图按「二分一个视角、二至一个视角」归为两组观察方向，见 irrBasis 注释。
  var IRR_SEASONS = [
    { key: 'chunfen', name: '春分', date: '3月20日前后', delta: 0,
      viewGroup: 'equinox', view: '夏至点方向', viewShort: '夏至点方向（二分共用）',
      viewNote: '视线沿夏至—冬至轴，左边地球、右边太阳；地轴 23.44° 偏轴分量正沿视线方向被压平，投影成竖直侧立（图上看似 0°），实际倾角恒 23.44°，绝不是 0°。',
      half: '上半年 · 太阳北归', decl: '0°（赤道）', direct: '直射赤道 0°',
      posture: '侧立', tilt: '本视角投影 0°（侧立）；实际倾角恒 23.44°，与日光成 90°', axis: '90.0°',
      day: '全球昼夜平分，晨昏线过南北极点',
      orbit: '轨道小图上端：地球自冬至向夏至运行（北归），上半年的起点', orbitParam: 270 },
    { key: 'xiazhi', name: '夏至', date: '6月21日前后', delta: SOL_TILT,
      viewGroup: 'solstice', view: '春分点方向', viewShort: '春分点方向（二至共用）',
      viewNote: '视线沿春分—秋分轴，地轴与日地连线共面，23.44° 偏轴完整显示；夏至、冬至两图地轴同向左上倾，仅太阳左右对调。',
      half: '上半年 · 北归之极', decl: '+23.44°N（北回归线）', direct: '直射 23.44°N',
      posture: '前倾', tilt: '北极倾向太阳 23.44°，地轴与日光成 66.56°', axis: '66.6°',
      day: '北半球昼最长，北极圈内极昼；南半球相反',
      orbit: '轨道小图左端：地球在远日点附近（7月初），北极朝向太阳', orbitParam: 180 },
    { key: 'qiufen', name: '秋分', date: '9月23日前后', delta: 0,
      viewGroup: 'equinox', view: '夏至点方向', viewShort: '夏至点方向（二分共用）',
      viewNote: '与春分同一个视角（沿夏至—冬至轴），只是地球转到轨道另一侧，太阳变为在左、地球在右；地轴偏轴同样沿视线被压平，投影 0° 而实际倾角恒 23.44°，不应标成 0°。',
      half: '下半年 · 太阳南藏', decl: '0°（赤道）', direct: '直射赤道 0°',
      posture: '侧立', tilt: '本视角投影 0°（侧立）；实际倾角恒 23.44°，与日光成 90°', axis: '90.0°',
      day: '全球昼夜平分，晨昏线过南北极点',
      orbit: '轨道小图下端：地球自夏至向冬至运行（南藏），下半年的起点', orbitParam: 90 },
    { key: 'dongzhi', name: '冬至', date: '12月22日前后', delta: -SOL_TILT,
      viewGroup: 'solstice', view: '春分点方向', viewShort: '春分点方向（二至共用）',
      viewNote: '与夏至同一个视角（沿春分—秋分轴），地轴与日地连线共面，23.44° 偏轴完整显示；两图地轴同向左上倾，仅太阳左右对调。',
      half: '下半年 · 南藏之极', decl: '23.44°S（南回归线）', direct: '直射 23.44°S',
      posture: '后仰', tilt: '北极背离太阳 23.44°，地轴与日光成 113.44°', axis: '113.4°',
      day: '北半球昼最短，北极圈内极夜；南半球相反',
      orbit: '轨道小图右端：地球在近日点附近（1月初），北极背向太阳', orbitParam: 0 }
  ];

  function irrCardMarkup(s) {
    var W = 420, H = 252;
    // 日地左右方位（由观察视角决定，同一组内左右对调）：
    // 夏至、秋分太阳在左（地球在右）；春分、冬至太阳在右（地球在左）
    var sunLeft = (s.key === 'xiazhi' || s.key === 'qiufen');
    var dir = sunLeft ? 1 : -1;              // 光线自太阳指向地球的 x 方向
    var SCX = sunLeft ? 40 : W - 40, SCY = 128, SR = 18;
    var ECX = sunLeft ? 245 : W - 245, ECY = 132, ER = 58, AXIS_LEN = 82, MOON_R = 8.5;
    var bs = irrBasis(s.delta), nx = bs.north.x, ny = bs.north.y, ex = bs.east.x, ey = bs.east.y;

    // 光线：太阳为光源，扇形辐射照向地球朝向太阳的半球
    var rays = '';
    [-0.84, -0.42, 0, 0.42, 0.84].forEach(function (k) {
      var ty = ECY + k * ER * 0.9;
      var dx = Math.sqrt(Math.max(0, ER * ER - (ty - ECY) * (ty - ECY)));
      rays += '<line x1="' + (SCX + dir * SR * 0.9).toFixed(1) + '" y1="' + (SCY + k * 10).toFixed(1) +
        '" x2="' + (ECX - dir * dx).toFixed(1) + '" y2="' + ty.toFixed(1) + '" class="irr-ray"/>';
    });

    // 北回归线 / 赤道 / 南回归线：随地轴一同倾斜。纬线先画、文字后画，
    // 这样月球绕行经过右侧时不会盖住纬线标注（文字带描边光晕，始终可读）。
    var latLinesSvg = '', latLabelsSvg = '';
    function chord(phi, cls, label) {
      var c = { x: ECX + ER * Math.sin(phi) * nx, y: ECY + ER * Math.sin(phi) * ny };
      var h = ER * Math.cos(phi);
      var a = { x: c.x - h * ex, y: c.y - h * ey };
      var b = { x: c.x + h * ex, y: c.y + h * ey };
      // 纬线标注放在背向太阳的一侧，避免与直射点文字重叠
      var lab, anchor, lx;
      if (sunLeft) { lab = a.x >= b.x ? a : b; anchor = 'start'; lx = lab.x + 4; }
      else { lab = a.x >= b.x ? b : a; anchor = 'end'; lx = lab.x - 4; }
      // 太阳在左 → 地球在右，背向太阳侧（右侧）的标注会伸进右上角「地日方位（轨道）」
      // 小图及其三行说明所占区域（x≥310、y≈68~102）。上半部分的右侧标注改为向左排布
      // （仍取同一背向太阳端点），把文字压在地球上；文字自带描边光晕，仍然清晰可读。
      if (anchor === 'start' && lab.y - 4 < 110) { anchor = 'end'; lx = lab.x - 4; }
      latLinesSvg += '<line x1="' + a.x.toFixed(1) + '" y1="' + a.y.toFixed(1) + '" x2="' + b.x.toFixed(1) + '" y2="' + b.y.toFixed(1) + '" class="irr-lat ' + cls + '"/>';
      latLabelsSvg += '<text x="' + lx.toFixed(1) + '" y="' + (lab.y - 4).toFixed(1) + '" text-anchor="' + anchor + '" class="irr-lat-label ' + cls + '">' + label + '</text>';
    }
    chord(SOL_TILT, 'irr-tropic-n', '北回归线 23.44°N');
    chord(0, 'irr-equator', '赤道 0°');
    chord(-SOL_TILT, 'irr-tropic-s', '南回归线 23.44°S');

    // 地轴姿态随节气变化：夏至前倾、冬至后仰、二分侧立
    var np = { x: ECX + AXIS_LEN * nx, y: ECY + AXIS_LEN * ny };
    var sp = { x: ECX - AXIS_LEN * nx, y: ECY - AXIS_LEN * ny };
    var vertical = Math.abs(nx) < 0.05;
    var axisSvg =
      '<line x1="' + sp.x.toFixed(1) + '" y1="' + sp.y.toFixed(1) + '" x2="' + np.x.toFixed(1) + '" y2="' + np.y.toFixed(1) + '" class="irr-axis"/>' +
      '<circle cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="3" class="irr-pole"/>' +
      '<circle cx="' + sp.x.toFixed(1) + '" cy="' + sp.y.toFixed(1) + '" r="3" class="irr-pole irr-pole-s"/>' +
      (vertical
        ? '<text x="' + np.x.toFixed(1) + '" y="' + (np.y - 9).toFixed(1) + '" text-anchor="middle" class="irr-pole-label">北</text>' +
          '<text x="' + sp.x.toFixed(1) + '" y="' + (sp.y + 16).toFixed(1) + '" text-anchor="middle" class="irr-pole-label irr-pole-label-s">南</text>'
        : '<text x="' + (np.x + (nx < 0 ? -8 : 8)).toFixed(1) + '" y="' + (np.y - 4).toFixed(1) + '" text-anchor="' + (nx < 0 ? 'end' : 'start') + '" class="irr-pole-label">北</text>' +
          '<text x="' + (sp.x + (nx < 0 ? 8 : -8)).toFixed(1) + '" y="' + (sp.y + 12).toFixed(1) + '" text-anchor="' + (nx < 0 ? 'start' : 'end') + '" class="irr-pole-label irr-pole-label-s">南</text>');

    // 地轴倾角标注：自地心向上画黄道面法线（竖直虚线），在法线与地轴之间画夹角弧。
    // 地轴实际倾角全年恒为 23.44°；二分视角下偏轴分量沿视线被压平、投影成竖直（投影角 0°），
    // 故标注写「实际 23.44°／本视角投影 0°」，绝不把实际倾角写成 0°。
    var refTop = ECY - AXIS_LEN - 14;
    var tiltTxt = s.delta ? ('23.44° · ' + s.posture) : '23.44°（本视角投影 0°）· 侧立';
    var normalSvg = '<line x1="' + ECX + '" y1="' + ECY + '" x2="' + ECX + '" y2="' + refTop + '" class="irr-normal"/>' +
      '<text x="' + (ECX - 5) + '" y="' + (refTop + 12) + '" text-anchor="end" class="irr-normal-label">' +
      (vertical ? '黄道面法线（与地轴投影重合）' : '黄道面法线') + '</text>';
    var tiltSvg = '';
    if (!vertical) {
      var TR = 46;
      var ex2 = ECX + TR * nx, ey2 = ECY + TR * ny;
      tiltSvg = '<path d="M ' + ECX + ',' + (ECY - TR) + ' A ' + TR + ',' + TR + ' 0 0,' + (nx > 0 ? 1 : 0) +
        ' ' + ex2.toFixed(1) + ',' + ey2.toFixed(1) + '" class="irr-tilt-arc"/>';
    }
    // 倾角标注统一放在 SVG 左上角、向右排版（start）：二分视角的说明文字较长，
    // 旧版用 (ECX−9, end) 向左排版，秋分 ECX=175 时文字会越过 x=0 超出可视区。
    tiltSvg += '<text x="12" y="19" text-anchor="start" class="irr-tilt-label-muted">相对黄道面法线（实际倾角）</text>' +
      '<text x="12" y="33" text-anchor="start" class="irr-tilt-label">地轴倾角 ' + tiltTxt + '</text>';

    // 地日方位小图：左夏至、上春分、右冬至、下秋分，与主图四正位完全一致；
    // 只保留当前节气地球圆点上的那一条地轴斜线（北端朝右、右上倾 23.44°，与上方主图地轴同向，全年指向不变），
    // 其余三个点只画圆点、不再画地轴线，避免干扰当前节气的判读。
    // 另标出本图的观察视角位置：二分共用夏至点方向（视点=夏至点·左端）、
    // 二至共用春分点方向（视点=春分点·上端），在对应地球点画视点环与指向中心的视线。
    // 标题与视角说明统一排在小图下方，避免与上端视点的「视点」文字相撞。
    var insX = 354, insY = 48, insRX = 38, insRY = 14;
    var insetSvg = '<ellipse cx="' + insX + '" cy="' + insY + '" rx="' + insRX + '" ry="' + insRY + '" class="irr-orbit-inset"/>' +
      '<circle cx="' + insX + '" cy="' + insY + '" r="4" class="irr-inset-sun"/>';
    IRR_SEASONS.forEach(function (o) {
      var a = o.orbitParam * Math.PI / 180;
      var ox = insX + insRX * Math.cos(a), oy = insY + insRY * Math.sin(a);
      var cur = o.key === s.key;
      // 北端朝右：与主图 solAxis 的 (16.47, -37.98) 同向，即相对竖直右偏 23.44°
      var ax = Math.sin(SOL_TILT), ay = -Math.cos(SOL_TILT), al = 7.4;
      // 仅当前节气点画地轴线（与主图地轴同向：北端右上倾 23.44°）
      if (cur) insetSvg += '<line x1="' + (ox - ax * al).toFixed(1) + '" y1="' + (oy - ay * al).toFixed(1) +
        '" x2="' + (ox + ax * al).toFixed(1) + '" y2="' + (oy + ay * al).toFixed(1) +
        '" class="irr-inset-axis cur"/>';
      insetSvg += '<circle cx="' + ox.toFixed(1) + '" cy="' + oy.toFixed(1) + '" r="' + (cur ? 3.5 : 2.1) +
        '" class="irr-inset-pos' + (cur ? ' cur' : '') + '"/>';
    });
    // 视点落在对应节气点上：二分视角在夏至点（180°·左端），二至视角在春分点（270°·上端），
    // 均不与当前高亮的地球点重合，视线自视点指向中心太阳。
    var vp = (s.viewGroup === 'equinox' ? 180 : 270) * Math.PI / 180;
    var vx = insX + insRX * Math.cos(vp), vy = insY + insRY * Math.sin(vp);
    insetSvg += '<line x1="' + vx.toFixed(1) + '" y1="' + vy.toFixed(1) + '" x2="' + insX + '" y2="' + insY + '" class="irr-inset-view-ray"/>' +
      '<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="6.2" class="irr-inset-view-ring"/>' +
      '<text x="' + vx.toFixed(1) + '" y="' + (vy - 9).toFixed(1) + '" text-anchor="middle" class="irr-inset-view-cap">视点</text>' +
      '<text x="' + insX + '" y="' + (insY + insRY + 12) + '" text-anchor="middle" class="irr-inset-label irr-inset-head">地日方位（轨道）</text>' +
      '<text x="' + insX + '" y="' + (insY + insRY + 24) + '" text-anchor="middle" class="irr-inset-view">视角：' + s.view + '</text>' +
      '<text x="' + insX + '" y="' + (insY + insRY + 35) + '" text-anchor="middle" class="irr-inset-label irr-inset-tilt">' +
      (s.viewGroup === 'equinox' ? '二分共用 · 投影 0°' : '二至共用 · 投影 23.44°') + '</text>';

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="irr-card-svg" role="img" aria-label="' + s.name + '日照角度示意：太阳在' + (sunLeft ? '左' : '右') + '，地轴' + s.posture + '，' + s.direct + '">' +
      '<defs>' +
        '<radialGradient id="irrEarthGrad-' + s.key + '" cx="' + (sunLeft ? '35%' : '65%') + '" cy="28%"><stop offset="0%" stop-color="#a9d6cd"/><stop offset="100%" stop-color="#2f625c"/></radialGradient>' +
        '<radialGradient id="irrSunGrad-' + s.key + '"><stop offset="0%" stop-color="#f6c774"/><stop offset="100%" stop-color="#b23a2f"/></radialGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" class="irr-sky"/>' +
      rays +
      '<circle cx="' + SCX + '" cy="' + SCY + '" r="' + (SR + 9) + '" fill="rgba(246,199,116,.14)"/>' +
      '<circle cx="' + SCX + '" cy="' + SCY + '" r="' + SR + '" fill="url(#irrSunGrad-' + s.key + ')" class="irr-sun"/>' +
      '<text x="' + SCX + '" y="' + (SCY + 5) + '" text-anchor="middle" class="irr-sun-label">日</text>' +
      // 地球：朝向太阳的半球为昼，背向太阳的半球为夜
      '<circle cx="' + ECX + '" cy="' + ECY + '" r="' + ER + '" fill="url(#irrEarthGrad-' + s.key + ')" class="irr-earth"/>' +
      '<path d="M ' + ECX + ',' + (ECY - ER) + ' A ' + ER + ',' + ER + ' 0 0,' + (sunLeft ? '1' : '0') + ' ' + ECX + ',' + (ECY + ER) + ' Z" class="irr-night"/>' +
      '<ellipse id="irrMeridian-' + s.key + '" cx="' + ECX + '" cy="' + ECY + '" rx="17" ry="' + ER + '" class="irr-meridian"/>' +
      latLinesSvg +
      normalSvg +
      // 直射点始终位于地球正对太阳的一缘，其纬度恰为太阳赤纬 δ
      '<g transform="translate(' + (ECX - dir * ER) + ',' + ECY + ')"><circle cx="0" cy="0" r="4.2" class="irr-direct-dot"/><text x="0" y="-10" text-anchor="middle" class="irr-direct-label">' + s.direct + '</text></g>' +
      axisSvg + tiltSvg +
      // 月球轨道与月球（亮面恒朝太阳，暗面背向太阳）
      '<ellipse cx="' + ECX + '" cy="' + ECY + '" rx="78" ry="31" class="irr-moon-orbit"/>' +
      '<g id="irrMoon-' + s.key + '"><circle cx="0" cy="0" r="' + MOON_R + '" class="irr-moon"/><path id="irrMoonDark-' + s.key + '" d="M 0,-' + MOON_R + ' A ' + MOON_R + ',' + MOON_R + ' 0 0,' + (sunLeft ? '1' : '0') + ' 0,' + MOON_R + ' Z" class="irr-moon-dark"/><text x="0" y="-12" text-anchor="middle" class="irr-moon-label">月</text></g>' +
      latLabelsSvg +
      insetSvg +
      '</svg>';

    // 二分二至的「伏羲钟值日」：按精确值日算法（内圈 1 爻 1 日360日 + 外圈四正各1日）标注。
    // 四正卦位于各季之末、分至节点前一日（坤为年末二日），分至节气始自下一内卦之初爻。
    var IRR_DUTY = {
      '冬至': { no: 2, head: '冬至是年终 · <b>坤卦上下三爻卦各计 1 日</b>',
        sub: '平年下卦第 364 日、上卦第 365 日；闰年顺延为第 365、366 日。',
        note: '「一阳来复，新年复始」：复卦初阳（复初爻）为新年第一日、第 1 节气「冬至」始。' },
      '春分': { no: 11, head: '外圈正东 <b>泰卦</b> 计第 91 日（季末一日）',
        sub: '春分第 92 日起于困卦初爻（内圈 1 爻 1 日）。',
        note: '每季 3 月 90 日 + 1 正卦日 = 91 日，四季 364 日。' },
      '夏至': { no: 1, head: '外圈正南 <b>乾卦</b> 计第 182 日（季末一日）',
        sub: '平年整卦 1 日，夏至第 183 日起于姤卦初爻；闰年「归余于中」，乾下卦 182、上卦 183，姤初爻顺延至 184 日。',
        note: '此多出的一日即闰年 366 日之来源，与平年「归余于终」相对。' },
      '秋分': { no: 12, head: '外圈正西 <b>否卦</b> 计第 273 日（闰年第 274 日）',
        sub: '秋分第 274 日（闰年 275 日）起于节卦初爻。',
        note: '外圈四正各计 1 日；内圈 60 卦 360 爻、1 爻 1 日。' }
    };
    var duty = IRR_DUTY[s.name];
    var dutyGua = duty ? GUA.find(function (g) { return g.no === duty.no; }) : null;
    var dutyHtml = '';
    if (dutyGua) {
      dutyHtml = '<div class="irr-stat irr-stat-duty"><span>伏羲钟值日</span><div class="irr-duty-inline">' +
        '<svg viewBox="0 0 26 33" class="irr-duty-gua" aria-hidden="true">' + guaLinesSvg(dutyGua) + '</svg>' +
        '<div class="irr-duty-txt"><div>' + duty.head + '</div>' +
        '<div class="irr-duty-sub">' + duty.sub + ' · ' + dutyGua.symbol + ' ' + dutyGua.id + '</div>' +
        '<div class="irr-duty-note">' + duty.note + '</div></div></div></div>';
    }

    return '<div class="irr-card irr-card-' + s.key + '">' +
      '<div class="irr-card-head">' +
        '<div class="irr-card-title"><b>' + s.name + '</b><span>' + s.date + '</span></div>' +
        '<span class="irr-card-tag">' + s.half + '</span>' +
      '</div>' +
      '<div class="irr-card-stage">' + svg + '</div>' +
      '<div class="irr-card-stats">' +
        '<div class="irr-stat"><span>直射纬度</span><div><b>' + s.decl + '</b></div></div>' +
        '<div class="irr-stat"><span>地轴姿态</span><div><b>' + s.posture + '</b> · ' + s.tilt + '</div></div>' +
        '<div class="irr-stat"><span>日轴夹角</span><div><b>' + s.axis + '</b>（地轴与日光，90°−δ）</div></div>' +
        '<div class="irr-stat"><span>地照</span><div>' + s.day + '</div></div>' +
        '<div class="irr-stat"><span>月相</span><div><b data-irr-phase="' + s.key + '">月相</b>（亮面恒朝太阳，随月球绕地变化）</div></div>' +
        '<div class="irr-stat"><span>地日方位</span><div>' + s.orbit + '</div></div>' +
        '<div class="irr-stat irr-stat-view"><span>观察视角</span><div><b>' + s.viewShort + '</b> · ' + s.viewNote + '</div></div>' +
        dutyHtml +
      '</div>' +
    '</div>';
  }

  function irrCardsMarkup() {
    var cards = '';
    IRR_SEASONS.forEach(function (s) { cards += irrCardMarkup(s); });
    return '<div class="irr-grid">' + cards + '</div>' +
      '<div class="irr-notes">' +
        '<div class="irr-note">' +
          '<div class="irr-ref-h">南北回归线的角度范围</div>' +
          '<p>北回归线位于 <b>23.44°N</b>、南回归线位于 <b>23.44°S</b>（约 23°26′），其纬度数值正等于黄赤交角 ε≈23.44°。太阳直射点的纬度（太阳赤纬 δ）全年在 <b>23.44°N—23.44°S</b> 之间往返，南北总跨度 <b>46.88°</b>：夏至到最北 +23.44°、冬至到最南 −23.44°、春分秋分经过 0°，永远越不出两条回归线。定量关系：δ = arcsin(sin ε · sin λ)，λ 为太阳黄经（春分 0°、夏至 90°、秋分 180°、冬至 270°）。</p>' +
          '<p class="irr-note-sub">现今黄赤交角约 23°26′（≈23.44°，2026 年约 23.436°），在约 4.1 万年周期内于 22.1°—24.5° 间缓慢变化；两条回归线的纬度随黄赤交角同步移动，短期内可视为常数。</p>' +
        '</div>' +
        '<div class="irr-note">' +
          '<div class="irr-ref-h">四节气地轴角度与地日方位（对照）</div>' +
          '<table class="irr-table">' +
            '<thead><tr><th>节气</th><th>太阳赤纬 δ</th><th>直射点</th><th>地轴↔日光</th><th>地轴姿态／投影</th><th>观察视角</th><th>地日方位（小图）</th></tr></thead>' +
            '<tbody>' +
              '<tr><td><b>春分</b></td><td>0°</td><td>赤道</td><td>90.0°</td><td>侧立<br>投影 0°</td><td>夏至点方向<br>二分共用</td><td>上端 · 北归起点</td></tr>' +
              '<tr><td><b>夏至</b></td><td>+23.44°</td><td>北回归线</td><td>66.6°</td><td>前倾<br>投影 23.44°</td><td>春分点方向<br>二至共用</td><td>左端 · 远日点附近</td></tr>' +
              '<tr><td><b>秋分</b></td><td>0°</td><td>赤道</td><td>90.0°</td><td>侧立<br>投影 0°</td><td>夏至点方向<br>二分共用</td><td>下端 · 南藏起点</td></tr>' +
              '<tr><td><b>冬至</b></td><td>−23.44°</td><td>南回归线</td><td>113.4°</td><td>后仰<br>投影 23.44°</td><td>春分点方向<br>二至共用</td><td>右端 · 近日点附近</td></tr>' +
            '</tbody>' +
          '</table>' +
          '<p class="irr-note-sub"><b>四图按「二分一个视角、二至一个视角」分成两组</b>：春分、秋分共用<b>夏至点方向视角</b>（视线沿夏至—冬至轴），夏至、冬至共用<b>春分点方向视角</b>（视线沿春分—秋分轴）。日地左右由视点方位决定、同一组内恰好对调——<b>夏至、秋分太阳在左</b>（地球在右），<b>春分、冬至太阳在右</b>（地球在左），受光半球与直射点始终正对太阳。地轴在惯性空间中恒指北极星、相对黄道法线<b>恒倾 23.44°</b>：二分视角下地轴的偏轴分量正沿视线被压平，只剩法线分量，故<b>投影为竖直侧立、投影角 0°</b>——但<b>地轴实际倾角恒为 23.44°，绝不是 0°</b>，春分、秋分两图均已就此标注说明；二至视角下地轴与日地连线共面，23.44° 偏轴完整显示，<b>两图地轴同向左上倾</b>，夏至北极倾向左侧太阳（前倾，66.6°）、冬至同一指向的北极背离右侧太阳（后仰，113.4°）。图中竖直虚线为黄道面法线，上方文字给出的是<b>实际倾角</b>并注明本视角投影角。春秋分直射赤道、昼夜平分，但春分处于冬至→夏至的北归段、秋分处于夏至→冬至的南藏段；每图右上角轨道小图标出地球在公转轨道上的方位（<b>左夏至、上春分、右冬至、下秋分</b>，与主图四正位一致），视点环落在夏至点（二分视角）或春分点（二至视角），小图上<b>只保留当前节气地球圆点上的一条地轴斜线</b>（北端朝右、右上倾 23.44°，与上方主图地轴同向）表示全年不变的指向，另以视点环与视线标出该组的观察视角位置。</p>' +
        '</div>' +
        '<div class="irr-note">' +
          '<div class="irr-ref-h">伏羲钟值日算法与子时换日（张远山老师核定）</div>' +
          '<p><b>冬至是年终</b>：坤卦上下两个三爻卦各计 1 日（年末二日，平年第 364、365 日，闰年顺延至第 365、366 日）；<b>复卦初阳是新年第一日</b>（太阳历第 1 日；冬至交节当日 23:00 子初前为年终坤上卦，23:00 换日后即冬至次日全天为复初爻），一阳来复、新年复始。<b>内圈 60 卦 360 爻，1 爻 1 日，合计 360 日</b>（每月 5 卦 × 6 日 = 30 日）；<b>外圈 4 正卦（泰、乾、否、坤）各计 1 日</b>，每季 91 日、四季 364 日。<b>平年「归余于终」</b>：冬至坤卦上下卦各计 1 日，全年 <b>365 日</b>；<b>闰年「归余于中」</b>：夏至乾卦上下卦各计 1 日，全年 <b>366 日</b>。四张卡片中的「伏羲钟值日」即按此标注各分至节点前后之值日卦。</p>' +
          '<p class="irr-note-sub"><b>子时自 23:00 至次日 01:00</b>（23:00–00:00 子初、00:00–01:00 子正），值日换日以子初 23:00 为界；时辰、节气交节与太阳历日数均按东八区（UTC+8）计算，口径差异已在主图读数中分别列出。</p>' +
        '</div>' +
      '</div>';
  }

  // 外圈十二辟卦与节气色说明：主图下方，含按冬至起算的二十四节气色带与实时读数。
  function guaColorNoteMarkup() {
    var chips = '';
    for (var t = 0; t < 24; t++) {
      var i = (21 + t) % 24;
      var nm = JIEQI[i];
      var major = (i === 21 || i === 3 || i === 9 || i === 15);
      var col = guaTermColor(t);
      chips += '<span class="sol-gua-chip' + (major ? ' major' : '') + (guaColorIsLight(col) ? ' light' : '') + '" data-idx="' + i +
        '" style="background:' + col + '" title="' + nm + '">' + (major ? nm : '') + '</span>';
    }
    var legend = '';
    FOUR_COLORS.forEach(function (c) {
      legend += '<span class="sol-four-item' + (guaColorIsLight('rgb(' + c.rgb.join(',') + ')') ? ' light' : '') + '">' +
        '<i style="background:' + c.hex + '"></i>' + c.name + ' · ' + c.dir + ' · ' + c.jq + '</span>';
    });
    return '<div class="sol-gua-note">' +
      '<h3 class="sol-gua-note-title">外圈十二辟卦与节气色说明</h3>' +
      '<p><b>外圈十二辟卦值月。</b>本图演示的是地—日—月一年公转，故外圈只放与一年同构的<b>十二辟卦</b>：每卦正对一个地支月与一个中气，两气一卦、一卦一月；<b>子坤正对冬至、卯泰正对春分、午乾正对夏至、酉否正对秋分</b>，与内圈二十四节气严格共线过椭圆中心。十二卦六爻的阴阳消长（复一阳息至乾六阳、姤一阴消至坤六阴）正是一岁太阳南北往返、寒暑消息，即《伏羲之道》图4-5「太阳历计算尺」。</p>' +
      '<p><b>一种底色。</b>外圈十二辟卦的卦象整体放大，全部爻线统一用<b>同一种浅墨色</b>；阳爻实线、阴爻断开两段，只用形状区分阴阳，不按阴阳分色，也不作逐日值日的爻线变色。当前地支月所属辟卦以随节气渐变的<b>卦名色</b>提示，色带对应当前节气。</p>' +
      '<p><b>四种主色 · 四象传统色做设计渐变。</b>取本页页首「青龙青、朱雀朱、白虎白、玄武墨四色为纲」的四传统色，按四象方位配四正节气：<b>冬至（北·子）玄武墨 → 春分（东·卯）青龙青 → 夏至（南·午）朱雀朱 → 秋分（西·酉）白虎白 → 复归玄武墨</b>，与伏羲钟子上坤、卯东泰、午下乾、酉西否的四正卦相呼应。冬至阴极用墨、夏至阳极用朱、春分东方生发用青、秋分西方肃杀用白；四色之间按「当前节气 + 已入天数」在 RGB 空间连续插值，每六个节气走完一段。白虎白原色近于纸色，取略深的月白调 <b>#e8dfcd</b> 作设计色，以免与纸面相融。</p>' +
      '<div class="sol-four-legend" aria-label="四象传统色四种主色">' + legend + '</div>' +
      '<p><b>跟随节气与历日自动更新。</b>播放演示、调速或复位时，当前地支月所属辟卦的卦名色与节气色带均随模拟日期自动更新：<b>冬至→夏至</b>为阳仪·太阳北归（墨→青→朱），<b>夏至→冬至</b>为阴仪·太阳南藏（朱→白→墨），夏至即阴阳转换点。<b>时辰与换日：</b>子时自 <b>23:00 至次日 01:00</b>（23:00–00:00 为子初、00:00–01:00 为子正）；因本历以真实冬至交节时刻（东八区）起算，与星历节气交节、公历日期的显示口径已在读数中分别列出。逐日值日卦另见「分卦值日」「伏羲钟」等页。</p>' +
      '<div class="sol-gua-band" aria-label="二十四节气爻色渐变色带">' + chips + '</div>' +
      '<div class="sol-gua-live" id="solGuaLive">当前节气读取中…</div>' +
      '<p class="sol-gua-note-foot">色带自冬至起顺行至大雪，四正节气已标名；色块即当前地支月辟卦名与节气色带所用之色。</p>' +
      '</div>';
  }

  function solarMarkup() {
    var stars = '';
    var starSeed = [[40,60],[92,124],[144,48],[212,82],[300,44],[362,112],[434,58],[506,92],[574,48],[652,80],[712,124],
      [58,202],[702,212],[48,332],[722,342],[112,472],[202,502],[322,482],[444,512],[562,472],[684,502]];
    starSeed.forEach(function (p) {
      stars += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1" class="sol-star"/>';
    });
    return '<div class="solar-page-inner">' +
      '<div class="solar-toolbar">' +
        '<div class="solar-btnrow">' +
          '<button type="button" id="solarPlay" class="sol-primary">▶ 播放演示</button>' +
          '<button type="button" id="solarReset">复位</button>' +
        '</div>' +
        '<label class="sol-field">运行速度 <input type="range" id="solarSpeed" min="0.25" max="8" step="0.25" value="1"><span id="solarSpeedVal">1×</span></label>' +
        '<div class="sol-toggles">' +
          '<label><input type="checkbox" id="solTogEcl" checked> 黄道面</label>' +
          '<label><input type="checkbox" id="solTogAxis" checked> 地轴倾角</label>' +
          '<label><input type="checkbox" id="solTogMoon" checked> 月球轨道</label>' +
        '</div>' +
      '</div>' +
      '<div class="solar-stage">' +
        '<div class="sol-stage-view">' +
        '<svg id="solarSvg" class="solar-svg" viewBox="0 0 920 770" role="img" aria-label="太阳系运行模拟：地球公转、地轴倾角、月球绕地，月球外依次为二十四节气环与十二辟卦环">' +
          '<defs>' +
            '<radialGradient id="solSunGrad"><stop offset="0%" stop-color="#f0b45c"/><stop offset="100%" stop-color="#a4332f"/></radialGradient>' +
            '<radialGradient id="solEarthGrad"><stop offset="0%" stop-color="#8cc4bc"/><stop offset="100%" stop-color="#3b6e68"/></radialGradient>' +
          '</defs>' +
          '<g transform="translate(80,93)">' +
          '<g class="sol-stars">' + stars + '</g>' +
          // 侧视黄道面：地轨、节气环、辟卦环同心，全部按统一径向方位（solRadial）排布，
          // 地球、节气标签、辟卦标签在同一方位上严格共线且过椭圆中心 (380,290)。
          '<g>' +
          '<ellipse id="solEcl" cx="380" cy="290" rx="278" ry="' + SOL_RY.toFixed(2) + '" class="sol-ecliptic"/>' +
          '<ellipse cx="380" cy="290" rx="278" ry="' + SOL_RY.toFixed(2) + '" class="sol-orbit"/>' +
          // 真实地轨是椭圆，太阳位于一个焦点而非几何中心。a=278，e≈0.0167，故 c=a·e≈4.6；
          // 冬至（近日点）在右侧，焦点沿长轴略向右偏。
          '<g transform="translate(4.6,0)">' +
            '<circle cx="380" cy="290" r="34" class="sol-sun-glow"/>' +
            '<circle cx="380" cy="290" r="23" fill="url(#solSunGrad)" class="sol-sun"/>' +
            '<text x="380" y="296" text-anchor="middle" class="sol-sun-label">日</text>' +
          '</g>' +
          '<g id="solEarth">' +
            '<ellipse id="solMoonOrbit" cx="0" cy="0" rx="50" ry="' + (50 * SOL_K).toFixed(2) + '" class="sol-moon-orbit"/>' +
            '<g id="solMoon">' +
              '<circle cx="0" cy="0" r="5.5" class="sol-moon"/>' +
              '<path id="solMoonDark" d="M 0,-5.5 A 5.5,5.5 0 0,1 0,5.5 Z" class="sol-moon-dark"/>' +
              '<text x="0" y="-10" text-anchor="middle" class="sol-moon-label">月</text>' +
            '</g>' +
            // 侧视黄道面：视线近水平看去，黄道面投影成水平长轴。地轴相对黄道面法线（竖直）固定倾 23.44°，
            // 指向北极星方向；北天极黄经约 90°（夏至点方向），其黄道面内投影指向图右方，故地轴恒朝右上倾、全年不变。
            // 于是地球到左端（夏至）时太阳在右，北极朝右倾向太阳=夏至；到右端（冬至）时太阳在左，北极朝右背离太阳=冬至；
            // 春分（上）／秋分（下）时日地连线近竖直，地轴朝右倾与之成 23.44°，两次姿态一致。
            // 这根线在全年公转中始终平行移动、朝向不变——变的只是地球与太阳的相对位置。
            '<g id="solAxis">' +
              '<line x1="-16.47" y1="37.98" x2="16.47" y2="-37.98" class="sol-axis-line"/>' +
              '<circle cx="16.47" cy="-37.98" r="2.6" class="sol-pole"/>' +
              '<circle cx="-16.47" cy="37.98" r="2.6" class="sol-pole sol-pole-south"/>' +
              '<text x="23" y="-40" text-anchor="start" class="sol-pole-label">北</text>' +
              '<text x="-23" y="47" text-anchor="end" class="sol-pole-label sol-pole-label-south">南</text>' +
            '</g>' +
            '<circle cx="0" cy="0" r="11" fill="url(#solEarthGrad)" class="sol-earth"/>' +
          '</g>' +
          '</g>' +
          solarRingMarkup() +
          '</g>' +
        '</svg>' +
        '</div>' +
        '<div class="solar-readout" id="solarReadout"></div>' +
        '<p class="solar-readout-note">纪年与换日说明：黄帝纪年以公元前 2697 年为元年（甲子），公元年份 + 2697 即黄帝纪年，并以<b>立春</b>（东八区约 2 月 4 日）为干支岁首换年；岁次干支按 (太阳历年 − 4) mod 60 取天干、地支，与黄帝纪年 (N − 1) mod 60 同源于六十甲子。<b>伏羲太阳历另以「冬至·复初阳」为岁首</b>、以<b>子初 23:00</b> 换日，与上述干支岁首属两套历法口径，故读数分别列出；<b>子时 23:00–01:00</b>（23:00–00:00 子初、00:00–01:00 子正）。岁长按相邻两次真实冬至交节的东八区民用日差定为 365／366 日，平年 365 日「归余于终」、闰年 366 日「归余于中」，冬至当日 23:00 子初前属旧岁年终坤上卦、23:00 换日后冬至次日全天为复初爻新年第一日；因回归年约 365.2422 日，366 日岁约每四年一现而不与公历闰年严格同步；干支纪日、纪月未在此展开。</p>' +
      '</div>' +
      '<div class="sol-irr">' +
        '<div class="sol-irr-head">' +
          '<h3>二分二至 · 日照角度与月相（四图对照）</h3>' +
          '<p>把一年中最关键的四个节气——<b>春分、夏至、秋分、冬至</b>——各画一张正侧视图，并按观察视角分成两组：<b>二分（春分、秋分）共用一个「夏至点方向」视角</b>，<b>二至（夏至、冬至）共用一个「春分点方向」视角</b>。同一组内太阳左右恰好对调：<b>夏至、秋分太阳在左，春分、冬至太阳在右</b>，日光自太阳扇形射向地球，朝向太阳的半球为昼、背向太阳的半球为夜。地轴在惯性空间中始终指向北极星、相对黄道法线<b>恒倾 23.44°</b>，变的只是日地连线方向；但不同视角下它的投影大不相同：二分视角的视线沿夏至—冬至轴，<b>地轴的偏轴分量正好沿视线方向被压平</b>，图上投影成竖直侧立（投影角 0°）——<b>这不代表地轴倾角是 0°</b>，春分、秋分两图都已注明「本视角投影 0°、实际倾角恒 23.44°」；二至视角的视线沿春分—秋分轴，地轴与日光共面，23.44° 偏轴完整显示、两图地轴同向左上倾，故夏至北极倾向左侧太阳（<b>前倾</b>）直射北回归线 23.44°N、冬至同一指向的北极背离右侧太阳（<b>后仰</b>）直射南回归线 23.44°S，而春分、秋分直射赤道 0°、昼夜平分。每张图上方标出实际地轴倾角与本视角投影角，右上角小椭圆标出该节气地球在公转轨道上的方位（左夏至、上春分、右冬至、下秋分，与主图一致）、只以当前节气地球圆点上的一条地轴斜线（北端朝右、右上倾 23.44°，与上方主图地轴一致）表示全年不变的指向，并用视点环与视线标出该组观察视角所在位置；月球绕地缓慢运行、亮面恒朝太阳，可看到月相变化。</p>' +
        '</div>' +
        irrCardsMarkup() +
      '</div>' +
      '<div class="solar-explain">' +
        '<div class="sol-explain-col">' +
          '<h4>一 · 黄道与地日轴向角度</h4>' +
          bookFigMarkup('huagua/assets/fig1-2.jpg', '原书图1-2 地轴倾斜图：黄赤交角23.5°',
            '原书图1-2「地轴倾斜图：黄赤交角 23.5°」（张远山原创，书页 17）：黄道面与赤道面夹角 23.5°，自转轴与黄道面夹角 66.5°，北端恒指天球北极帝星。') +
          '<p>地轴相对黄道面的<b>法线</b>倾斜 <b>23.44°</b>，此即黄赤交角（相对黄道面本身为 66.56°）。地轴在一年公转中始终指向北极星附近，方向基本不变，于是太阳直射点在南北回归线之间往返，形成四季与二十四节气：直射北回归线为夏至，直射南回归线为冬至，两次直射赤道为春分、秋分。<b>本主图为侧视黄道面</b>：视线近水平看去，黄道面投影成一条扁椭圆，地轴相对黄道面法线（竖直）固定朝<b>右上</b>倾斜 23.44°、全年不变。四正方位由这条偏轴的指向物理地决定——北天极黄经约 90°（夏至点方向），其黄道面内投影指向图的右方：地球运行到<b>左侧（夏至）</b>时太阳在其右侧，北极朝右即<b>倾向</b>太阳（前倾）；运行到<b>右侧（冬至）</b>时太阳在其左侧，北极朝右即<b>背离</b>太阳（后仰）；<b>春分（上）、秋分（下）</b>时日地连线近竖直，地轴朝右倾与之成 23.44°，两次姿态完全一致。可见地轴朝向全年不变，变的只是地球与太阳的相对位置——这也正是四正位不能任意摆放、必须按偏轴方向定位的原因。</p>' +
          '<p><b>黄道</b>是地球绕日公转的轨道平面；从地面看，太阳一年在恒星背景上走过的视路径也称黄道。主图侧视黄道面：地轨、二十四节气环、十二辟卦环三者<b>同心、共用统一径向方位</b>（各环椭圆扁率略有微调以匀上下间距，径向仍按同一方位角严格对齐），地球运行到任一节气时都<b>严格落在同一条过椭圆中心的直线上</b>，与该节气的标签、对应辟卦三者共线，一目了然。由于侧视投影是线性压缩、二分二至在黄道上相差 90°，<b>冬至·夏至必须落在水平中心线的长轴两端、春分·秋分落在垂直中心线的短轴两端</b>：夏至—冬至连线严格水平，春分—秋分连线严格竖直，二者交于椭圆几何中心。<b>四正位不取俯视方位，而由地轴偏轴方向物理定位</b>：右侧为子位·坤卦（<b>正对冬至</b>，即「子正即冬至日」；冬至时北极背离太阳），左侧为午位·乾卦（正对夏至；夏至时北极倾向太阳），上方为卯位·泰卦（正对春分），下方为酉位·否卦（正对秋分）；这一对应关系与下方「二分二至」四图完全一致：夏至北极倾向太阳、冬至北极背离太阳、二分侧立。（若改为俯视黄道面的方位，四正位则会是《伏羲之道》图4-5、书页188 所载的上坤冬至／下乾夏至／右泰春分／左否秋分——那是将三维黄道面正投影到平面时的另一种视角，卦气对应关系不变，仅方位随视角旋转。）最外圈按节气时间自子坤、丑复、寅临、卯泰直至亥剥，每卦正对一个<b>中气</b>（地支月之「正」）：子坤正对冬至、丑复正对大寒、寅临正对雨水、卯泰正对春分、辰大壮正对谷雨、巳夬正对小满、午乾正对夏至、未姤正对大暑、申遁正对处暑、酉否正对秋分、戌观正对霜降、亥剥正对小雪；节气环上的虚线落在<b>相邻两气之间</b>（大雪与冬至中间、小寒与大寒中间……），即地支月的分界，把圆环分成十二瓣，每瓣包住一「中气」与紧随其后的「节」（冬至起月：如子月包冬至·小寒、丑月包大寒·立春，与图4-6、十二辟卦页一致），卦位正对瓣内的中气（月之正）而非瓣的几何中点。张远山据《宇宙人文论》又把复至乾称「天一气」至「天六气」（太阳北移、「归」），姤至坤称「地一气」至「地六气」（太阳南移、「藏」），十二辟卦本是标明太阳一年南北位移的历法图，而非单纯十二月卦。地轴倾角正是黄道面与天赤道面的夹角（由上方原书图1-2示意，原书取 23.5°，本页天文计算采用现代测定值 23.44°）。本页下方的<b>「二分二至 · 日照角度与月相（四图对照）」</b>把这套关系拆成春分、夏至、秋分、冬至四张正侧视图，每张都以<b>日光为参照</b>（夏至、秋分太阳在左，春分、冬至太阳在右，日光自太阳射向地球）：夏至地轴北极<b>前倾</b>、冬至<b>后仰</b>、二分因视角投影呈<b>竖直侧立</b>（投影 0°、实际倾角恒 23.44°）且春秋分姿态完全一致，直射点相应落在北回归线（23.44°N）、南回归线（23.44°S）或赤道（0°），永远介于南北回归线之间；昼夜半球、地球自转与月球月相也随之实时变化。要注意：地轴在惯性空间中始终指向北极星不变，图上看到的摆动只是换了个参照系的等效表现，并非地轴真的摇晃——地轴 ↔ 北极星恒不变（地轴相对黄道法线恒倾 23.44°），地轴 ↔ 日地连线随季节在 66.6°—113.4° 间变化（夏至 66.6°、二分 90°、冬至 113.4°）。</p>' +
          '<h4>二 · 太阳在焦点，冬至与夏至不等距</h4>' +
          '<p>真实地球轨道是椭圆，太阳位于<b>一个焦点</b>，不在几何中心。轨道偏心率 <b>e≈0.0167</b>，太阳偏离椭圆中心约 <b>250 万千米</b>；主图按同一偏心率把太阳略向冬至（近日点）一侧偏移。</p>' +
          '<p>因此冬至与夏至并不一样远：目前地球约在 <b>1 月初近日点</b>（约 1.471 亿千米）、<b>7 月初远日点</b>（约 1.521 亿千米）。冬至（12 月 21 日前后）约 <b>1.472 亿千米</b>，夏至（6 月 21 日前后）约 <b>1.521 亿千米</b>，冬至反而近约 <b>490 万千米（≈3.3%）</b>。四季寒暑的主因是<b>地轴倾角</b>造成的日照角度与昼长，而非日地距离——北半球寒冬恰逢近日点，正说明这一点。近日点、远日点日期还会因岁差与行星摄动缓慢移动。</p>' +
        '</div>' +
        '<div class="sol-explain-col">' +
          '<h4>三 · 月球绕地运行体系</h4>' +
          '<p>月球以约 <b>27.32 天（恒星月）</b>绕地球一周，白道（月球轨道面）与黄道面约成 <b>5.14°</b> 夹角。由于地球同时绕日公转，月相更替周期（朔望月）约为 <b>29.53 天</b>：朔（新月）→ 上弦 → 望（满月）→ 下弦 → 朔。主图右下角的月相、照亮比例与节气交节时刻由星历库 <b>js-ephemeris-lite</b>（VSOP2013/ELP-MPP02，按 DE441 校准）对当前模拟日期实时计算：月相取地心视黄经差（0=朔、90°=上弦、180°=望、270°=下弦），因此自动呈现真实的 29.53 天朔望周期与月龄差异，无需按固定速度外推。</p>' +
          '<p>月球被潮汐锁定，自转周期等于公转周期，故总以同一面朝向地球。日、月引力共同作用形成地球潮汐；潮汐摩擦又使地球自转逐渐减慢、月球以每年约 3.8 厘米的速度远离地球。</p>' +
          '<h4>四 · 与《伏羲之道》的呼应</h4>' +
          '<p>张远山把伏羲六十四卦与太极图复原为上古<b>阴阳合历的图像历</b>：太阳「北归」为阳仪、主上半年，「南藏」为阴仪、主下半年；先天八卦正名为「八节卦」，每节三气，共二十四节气。本图的二分二至，正与「七集六阶」页的太阳轨迹、「伏羲钟」页的节气环相呼应——天文观测是这套象数体系的经验基础。逐日值日则依张远山核定：<b>冬至是年终，坤卦上下两个三爻卦各计 1 日（年末二日）；复卦初阳是新年第一日，一阳来复、新年复始</b>；<b>内圈 60 卦 360 爻，1 爻 1 日，合计 360 日；外圈 4 正卦（泰、乾、否、坤）各计 1 日，每季 91 日、四季 364 日；平年「归余于终」坤上下卦各计 1 日成 365 日，闰年「归余于中」乾上下卦各计 1 日成 366 日</b>。一日始于<b>子时 23:00</b>（子初换日，23:00–00:00 子初、00:00–01:00 子正），故值日卦随子初切换。</p>' +
          '<h4>五 · 坤卦为何正对冬至</h4>' +
          '<p>《伏羲之道》与通行汉易「十二消息卦」的关键分歧正在此处：汉易以<b>复卦</b>配子月冬至（一阳来复）、<b>坤卦</b>配亥月小雪；张远山则据伏羲太极图复原为<b>坤卦正对冬至</b>——「上正北冬至即坤卦，下正南夏至即乾卦」，正东泰卦春分、正西否卦秋分，合称<b>太极四正图</b>（图4-5「十二地支分名值月图」书页188、图6-2「伏羲钟二十四节气图」书页315，外圈十二地支「子上坤、午下乾、卯东泰、酉西否」）。书中明言坤卦六阴爻对应冬至，是「上古伏羲族的太阳历<b>终始循环点</b>」；太极图阳鱼之尾、阴鱼之首均对应冬至，坤为阴极、阴鱼圆头含白点，故「冬至以后，一阳就生出来，就是一阳五阴的复卦」——坤、泰、乾、否四正卦之间各间隔十五卦，正对二分二至四个节点。</p>' +
          '<p>经咨询张远山老师，这一「终始循环点」在值日算法上有精确落实：<b>冬至为年终</b>，坤卦的<b>上坤、下坤两个三爻卦各计 1 日</b>，平年即第 364 日（下卦）与第 365 日（上卦），闰年顺延为第 365、366 日；<b>复卦初阳（初爻）为新年第一日</b>，即冬至次日全天（冬至交节当日 23:00 子初换日后即入新年），故「一阳来复，新年复始」。同理，泰、乾、否三正卦各占其前一季的季末一日（第 91、182、273 日），各季 3 月 90 日加正卦 1 日合 91 日；<b>平年「归余于终」</b>把回归年余分归于冬至坤卦（多计 1 日，共 365 日），<b>闰年「归余于中」</b>再把余分归于夏至乾卦（下、上卦各 1 日，共 366 日）。本页读数、二分二至四图及下文的卦象点亮均依此值日法（复初爻第 1 日、谦三爻第 15 日冬至终、困初爻第 92 日春分始、姤初爻第 183 日夏至始、剥上爻第 363 日大雪终、坤下 364 上 365）。子时为一日之始，<b>23:00 至次日 01:00</b>（23:00–00:00 子初、00:00–01:00 子正），换日以子初为界。</p>' +
          '<p>换算成本图角度即为——把全图相位归零到椭圆主轴，令冬至(i=21)与坤卦同在 <b>0°</b>，得节气基准 <b>a(i)=315°−15°·i</b>；于是春分 270°、夏至 180°、秋分 90° 分别正对泰、乾、否，四正卦全部落在长/短轴端点；十二中气与十二卦位 <b>ma(j)=−30°·j</b> 逐一重合；分界线取 <b>7.5°−s×30°</b>（7.5°、337.5°……）落在两气之间，把「冬至·小寒」等每两个节气包成一瓣；地球公转基准同步为 <b>180°</b>（夏至正对乾卦）。这也说明每卦所值是「以中气为正的一个地支月」，而非居中于两个节气之间。</p>' +
          '<h4>六 · 四正位与分界线为何必过中心</h4>' +
          '<p>本图是<b>侧视黄道面</b>的正投影，等价于把黄道圆做线性压缩 (x,y)→(x, K·y)。线性变换保持共线性与过原点性，因此黄道上相差 90° 的二分二至，压缩后<b>必然</b>分别落在椭圆的长轴两端与短轴两端——<b>冬至·夏至在水平中心线上、春分·秋分在垂直中心线上，二者交于椭圆几何中心</b>。这既是天文事实，也是绘图之据。</p>' +
          '<p>据此定图：① <b>相位</b>——节气 a(i)=315°−15°·i、辟卦 ma(j)=−30°·j、地球公转基准 180°，使冬至 0°（正右·坤）、夏至 180°（正左·乾）、春分 270°（正上·泰）、秋分 90°（正下·否）全部落在主轴端点；② <b>分界</b>——取 7.5°−s×30°，落在相邻两气之间，把「冬至·小寒」包在同一瓣内，12 条虚线两两相对，成 <b>6 条过中心的直线</b>；③ <b>共线</b>——地球、节气标签、辟卦标签、节气刻度、卦位刻度、分界虚线按同一径向方位排布，全部严格共线过中心，各环椭圆扁率仍可独立微调以匀上下间距。</p>' +
          '<h4>七 · 太阳在银河系中的上下起伏</h4>' +
          '<svg viewBox="0 0 280 168" class="sol-tilt-svg" role="img" aria-label="太阳绕银心公转的同时垂直穿越银盘平面上下振荡示意">' +
            '<rect x="12" y="70" width="256" height="28" class="sol-gal-disc"/>' +
            '<text x="16" y="66" class="sol-tilt-cap">银盘面</text>' +
            '<path d="M14,84 C54,84 60,24 100,24 S146,144 186,144 S232,84 266,84" class="sol-gal-wave"/>' +
            '<line x1="20" y1="84" x2="266" y2="84" class="sol-gal-mid"/>' +
            '<circle cx="100" cy="24" r="6" class="sol-gal-sun"/>' +
            '<text x="100" y="13" text-anchor="middle" class="sol-gal-sunlabel">太阳</text>' +
            '<line x1="100" y1="30" x2="100" y2="84" class="sol-gal-amp"/>' +
            '<text x="106" y="60" class="sol-gal-amptext">振幅 ≈±49–100 秒差距</text>' +
            '<text x="20" y="160" class="sol-tilt-cap">绕银心公转 →（约 2.2–2.5 亿年/圈，220–250 km/s）</text>' +
          '</svg>' +
          '<p>太阳带领太阳系绕<b>银河系中心</b>公转（约 220–250 km/s，一圈 <b>2.2–2.5 亿年</b>，称一个「银河年」），但轨道并非平圆：银盘的质量把偏离盘面的太阳不断拉回，使它像弹簧一样<b>垂直于银盘上下振荡</b>。振荡完整周期约 <b>5200 万–8500 万年</b>（常取 6000–7000 万年），即每约 <b>3000–3500 万年</b>穿越一次银盘面；振幅约距盘面 <b>±49–100 秒差距</b>（约 160–330 光年）。太阳现位于盘面上方约 <b>20.8 秒差距</b>。此外还有周期约 1.5 亿年的径向本轮运动，黄道面与银盘面约成 <b>60° 倾角</b>。</p>' +
          '<p>有研究（Shaviv 等，2014）指出地质记录的 δ¹⁸O 温度指标与太阳的银盘位置存在约 99.9% 置信度的相关性，推测宇宙射线通量变化可能影响气候乃至生物灭绝；也有观点认为穿越盘面时恒星密度升高会扰动奥尔特云、增加彗星撞击概率。但这些关联的<b>因果机制仍有争议、并非定论</b>，不能用来解释当前由 CO₂ 主导的全球变暖。</p>' +
          '<p class="sol-caveat">注：天文历算核心为 <b>js-ephemeris-lite</b>（开源，MPL-2.0；VSOP2013/TOP2013 + ELP/MPP02，按 DE441 校准），均按东八区（UTC+8）输出。月相（日月视距角、照亮比例）与二十四节气交节时刻按真实星历实时计算；图面轨道仍按椭圆等速示意（以便节气等分对齐与侧视地轴演示），因此节气环上的等分位置不代表真实轨道角速度。伏羲太阳历的 365／366 日值日序以相邻两次真实冬至交节的东八区民用日差定岁长（平年「归余于终」365 日、闰年「归余于中」366 日），因回归年 365.2422 日，366 日岁约每四年一现而不与公历闰年严格同步；冬至当日 23:00 子初前属旧岁年终坤上卦、子初换日后冬至次日为新年第一日复初爻；值日换日以子初 23:00 为界，与以 0 时为日界的公历日期在 23:00–24:00 之间可能相差一日，读数已分别列出。天体大小、轨道间距与倾角为示意，未按真实比例缩放。银河系振荡一节为侧视示意，水平为绕银心的公转方向、竖直为垂直盘面的位移，二者尺度悬殊，未按比例绘制。</p>' +
        '</div>' +
      '</div>' +
      guaColorNoteMarkup() +
      '<div class="solar-plain">' +
        '<h3 class="sol-plain-title">给外行看：一张图读懂历法难题</h3>' +
        '<p class="sol-plain-lead">当人类开始「仰观天文、俯察地理」，很快就遇到一个看似无解的问题——太阳和月亮给的两把尺子，怎么也量不齐。下面这张图讲清难在哪、怎么解。</p>' +
        '<h4 class="sol-plain-sub">阴阳历为何难以对齐？</h4>' +
        '<svg viewBox="0 0 620 356" class="sol-cal-svg" role="img" aria-label="阴阳历对齐难题：太阳年365.2422天与12个朔望月354.37天相差约11天，用十九年七闰补全">' +
          '<rect x="8" y="8" width="604" height="340" rx="8" class="sol-cal-frame"/>' +
          '<text x="24" y="34" class="sol-cal-sec">难在哪 · 两把尺子量不齐</text>' +
          '<text x="24" y="63" class="sol-cal-lbl">太阳年</text>' +
          '<rect x="96" y="50" width="420" height="18" rx="3" class="sol-cal-bar-y"/>' +
          '<text x="524" y="64" class="sol-cal-val">365.2422 天</text>' +
          '<text x="24" y="93" class="sol-cal-lbl">阴历年</text>' +
          '<rect x="96" y="80" width="407" height="18" rx="3" class="sol-cal-bar-b"/>' +
          '<text x="511" y="94" class="sol-cal-val">354.37 天</text>' +
          '<text x="24" y="124" class="sol-cal-line">差 ≈11 天：365.2422 ÷ 29.5306 = 12.368… 永远除不尽，春节每年提前 11 天。</text>' +
          '<line x1="24" y1="140" x2="596" y2="140" class="sol-cal-div"/>' +
          '<text x="24" y="166" class="sol-cal-sec">怎么解 · 十九年七闰把差值补回来</text>' +
          '<rect x="24" y="180" width="250" height="48" rx="5" class="sol-cal-eq"/>' +
          '<text x="149" y="201" text-anchor="middle" class="sol-cal-eq-t">19 年 × 365.2422</text>' +
          '<text x="149" y="219" text-anchor="middle" class="sol-cal-eq-n">≈ 6939.60 天</text>' +
          '<text x="310" y="212" text-anchor="middle" class="sol-cal-eq-sign">≈</text>' +
          '<rect x="346" y="180" width="250" height="48" rx="5" class="sol-cal-eq"/>' +
          '<text x="471" y="201" text-anchor="middle" class="sol-cal-eq-t">235 个月 × 29.5306</text>' +
          '<text x="471" y="219" text-anchor="middle" class="sol-cal-eq-n">≈ 6939.69 天</text>' +
          '<text x="24" y="248" class="sol-cal-line">19 年插入 7 个闰月，总天数几乎追平（仅差约 2 小时）；闰哪个月由「无中气之月置闰」定。</text>' +
          '<rect x="24" y="262" width="176" height="44" rx="5" class="sol-cal-step"/>' +
          '<text x="112" y="281" text-anchor="middle" class="sol-cal-step-t">① 观测定参数</text>' +
          '<text x="112" y="298" text-anchor="middle" class="sol-cal-step-n">圭表测影 · 数月相</text>' +
          '<path d="M204,284 L214,284 M210,281 L214,284 L210,287" class="sol-cal-arrow"/>' +
          '<rect x="222" y="262" width="176" height="44" rx="5" class="sol-cal-step"/>' +
          '<text x="310" y="281" text-anchor="middle" class="sol-cal-step-t">② 置闰补差值</text>' +
          '<text x="310" y="298" text-anchor="middle" class="sol-cal-step-n">十九年七闰</text>' +
          '<path d="M402,284 L412,284 M408,281 L412,284 L408,287" class="sol-cal-arrow"/>' +
          '<rect x="420" y="262" width="176" height="44" rx="5" class="sol-cal-step"/>' +
          '<text x="508" y="281" text-anchor="middle" class="sol-cal-step-t">③ 节气定农时</text>' +
          '<text x="508" y="298" text-anchor="middle" class="sol-cal-step-n">黄道 24 等分</text>' +
          '<text x="310" y="333" text-anchor="middle" class="sol-cal-concl">农历 ＝ 阴历定月 ＋ 阳历定年 → 阴阳合历</text>' +
        '</svg>' +
        '<p class="sol-cal-foot">若放任这 11 天不管，春节每年提前约 11 天，十几年后就会跑到夏天。解法是观测定出「岁实」（回归年 365.2422 天）与「朔策」（朔望月 29.5306 天）两个地基数字，再用置闰把差值补回去：祖冲之《大明历》365.2428（差约 46 秒，首创岁差），郭守敬《授时历》365.2425（与今公历同值却早三百多年），一步步把观测误差磨掉。节气属阳历、日期在公历中几乎固定，农历因此是「阴历定月、阳历定年」的阴阳合历——先民没有整除的答案，就用图像和闰月把日月两套时间缝在了一起。</p>' +
      '</div>' +
      shangbianTimelineMarkup() +
    '</div>';
  }

  function renderSolar() {
    panel.innerHTML = '<div class="view-panel solar-page">' +
      '<h2>' + VIEW.solar.title + '</h2>' +
      '<p class="view-note">' + VIEW.solar.note + '</p>' +
      solarMarkup() +
      '</div>';

    var earthEl = document.getElementById('solEarth');
    var moonEl = document.getElementById('solMoon');
    var moonDarkEl = document.getElementById('solMoonDark');
    var eclEl = document.getElementById('solEcl');
    var axisEl = document.getElementById('solAxis');
    var moonOrbitEl = document.getElementById('solMoonOrbit');
    var readout = document.getElementById('solarReadout');
    var solarSvgEl = document.getElementById('solarSvg');
    var guaLiveEl = document.getElementById('solGuaLive');
    var guaChips = [].slice.call(document.querySelectorAll('.sol-gua-chip'));
    var guaGroups = [];
    for (var gj = 0; gj < 12; gj++) guaGroups.push(document.getElementById('solGua-' + gj));

    // ===== 二分二至 · 日照角度与月相四图（固定节气）=====
    var irrCards = [];
    IRR_SEASONS.forEach(function (s) {
      var moonEl = document.getElementById('irrMoon-' + s.key);
      if (!moonEl) return;
      var sunLeft = (s.key === 'xiazhi' || s.key === 'qiufen');
      irrCards.push({
        moonEl: moonEl,
        meridianEl: document.getElementById('irrMeridian-' + s.key),
        phaseEl: document.querySelector('[data-irr-phase="' + s.key + '"]'),
        ecx: sunLeft ? 245 : 175,
        sunDeg: sunLeft ? 180 : 0
      });
    });
    var irrAnim = { angle: 0.9, spin: 0, lastTs: null };
    function irrPhaseName(a) {
      return (a < 22.5 || a >= 337.5) ? '朔·新月' :
        (a < 67.5 ? '蛾眉月' : (a < 112.5 ? '上弦月' : (a < 157.5 ? '盈凸月' :
        (a < 202.5 ? '望·满月' : (a < 247.5 ? '亏凸月' : (a < 292.5 ? '下弦月' : '残月'))))));
    }
    function drawIrrCards() {
      var ECY = 132, MRX = 78, MRY = 31;
      var rx = Math.max(4, Math.abs(Math.cos(irrAnim.spin)) * 17).toFixed(2);
      irrCards.forEach(function (c) {
        var ECX = c.ecx;
        var mx = ECX + MRX * Math.cos(irrAnim.angle);
        var my = ECY + MRY * Math.sin(irrAnim.angle);
        // 月球相对太阳方位的距角 α（太阳在左为 180°、在右为 0°）：0°=朔、90°=上弦、180°=望、270°=下弦
        var ma = Math.atan2((my - ECY) / MRY, (mx - ECX) / MRX) * 180 / Math.PI;
        var alpha = (((c.sunDeg - ma) % 360) + 360) % 360;
        var illum = (1 - Math.cos(alpha * Math.PI / 180)) / 2;
        var ptext = irrPhaseName(alpha) + ' · 照亮 ' + Math.round(illum * 100) + '%';
        c.moonEl.setAttribute('transform', 'translate(' + mx.toFixed(2) + ',' + my.toFixed(2) + ')');
        if (c.meridianEl) c.meridianEl.setAttribute('rx', rx);
        if (c.phaseEl) c.phaseEl.textContent = ptext;
      });
    }
    function irrTick(ts) {
      if (irrAnim.lastTs !== null) {
        var idt = Math.min(ts - irrAnim.lastTs, 80);
        irrAnim.angle += idt * 0.00018;   // 月球缓慢绕地
        irrAnim.spin += idt * 0.0006;     // 地球缓慢自转
      }
      irrAnim.lastTs = ts;
      drawIrrCards();
    }

    var playBtn = document.getElementById('solarPlay');
    var resetBtn = document.getElementById('solarReset');
    var speedEl = document.getElementById('solarSpeed');
    var speedVal = document.getElementById('solarSpeedVal');
    var togEcl = document.getElementById('solTogEcl');
    var togAxis = document.getElementById('solTogAxis');
    var togMoon = document.getElementById('solTogMoon');

    var CX = 380, CY = 290;
    // day=0 定为夏至（约 6/21），侧视图中夏至在参数角 180°（正左·长轴端点），正对乾卦。
    // 节气每 365.25/24 天更替一次，参数角每 15° 一格——两者严格同步且随 day 递减：
    // 夏至180°→秋分90°→冬至0°→春分270°→夏至180°，与节气标签 a(i)=315°−15°·i 完全重合。
    var JQ_STEP = 365.25 / 24;      // ≈15.21875 天一个节气
    var SUMMER_PARAM = 180;         // 夏至在参数角 180°（= 315 − 9×15），正对乾卦；冬至 0° 正对坤卦，地球与节气环同步
    function currentSimDay() {
      var now = new Date();
      var y = now.getFullYear();
      var summer = new Date(y, 5, 21); // 6月21日 夏至
      var base = now >= summer ? summer : new Date(y - 1, 5, 21);
      return (now - base) / 86400000;
    }
    // 旧的内置简化月相算法（保留作离线后备）：太阳/月球黄经 + 主要摄动项，求日月距角 E（度）。
    function moonElongationLegacyDeg(date) {
      var d = (date.getTime() - Date.UTC(1999, 11, 31, 0, 0)) / 86400000;
      var R = Math.PI / 180;
      var ws = 282.9404 + 4.70935e-5 * d;
      var Ms = ((356.0470 + 0.9856002585 * d) % 360 + 360) % 360;
      var es = 0.016709 - 1.151e-9 * d;
      var Es = Ms + es / R * Math.sin(Ms * R) * (1 + es * Math.cos(Ms * R));
      var xv = Math.cos(Es * R) - es, yv = Math.sqrt(1 - es * es) * Math.sin(Es * R);
      var lonS = Math.atan2(yv, xv) / R + ws;
      var N = 125.1228 - 0.0529538083 * d;
      var w = 318.0634 + 0.1643573223 * d;
      var M = ((115.3654 + 13.0649929509 * d) % 360 + 360) % 360;
      var a = 60.2666, e = 0.0549;
      var E = M * R;
      for (var i = 0; i < 10; i++) E -= (E - e * Math.sin(E) - M * R) / (1 - e * Math.cos(E));
      var xv2 = a * (Math.cos(E) - e), yv2 = a * Math.sqrt(1 - e * e) * Math.sin(E);
      var v = Math.atan2(yv2, xv2) / R, r = Math.sqrt(xv2 * xv2 + yv2 * yv2);
      var vw = (v + w) * R, Nr = N * R, ir = 5.1454 * R;
      var xh = r * (Math.cos(Nr) * Math.cos(vw) - Math.sin(Nr) * Math.sin(vw) * Math.cos(ir));
      var yh = r * (Math.sin(Nr) * Math.cos(vw) + Math.cos(Nr) * Math.sin(vw) * Math.cos(ir));
      var lonM = Math.atan2(yh, xh) / R;
      var Lm = M + w + N, Ls = Ms + ws, D = (Lm - Ls) * R, F = (Lm - N) * R, Mr = M * R, MSr = Ms * R;
      lonM += -1.274 * Math.sin(Mr - 2 * D) + 0.658 * Math.sin(2 * D) - 0.186 * Math.sin(MSr)
        - 0.059 * Math.sin(2 * Mr - 2 * D) - 0.057 * Math.sin(Mr - 2 * D + MSr) + 0.053 * Math.sin(Mr + 2 * D)
        + 0.046 * Math.sin(2 * D - MSr) + 0.041 * Math.sin(Mr - MSr) - 0.035 * Math.sin(D)
        - 0.031 * Math.sin(Mr + MSr) - 0.015 * Math.sin(2 * F - 2 * D) + 0.011 * Math.sin(Mr - 4 * D);
      return ((lonM - lonS) % 360 + 360) % 360;
    }
    // 接入 js-ephemeris-lite（本地打包，VSOP2013/ELP-MPP02，按 DE441 校准）：
    // 直接按模拟日期求地心视黄经差（phaseCycle 0=朔 0.25=上弦 0.5=望 0.75=下弦）与照亮比例。
    // 若脚本未加载或异常，自动回退到上方内置近似算法，保证离线可用。
    var MOON_STATE_KEY = null, MOON_STATE_VAL = null;
    function moonStateAt(date) {
      var key = date.getTime();
      if (key === MOON_STATE_KEY && MOON_STATE_VAL) return MOON_STATE_VAL;
      var lib = window.JsEphemerisLite;
      if (lib && lib.moonIllumination && lib.JulianTime) {
        try {
          var info = lib.moonIllumination(lib.JulianTime.fromDate(date).jdTT, { accuracy: 'mid' });
          MOON_STATE_KEY = key;
          MOON_STATE_VAL = {
            E: info.phaseCycle * 2 * Math.PI,
            illum: info.illuminatedFraction,
            elongDeg: info.solarElongationDeg,
            source: 'js-ephemeris-lite'
          };
          return MOON_STATE_VAL;
        } catch (err) {}
      }
      var Edeg = moonElongationLegacyDeg(date), R = Math.PI / 180;
      MOON_STATE_KEY = key;
      MOON_STATE_VAL = { E: Edeg * R, illum: (1 - Math.cos(Edeg * R)) / 2, elongDeg: 180 - Math.abs(180 - Edeg), source: 'legacy' };
      return MOON_STATE_VAL;
    }
    // 真实二十四节气：按模拟日期用 js-ephemeris-lite 的气朔解算取真实交节时刻（UTC+8），按年缓存。
    var TERM_CACHE = {};
    function termEventsOfYear(year) {
      if (TERM_CACHE[year]) return TERM_CACHE[year];
      var lib = window.JsEphemerisLite;
      if (!(lib && lib.getQiShuoYear)) return null;
      try {
        var data = lib.getQiShuoYear(year, {
          utcOffsetMinutes: 480, mode: 'china-astronomical',
          includeSolarTerms: true, lunarPhaseAnglesDeg: []
        });
        var list = [];
        data.events.forEach(function (e) {
          if (e.kind !== 'solar-term') return;
          var t = e.localTime;
          list.push({
            name: e.name, y: t.year, m: t.month, d: t.day, h: t.hour, mi: t.minute,
            ts: Date.UTC(t.year, t.month - 1, t.day, t.hour - 8, t.minute, Math.floor(t.second || 0)),
            label: t.month + '月' + t.day + '日 ' + (t.hour < 10 ? '0' : '') + t.hour + ':' + (t.minute < 10 ? '0' : '') + t.minute
          });
        });
        list.sort(function (a, b) { return a.ts - b.ts; });
        TERM_CACHE[year] = list;
        return list;
      } catch (err) { return null; }
    }
    function realTermInfo(date) {
      var y = date.getFullYear();
      var evs = termEventsOfYear(y);
      if (!evs || !evs.length) return null;
      var now = date.getTime();
      if (now < evs[0].ts) {
        var prev = termEventsOfYear(y - 1);
        if (prev && prev.length) evs = prev.concat(evs);
      }
      if (now >= evs[evs.length - 1].ts) {
        var next = termEventsOfYear(y + 1);
        if (next && next.length) evs = evs.concat(next);
      }
      var cur = null, nxt = null;
      for (var i = 0; i < evs.length; i++) {
        if (evs[i].ts <= now) cur = evs[i];
        else { nxt = evs[i]; break; }
      }
      if (!cur || !nxt) return null;
      return {
        name: cur.name, label: cur.label, nextName: nxt.name, nextLabel: nxt.label,
        into: (now - cur.ts) / 86400000, toNext: (nxt.ts - now) / 86400000
      };
    }
    function fmtDate(day) {
      var p = shanghaiParts(simDate(day).getTime());
      return (p.m + 1) + '月' + p.d + '日';
    }
    // 黄帝纪年与天干地支：以公元前 2697 年为黄帝元年（该年甲子），并以立春为干支岁首换年。
    // 注意：这与伏羲太阳历「冬至·复初阳」换年属两套历法口径，不可混同。
    // 公元 y 年立春后即黄帝 (y+2697) 年；岁次干支序号 (y−4) mod 60 与 (黄帝年−1) mod 60 自洽
    // （2696 ≡ 56 ≡ −4 mod 60），故黄帝纪年与六十甲子同源、年号与岁次不会错位。
    var TIANGAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    function huangdiGanzhi(dt) {
      var p = shanghaiParts(dt.getTime());
      var y = p.y, m = p.m + 1, d = p.d;
      if (m < 2 || (m === 2 && d < 4)) y -= 1; // 立春（约 2/4）之前仍属上一太阳历年
      var n = ((y - 4) % 60 + 60) % 60;
      return { year: y + 2697, solarYear: y, gan: TIANGAN[n % 10], zhi: DIZHI[n % 12], gz: TIANGAN[n % 10] + DIZHI[n % 12] };
    }
    // 按真实冬至交节时刻（UTC+8、子初换日）推算当前伏羲太阳历日序与平／闰年。
    // 与伏羲钟统一口径：冬至当日（23:00 子初前）为年终最后一日坤上卦；
    // 冬至当日 23:00 子初换日起进入新年，冬至次日为第 1 日「复初爻」。
    // 岁长按相邻两次冬至民用日差（平 365 / 闰 366），与「归余于终／归余于中」相应。
    function fuxiSolarYearOf(dt) {
      var fy = fuxiYearFromDongzhi(dt.getTime(), termEventsOfYear);
      if (!fy) return null;
      return { dayNo: fy.dayNo, leap: fy.leap, yearLen: fy.yearLen,
        dongzhiLabel: fy.dongzhi.label, yearEnd: fy.yearEnd, duty: fy.duty };
    }
    // 判定当前所处的节气「区间」：夏至为索引 9，每 JQ_STEP 天交一节，环绕 24 格。
    // 与地图一致——地球落在两个标签之间时，标注它刚进入的那个节气（如 12 月显示「大雪」）。
    function nearestJieqi(day) {
      var d = ((day % 365.25) + 365.25) % 365.25;
      var stepN = d / JQ_STEP;                       // 距夏至多少个节气步长（浮点）
      var cur = Math.floor(stepN);                    // 当前节气区间的起点步数
      var idx = ((9 + cur) % 24 + 24) % 24;
      var into = (stepN - cur) * JQ_STEP;             // 已进入本节气多少天
      var nextIdx = ((9 + cur + 1) % 24 + 24) % 24;
      return { name: JIEQI[idx], next: JIEQI[nextIdx], into: into, toNext: JQ_STEP - into };
    }
    var SIM_BASE_MS = Date.now();
    var MOON_BASE_DAY = currentSimDay();
    // 模拟日 → 真实日期（页面打开时对齐当下，此后按 sim.day 差值平移）
    function simDate(day) { return new Date(SIM_BASE_MS + (day - MOON_BASE_DAY) * 86400000); }
    var sim = { day: MOON_BASE_DAY, speed: 1, playing: false };
    var raf = null, lastTs = null;

    function applyToggles() {
      eclEl.style.display = togEcl.checked ? '' : 'none';
      axisEl.style.display = togAxis.checked ? '' : 'none';
      moonOrbitEl.style.display = togMoon.checked ? '' : 'none';
      moonEl.style.display = togMoon.checked ? '' : 'none';
    }
    // 外圈十二辟卦值月：每卦正对一个地支月与一个中气，当前地支月所属辟卦的卦名随节气色突出，
    // 卦象六爻统一浅墨底色，不作逐日值日的爻线变色。
    function updateMonthHighlight(jqName, jqInto) {
      var qi = JIEQI.indexOf(jqName);
      if (qi < 0) qi = 21;
      // 节气瓣（冬至起月，与图4-6/十二辟卦页一致）：冬至·小寒(子坤)、大寒·立春(丑复)……每瓣两气，辟卦正对瓣内中气。
      var j = Math.floor(((qi - 21 + 24) % 24) / 2);
      var tc = ((qi - 21) % 24 + 24) % 24 + jqInto / JQ_STEP;
      var color = guaTermColor(tc);
      solarSvgEl.style.setProperty('--gua-lit', color);
      for (var g = 0; g < 12; g++) {
        if (guaGroups[g]) guaGroups[g].classList.toggle('cur', g === j);
      }
      guaChips.forEach(function (c) {
        c.classList.toggle('cur', Number(c.getAttribute('data-idx')) === qi);
      });
      var gua = GUA.find(function (x) { return x.no === SOL_MONTH_NOS[j]; });
      if (guaLiveEl) {
        guaLiveEl.innerHTML = '当前节气 <b>' + jqName + '</b>（已入 ' + jqInto.toFixed(1) + ' 天） · ' +
          '<b>' + DIZHI[j] + '月 · ' + gua.name + '</b> 值月 · 节气色 <i class="sol-gua-swatch" style="background:' + color + '"></i>' +
          guaTermSegName(tc) + '（' + (tc < 12 ? '阳仪·北归' : '阴仪·南藏') + '）';
      }
      return { j: j, name: gua ? gua.name : '' };
    }

    function draw() {
      // 绘图参数角与节气标签共用同一体系：夏至(day=0)在 180°，每 15° 一节气、随 day 递减；冬至 0° 正对坤卦。
      // 地球用 solRadial 落在统一屏幕方位上，与同方位的节气标签、辟卦标签严格共线过椭圆中心。
      var aDeg = SUMMER_PARAM - sim.day / 365.25 * 360;
      // 物理公转角（day=0 夏至为 0），用于月相与日地距离，避免叠加绘图偏移。
      var ph = sim.day / 365.25 * 2 * Math.PI;
      // 月相直接由星历库按「模拟日期」算真实日月距角（phaseCycle），不再用常数速度线性外推。
      var simDt = simDate(sim.day);
      var mState = moonStateAt(simDt);
      var Eelong = mState.E;
      var ep = solRadial(SOL_RX, SOL_K, aDeg);
      var ex = CX + ep.x, ey = CY + ep.y;
      // 地球→太阳的屏幕方位（太阳在中心略偏右的焦点上）；月球绕地轨道面≈黄道面，局部扁率仍为 SOL_K，
      // 故把「距日方位」反算成该局部椭圆的参数角，保证月球仍落在画出的月球轨道上且亮面朝太阳。
      var sunScreen = solScreenAngle(aDeg) + Math.PI;
      var phi = solParamFromScreen(sunScreen - Eelong, SOL_K);
      var mdx = 50 * Math.cos(phi);
      var mdy = 50 * SOL_K * Math.sin(phi);

      earthEl.setAttribute('transform', 'translate(' + ex.toFixed(2) + ',' + ey.toFixed(2) + ')');
      moonEl.setAttribute('transform', 'translate(' + mdx.toFixed(2) + ',' + mdy.toFixed(2) + ')');
      // 月球月相：暗面（背光半圆）朝向背向太阳的方向，亮面始终朝太阳。
      // 太阳位于中心略偏右 (384.6,290)；月球世界坐标 = 地球 + 月球局部偏移。
      var moonWX = ex + mdx, moonWY = ey + mdy;
      var darkAng = Math.atan2(moonWY - 290, moonWX - 384.6) * 180 / Math.PI;
      moonDarkEl.setAttribute('transform', 'rotate(' + darkAng.toFixed(2) + ')');

      var alpha = ((Eelong * 180 / Math.PI) % 360 + 360) % 360;
      var illum = (mState.illum != null) ? mState.illum : (1 - Math.cos(alpha * Math.PI / 180)) / 2;
      var phase = (alpha < 22.5 || alpha >= 337.5) ? '朔·新月' :
        (alpha < 67.5 ? '蛾眉月' :
        (alpha < 112.5 ? '上弦月' :
        (alpha < 157.5 ? '盈凸月' :
        (alpha < 202.5 ? '望·满月' :
        (alpha < 247.5 ? '亏凸月' :
        (alpha < 292.5 ? '下弦月' : '残月'))))));
      // 节气读数优先用星历库真实交节时刻；库不可用时退回等速示意区间。
      var jqReal = realTermInfo(simDt);
      var jqLine, jqName, jqInto;
      if (jqReal) {
        jqName = jqReal.name; jqInto = jqReal.into;
        jqLine = '<span>当前节气：<b>' + jqReal.name + '</b>（星历 ' + jqReal.label + ' 交节 · 已入 ' + jqReal.into.toFixed(1) +
          ' 天 · 距' + jqReal.nextName + ' ' + jqReal.nextLabel + ' 约 ' + jqReal.toNext.toFixed(1) + ' 天）</span>';
      } else {
        var jq = nearestJieqi(sim.day);
        jqName = jq.name; jqInto = jq.into;
        jqLine = '<span>当前节气：<b>' + jq.name + '</b>（已入 ' + Math.round(jq.into) + ' 天 · 距' + jq.next + '约 ' + Math.round(jq.toNext) + ' 天）</span>';
      }
      var monthInfo = updateMonthHighlight(jqName, jqInto);
      // 椭圆轨道的日地距离：以近日点（冬至侧）为真近点角 0，r=a(1-e²)/(1+e·cosν)。
      var e = 0.0167, nu = ph + Math.PI;
      var rAu = (1 - e * e) / (1 + e * Math.cos(nu));
      var hd = huangdiGanzhi(simDt);
      var sc = shichenInfo(simDt);
      var fy = fuxiSolarYearOf(simDt);
      readout.innerHTML =
        '<span>日历：<b>黄帝纪年 ' + hd.year + ' 年</b> · 岁次 <b>' + hd.gz + '</b>（天干' + hd.gan + ' · 地支' + hd.zhi +
          '）· <b>' + fmtDate(sim.day) + '</b>（公元 ' + hd.solarYear + ' 年 · 自夏至第 <b>' + Math.floor(sim.day) + '</b> 天）</span>' +
        '<span>时辰：<b>' + sc.label + '</b>（子时 23:00–01:00，子初换日）</span>' +
        jqLine +
        '<span>值月卦：<b>' + monthInfo.name + '</b>（' + DIZHI[monthInfo.j] + '月 · 十二辟卦正对中气）</span>' +
        (fy ? '<span>伏羲太阳历：第 <b>' + fy.dayNo + '</b> 日 / ' + fy.yearLen + ' 日（冬至起算，子初换日）</span>' : '') +
        '<span>日地距离：<b>' + (rAu * 1.496).toFixed(2) + '</b> 亿千米（近日点 1.471 · 远日点 1.521）</span>' +
        '<span>月相：<b>' + phase + '</b>（照亮 ' + Math.round(illum * 100) + '%，日月距角 ' + Math.round(alpha) + '°，' + (alpha < 180 ? '渐盈' : '渐亏') + '）</span>' +
        '<span>公转 <b>' + (sim.day / 365.25).toFixed(2) + '</b> 周 · 月球绕地 <b>' + (sim.day / 27.32).toFixed(1) + '</b> 周 · 星历 <b>' + (mState.source === 'js-ephemeris-lite' ? 'js-ephemeris-lite' : '内置近似') + '</b></span>';
    }
    function frame(ts) {
      if (lastTs !== null && sim.playing) {
        var dt = Math.min(ts - lastTs, 80);
        sim.day += dt * 0.01 * sim.speed;
      }
      lastTs = ts;
      draw();
      irrTick(ts);
      raf = requestAnimationFrame(frame);
    }
    function syncPlayBtn() {
      playBtn.textContent = sim.playing ? '⏸ 暂停' : '▶ 播放演示';
    }
    playBtn.addEventListener('click', function () {
      sim.playing = !sim.playing;
      lastTs = null;
      syncPlayBtn();
    });
    resetBtn.addEventListener('click', function () {
      sim.day = currentSimDay();
      sim.playing = false;
      sim.speed = 1;
      speedEl.value = '1';
      speedVal.textContent = '1×';
      lastTs = null;
      syncPlayBtn();
      draw();
    });
    speedEl.addEventListener('input', function () {
      sim.speed = parseFloat(speedEl.value);
      speedVal.textContent = sim.speed + '×';
      // 选加速（>1×）后自动开始快速演示，不必再手动点播放
      if (sim.speed > 1 && !sim.playing) {
        sim.playing = true;
        lastTs = null;
        syncPlayBtn();
      }
    });
    [togEcl, togAxis, togMoon].forEach(function (el) { el.addEventListener('change', applyToggles); });
    applyToggles();
    syncPlayBtn();
    draw();
    raf = requestAnimationFrame(frame);
    solarStop = function () {
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null; lastTs = null;
    };
  }

  function renderPanel() {
    var id = state.tab;
    activeBox = null;
    if (solarStop) { solarStop(); solarStop = null; }
    if (fuxiClockStop) { fuxiClockStop(); fuxiClockStop = null; }
    if (id === 'solar') { renderSolar(); return; }
    if (id === 'qiji') {
      renderQiji();
      return;
    }
    if (id === 'xudong') {
      renderXudong();
      return;
    }
    if (id === 'taiyin') {
      renderTaiyin();
      return;
    }
    var n = N_BY_TAB[id] || 6;
    panel.innerHTML = '<div class="view-panel">' +
      '<h2>' + VIEW[id].title + '</h2>' +
      '<p class="view-note">' + VIEW[id].note + '</p>' +
      drawLayoutMarkup(n, id) +
      extraContent(id) +
      '</div>';
    var boxOpts = { showReading: true };
    if (N_BY_TAB[id]) {
      boxOpts.delay = 1000;
      boxOpts.onCommit = refreshLowDiagrams;
      boxOpts.onChange = refreshLowDiagrams;
    } else {
      // 所有六爻页（六十四卦、分卦值日、十二辟卦、正二进制方圆图、伏羲钟）统一延时成卦：
      // 填满六爻后稍候一秒方落图，期间可继续改爻，确保画出的是自己要的卦；
      // 落图后该卦在本页各图中变色显示，点击已变色的卦位可取消显示、重新画卦。
      boxOpts.delay = 1000;
      boxOpts.onCommit = refreshDoneMarks;
      boxOpts.onChange = refreshDoneMarks;
    }
    activeBox = bindDrawBox(id, n, boxOpts);
    bindExtraClick();
    if (id === 'fuxizhong') fuxiClockStop = startFuxiClock();
  }

  function render() {
    renderTabs();
    renderPanel();
    updateProgress();
    if (state.tab === 'solar') {
      footerNote.textContent = '天文常数取现代测定值（黄赤交角 23.44°、恒星月 27.32 天、朔望月 29.53 天）；伏羲太阳历值日依张远山核定，子时 23:00–01:00、子初换日，历日按东八区真实冬至交节起算。';
    } else if (state.tab === 'fuxizhong' || state.tab === 'zhiri') {
      footerNote.textContent = '值日算法：冬至年终坤卦上下三爻卦各计 1 日；冬至当日 23:00 子初前为坤上卦、23:00 换日后冬至次日全天为新年第一日复初爻；内圈 60 卦 360 爻 1 爻 1 日，外圈四正各 1 日，平年归余于终 365 日、闰年归余于中 366 日；子时 23:00–01:00。';
    } else if (state.tab === 'xudong') {
      footerNote.textContent = '本表据张远山《伏羲之道》第三章第六节「伏羲卦序爻动全貌」（书页169–170）编次；「变动爻位」为与前一卦（坤→复循环）相比阴阳发生变化的爻位，值日位次依分卦值日序。';
    } else if (state.tab === 'taiyin') {
      footerNote.textContent = '太阴历 354／384 日与 59 卦×6 爻／64 卦×6 爻、十九年七闰 6940 日据张远山《伏羲之道》第四章第二节（书页183–184）；立春移后 45 爻/日据第四章第四节（书页191–193）；朔望月大小月与置闰年次为依原书规则的推演示意。';
    } else if (state.tab === 'draw1') {
      footerNote.textContent = '两仪与「无极恒道／太一常道」分判据张远山《伏羲之道》第三章「伏羲画卦，一画开天」「伏羲象数的文献钩沉」及伏羲学相关论述整理。';
    } else if (state.tab === 'draw2') {
      footerNote.textContent = '四象配季据张远山《伏羲之道》第四章第五节「太阴历表象图：“一年四象”分卦值季」整理；四象色与页首四象传统色、太阳系主图四正卦相应。';
    } else {
      footerNote.textContent = state.tab === 'draw3'
        ? '三爻卦解读摘录自张远山《伏羲之道》第四章「先天八卦分卦值节图」（图4-7、图4-8，书页199-200）三大口诀与逐卦阐释。'
        : '六爻卦解读摘录自张远山《伏羲之道》第三章「伏羲布卦」（书页155-167）逐卦卦象详释与卦名浅释。';
    }
  }

  render();
})();
