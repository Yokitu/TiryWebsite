class TrVExtension {
    constructor(runtime) {
        this.runtime = runtime;

        // AI 相关的配置变量
        this.apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
        this.apiKey = '';
        this.modelName = '';
        this.lastError = ''; 
        this.systemPrompt = ''; 

        // 存储生成的 UI 元素
        this.uiElements = {};
        this.currentEditingId = ''; 

        // ===== Yocitu 剧情系统状态 =====
        this.storyManifest = null;
        this.storiesCache = {};
        this.currentStoryId = null;
        this.story = null;
        this.currentNode = null;
        this.storyState = {
            affinity: 0,
            mood: 0,
            candy: 0,
            flower: 0,
            userName: '你',
            visitedRewards: new Set()
        };

        // ===== 舞台剧情预览相关 =====
        this.storyPreviewBox = null;
    }

    getInfo() {
        return {
            id: 'tiryExtension',
            name: 'Tiry扩展',
            color1: '#F9A825',
            color2: '#815611',
            blocks: [
                // ------------------ TrV 时间积木区 ------------------
                {
                    opcode: 'getFullTimeString',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '获取当前完整 TrV 时间',
                },
                {
                    opcode: 'getTimePart',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '获取当前 TrV [PART]',
                    arguments: {
                        PART: {
                            type: Scratch.ArgumentType.STRING,
                            menu: 'timePartMenu',
                            defaultValue: 'year'
                        }
                    }
                },
                '---',
                // ------------------ 舞台 UI 积木区 ------------------
                {
                    opcode: 'createUIElement',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '在舞台 x [X] y [Y] 生成一个 [TYPE] 记作 [ID]',
                    arguments: {
                        X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        TYPE: { type: Scratch.ArgumentType.STRING, menu: 'uiTypeMenu', defaultValue: 'btn' },
                        ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'myBtn' }
                    }
                },
                {
                    opcode: 'createUIText',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '在舞台 x [X] y [Y] 生成一段 [ALIGN] 文本记作 [ID]',
                    arguments: {
                        X: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        Y: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        ALIGN: { type: Scratch.ArgumentType.STRING, menu: 'alignMenu', defaultValue: 'center' },
                        ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'myText' }
                    }
                },
                {
                    opcode: 'whenElementClicked',
                    blockType: Scratch.BlockType.HAT,
                    text: '当 [ID] 被按下',
                    arguments: {
                        ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'myBtn' }
                    },
                    isEdgeActivated: false
                },
                {
                    opcode: 'setElementText',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置 [ID] 文本的内容为 [TEXT]',
                    arguments: {
                        ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'myText' },
                        TEXT: { type: Scratch.ArgumentType.STRING, defaultValue: '你好' }
                    }
                },
                {
                    opcode: 'setElementIcon',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置 [ID] 的图标为 [ICON]',
                    arguments: {
                        ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'myBtn' },
                        ICON: { type: Scratch.ArgumentType.STRING, defaultValue: 'add' }
                    }
                },
                '---',
                // ------------------ AI 相关积木区 ------------------
                {
                    opcode: 'setAIConfig',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置 API地址 [URL] API Key [KEY] 模型 [MODEL]',
                    arguments: {
                        URL: { type: Scratch.ArgumentType.STRING, defaultValue: 'https://openrouter.ai/api/v1/chat/completions' },
                        KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'sk-or-v1-...' },
                        MODEL: { type: Scratch.ArgumentType.STRING, defaultValue: 'baidu/ernie-5.5-flash-preview:free' }
                    }
                },
                {
                    opcode: 'setPersona',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置AI的人设为 [TYPE] [CUSTOM]（别在意默认值，AI生的）',
                    arguments: {
                        TYPE: { type: Scratch.ArgumentType.STRING, menu: 'personaMenu', defaultValue: 'default' },
                        CUSTOM: { type: Scratch.ArgumentType.STRING, defaultValue: '你是一个粘人、爱撒娇、怕被丢下的猫形兽人，不擅长长篇大论，句子短、语气软。' }
                    }
                },
                {
                    opcode: 'askAI',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '向 AI 提问 [PROMPT]',
                    arguments: {
                        PROMPT: { type: Scratch.ArgumentType.STRING, defaultValue: '你好' }
                    }
                },
                {
                    opcode: 'getLastError',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '最近一次调用 AI 时报错'
                },
                '---',
                // ------------------ Yocitu 剧情核心积木区 ------------------
                {
                    opcode: 'loadStoryManifest',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：加载 manifest JSON [JSON]',
                    arguments: { JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{}' } }
                },
                {
                    opcode: 'loadStoryJson',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：加载章节 JSON [JSON]',
                    arguments: { JSON: { type: Scratch.ArgumentType.STRING, defaultValue: '{}' } }
                },
                {
                    opcode: 'startStoryNode',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：从节点 [NODE] 开始',
                    arguments: { NODE: { type: Scratch.ArgumentType.STRING, defaultValue: 'n1' } }
                },
                {
                    opcode: 'storyNextChapter',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：自动进入下一章（当前节点 [AFTER_NODE]）',
                    arguments: { AFTER_NODE: { type: Scratch.ArgumentType.STRING, defaultValue: '' } }
                },
                {
                    opcode: 'storyStep',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：推进到下一节点'
                },
                {
                    opcode: 'storyChoose',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：选择选项 [INDEX]',
                    arguments: { INDEX: { type: Scratch.ArgumentType.NUMBER, defaultValue: 1 } }
                },
                {
                    opcode: 'storyGetLines',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：当前台词文本'
                },
                {
                    opcode: 'storyGetLinesData',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：当前台词数据（含角色配色）'
                },
                {
                    opcode: 'storyGetNarration',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：当前旁白'
                },
                {
                    opcode: 'storyGetChoices',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：当前有效选项文本'
                },
                {
                    opcode: 'storyGetChoicesData',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：当前有效选项数据'
                },
                {
                    opcode: 'storyGetAffinity',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：好感度'
                },
                {
                    opcode: 'storyGetMood',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：心情'
                },
                {
                    opcode: 'storyGetCandy',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：糖果'
                },
                {
                    opcode: 'storyGetFlower',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：小花'
                },
                {
                    opcode: 'storySetState',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：设置 好感 [A] 心情 [M] 糖果 [C] 小花 [F]',
                    arguments: {
                        A: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        M: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        C: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
                        F: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 }
                    }
                },
                {
                    opcode: 'storySetUserName',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：设置用户名 [NAME]',
                    arguments: { NAME: { type: Scratch.ArgumentType.STRING, defaultValue: '你' } }
                },
                {
                    opcode: 'storyGetGlance',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：获取 glance 文案 [PERIOD]',
                    arguments: {
                        PERIOD: { type: Scratch.ArgumentType.STRING, menu: 'storyGlanceMenu', defaultValue: 'morning' }
                    }
                },
                {
                    opcode: 'storyGetEatPhrase',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：获取吃糖短语 角色 [ID]',
                    arguments: { ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'yocitu' } }
                },
                {
                    opcode: 'storyGetGiveBackPhrase',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：获取还糖短语 角色 [ID]',
                    arguments: { ID: { type: Scratch.ArgumentType.STRING, defaultValue: 'yocitu' } }
                },
                '---',
                // ------------------ 舞台剧情预览与复制代码 ------------------
                {
                    opcode: 'storyShowPreview',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：在舞台生成当前节点预览'
                },
                {
                    opcode: 'storyHidePreview',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '剧情：关闭舞台预览'
                },
                {
                    opcode: 'storyCopyCurrentJson',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：复制当前章节 JSON 到剪贴板'
                },
                {
                    opcode: 'storyCopyStateCode',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：复制当前进度与状态代码到剪贴板'
                },
                {
                    opcode: 'storyGetStateCode',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '剧情：获取当前进度与状态代码'
                },
                '---',
                // ------------------ 附加说明区 ------------------
                {
                    opcode: 'getOrphanWarning',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '用前必读！孤儿积木卡死TurboWarp了怎么办？'
                },
                {
                    opcode: 'getEasterEgg',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '彩蛋（2026.11.29）'
                },
                {
                    opcode: 'getInfoMessage',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '关于此扩展'
                }
            ],
            menus: {
                timePartMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '年份', value: 'year' },
                        { text: '月份', value: 'month' },
                        { text: '日期', value: 'day' },
                        { text: '小时', value: 'hour' },
                        { text: '分钟', value: 'minute' },
                        { text: '季节', value: 'season' }
                    ]
                },
                personaMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '默认', value: 'default' },
                        { text: '自定义', value: 'custom' }
                    ]
                },
                uiTypeMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '圆角按钮', value: 'btn' },
                        { text: '悬浮按钮 FAB', value: 'fab' },
                        { text: '玻璃卡片', value: 'card' }
                    ]
                },
                alignMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '左对齐', value: 'left' },
                        { text: '居中', value: 'center' },
                        { text: '右对齐', value: 'right' }
                    ]
                },
                storyGlanceMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '早上', value: 'morning' },
                        { text: '中午', value: 'noon' },
                        { text: '下午', value: 'afternoon' },
                        { text: '晚上', value: 'evening' },
                        { text: '半夜', value: 'midnight' },
                        { text: '未开锁', value: 'locked' }
                    ]
                }
            }
        };
    }

    // --- 时间计算逻辑 ---
    calcTrvTime() {
        const startRealTime = new Date('2024-10-15T16:00:00Z').getTime();
        const nowRealTime = new Date().getTime();
        const elapsedRealSeconds = (nowRealTime - startRealTime) / 1000;

        const SEC_PER_HOUR = 3600;
        const SEC_PER_DAY = SEC_PER_HOUR * 30;
        const DAYS_PER_YEAR = 520;

        const totalDays = Math.floor(elapsedRealSeconds / SEC_PER_DAY);
        const remainSeconds = elapsedRealSeconds % SEC_PER_DAY;

        const years = Math.floor(totalDays / DAYS_PER_YEAR) + 1;
        let daysInYear = totalDays % DAYS_PER_YEAR;

        const monthDays = [36,34,34, 36,34,34, 36,34,34, 36,34,34, 36,34,34];
        let month = 1;
        let currentMonthDays = 0;
        for (let i = 0; i < 15; i++) {
            if (daysInYear < monthDays[i]) {
                month = i + 1;
                currentMonthDays = daysInYear;
                break;
            }
            daysInYear -= monthDays[i];
        }

        const day = currentMonthDays + 1;
        const hour = Math.floor(remainSeconds / SEC_PER_HOUR);
        const minute = Math.floor((remainSeconds % SEC_PER_HOUR) / 60);
        const second = Math.floor(remainSeconds % 60);

        let season = (month <= 3 || month >= 11) ? '暖季' : (month <= 6 ? '炎季' : '寒季');

        return { years, month, day, hour, minute, second, season };
    }

    getFullTimeString() {
        const t = this.calcTrvTime();
        return `童世 ${t.years}年 ${t.month}月 ${t.day}日 ${String(t.hour).padStart(2,'0')}:${String(t.minute).padStart(2,'0')}:${String(t.second).padStart(2,'0')} (${t.season})`;
    }

    getTimePart(args) {
        const t = this.calcTrvTime();
        return t[args.PART] || t.year;
    }

    // --- UI 渲染与注入逻辑 ---
    getStagePosition(x, y) {
        const stage = document.querySelector('.stage_stage_1fD7k') || document.querySelector('canvas');
        if (!stage) return { left: '50%', top: '50%' };
        const rect = stage.getBoundingClientRect();
        const left = rect.left + rect.width / 2 + (x / 240) * (rect.width / 2);
        const top = rect.top + rect.height / 2 - (y / 180) * (rect.height / 2);
        return { left: `${left}px`, top: `${top}px` };
    }

    createUIElement(args) {
        const pos = this.getStagePosition(args.X, args.Y);
        const type = args.TYPE;
        const id = args.ID;

        if (this.uiElements[id]) this.uiElements[id].remove();

        const el = document.createElement('div');
        el.id = `tiry-ui-${id}`;
        el.style.position = 'fixed';
        el.style.left = pos.left;
        el.style.top = pos.top;
        el.style.transform = 'translate(-50%, -50%)';
        el.style.zIndex = '9999';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.cursor = 'pointer';
        el.style.transition = 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
        el.style.userSelect = 'none';

        if (type === 'btn') {
            el.style.padding = '12px 24px';
            el.style.borderRadius = '99px';
            el.style.background = '#00696E';
            el.style.color = '#FFF';
            el.style.fontFamily = 'sans-serif';
            el.style.fontWeight = 'bold';
            el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
        } else if (type === 'fab') {
            el.style.width = '56px';
            el.style.height = '56px';
            el.style.borderRadius = '16px';
            el.style.background = '#9CF1F6';
            el.style.color = '#002022';
            el.style.fontSize = '24px';
            el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
        } else if (type === 'card') {
            el.style.width = '200px';
            el.style.height = '120px';
            el.style.borderRadius = '20px';
            el.style.background = 'rgba(255,255,255,0.8)';
            el.style.backdropFilter = 'blur(10px)';
            el.style.border = '1px solid rgba(0,0,0,0.1)';
            el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
        }

        el.addEventListener('click', () => {
            this.currentEditingId = id;
            if (this.runtime) {
                this.runtime.startHats('tiryExtension_whenElementClicked', { ID: id });
            }
        });

        el.addEventListener('mousedown', () => el.style.transform = 'translate(-50%, -50%) scale(0.9)');
        el.addEventListener('mouseup', () => el.style.transform = 'translate(-50%, -50%) scale(1)');
        el.addEventListener('mouseleave', () => el.style.transform = 'translate(-50%, -50%) scale(1)');

        document.body.appendChild(el);
        this.uiElements[id] = el;
    }

    createUIText(args) {
        const pos = this.getStagePosition(args.X, args.Y);
        const id = args.ID;

        if (this.uiElements[id]) this.uiElements[id].remove();

        const el = document.createElement('div');
        el.id = `tiry-ui-${id}`;
        el.style.position = 'fixed';
        el.style.left = pos.left;
        el.style.top = pos.top;
        el.style.transform = 'translate(-50%, -50%)';
        el.style.zIndex = '9999';
        el.style.fontFamily = 'sans-serif';
        el.style.fontSize = '20px';
        el.style.fontWeight = 'bold';
        el.style.color = '#161D1D';
        el.style.textShadow = '0 1px 2px rgba(255,255,255,0.8)';
        el.style.textAlign = args.ALIGN;
        el.style.width = 'auto';

        document.body.appendChild(el);
        this.uiElements[id] = el;
    }

    setElementText(args) {
        if (this.uiElements[args.ID]) {
            this.uiElements[args.ID].textContent = args.TEXT;
        }
    }

    setElementIcon(args) {
        if (this.uiElements[args.ID]) {
            const el = this.uiElements[args.ID];
            if (el.style.borderRadius === '16px') {
                el.innerHTML = `<span class="material-symbols-rounded">${args.ICON}</span>`;
            } else {
                const currentText = el.textContent.trim();
                el.innerHTML = `<span class="material-symbols-rounded" style="margin-right:8px; font-size:20px;">${args.ICON}</span> ${currentText}`;
            }
        }
    }

    // --- AI 配置逻辑 ---
    setAIConfig(args) {
        this.apiUrl = args.URL;
        this.apiKey = args.KEY;
        this.modelName = args.MODEL;
        this.lastError = ''; 
    }

    setPersona(args) {
        if (args.TYPE === 'default') {
            this.systemPrompt = '你是一个名叫Tiretu的AI助手，你来自于一个叫Tirvod的魔法世界。';
        } else {
            this.systemPrompt = args.CUSTOM;
        }
    }

    async askAI(args) {
        this.lastError = ''; 
        if (!this.apiKey || !this.apiUrl || !this.modelName) {
            this.lastError = '请先使用“设置 API”积木配置账号信息。';
            return '';
        }
        const prompt = args.PROMPT;
        const messages = [];
        if (this.systemPrompt) messages.push({ role: 'system', content: this.systemPrompt });
        messages.push({ role: 'user', content: prompt });

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({ model: this.modelName, messages: messages })
            });

            if (!response.ok) {
                const errorData = await response.text();
                this.lastError = `HTTP ${response.status}: ${errorData}`;
                return '';
            }
            const data = await response.json();
            if (data.choices && data.choices.length > 0 && data.choices[0].message) {
                return data.choices[0].message.content;
            } else {
                this.lastError = '返回格式异常，未找到回复内容。';
                return '';
            }
        } catch (error) {
            this.lastError = `网络请求失败: ${error.message}`;
            return '';
        }
    }

    getLastError() {
        return this.lastError || '无报错';
    }

    getOrphanWarning() {
        return '如果已经卡死，请重新打开TurboWarp，并下载我们的扩展，添加时把扩展文件/代码上传，勾选”在非沙盒环境下运行”然后添加，这样就能正常使用了';
    }

    getEasterEgg() {
        return '现实，今天\n（Yk）“Yokitu不想做手术呀！痛痛……”';
    }

    getInfoMessage() {
        return 'Tiry（原童友团）的TurboWarp扩展！包含时间与AI功能，会持续更新！v1.2';
    }

    // ============================================================
    // ===== Yocitu 剧情系统方法 =====
    // ============================================================

    _storyReplaceUser(str) {
        return String(str).replace(/\{user_name\}/g, this.storyState.userName);
    }

    _storyApplyReward(obj) {
        if (!obj) return;
        if (typeof obj.affinity === 'number') {
            this.storyState.affinity = Math.max(-1000, Math.min(1000, this.storyState.affinity + obj.affinity));
        }
        if (typeof obj.mood === 'number') {
            const d = Math.max(-15, Math.min(15, obj.mood));
            this.storyState.mood = Math.max(-100, Math.min(100, this.storyState.mood + d));
        }
        if (typeof obj.candy === 'number') {
            this.storyState.candy = Math.max(0, this.storyState.candy + obj.candy);
        }
        if (typeof obj.flower === 'number') {
            this.storyState.flower = Math.max(0, this.storyState.flower + obj.flower);
        }
    }

    _storyMatchConditions(obj) {
        if (!obj) return true;
        if (typeof obj.minAffinity === 'number' && this.storyState.affinity < obj.minAffinity) return false;
        if (typeof obj.maxAffinity === 'number' && this.storyState.affinity > obj.maxAffinity) return false;
        if (typeof obj.minMood === 'number' && this.storyState.mood < obj.minMood) return false;
        if (typeof obj.maxMood === 'number' && this.storyState.mood > obj.maxMood) return false;
        return true;
    }

    _storyMatchRequirements(req) {
        if (!req) return true;
        if (typeof req.affinityMin === 'number' && this.storyState.affinity < req.affinityMin) return false;
        if (typeof req.affinityMax === 'number' && this.storyState.affinity > req.affinityMax) return false;
        if (typeof req.moodMin === 'number' && this.storyState.mood < req.moodMin) return false;
        if (typeof req.moodMax === 'number' && this.storyState.mood > req.moodMax) return false;
        return true;
    }

    _storyMatchSeason(story) {
        if (!story.season) return true;
        const win = typeof story.seasonWindow === 'number' ? story.seasonWindow : 14;
        const now = new Date();
        const [mm, dd] = story.season.split('-').map(Number);
        const target = new Date(now.getFullYear(), mm - 1, dd);
        const diff = Math.abs(now - target) / (1000 * 60 * 60 * 24);
        return diff <= win;
    }

    _storyResolveLinesData(lines) {
        if (!Array.isArray(lines)) return [];
        const out = [];
        for (const l of lines) {
            if (typeof l === 'string') {
                out.push({ name: 'Yocitu', text: this._storyReplaceUser(l), style: 'normal' });
            } else if (Array.isArray(l)) {
                if (l.length === 4) {
                    out.push({
                        name: l[0],
                        light: l[1],
                        dark: l[2],
                        text: this._storyReplaceUser(l[3]),
                        style: l[0] === 'Yocitu' ? 'self' : 'other'
                    });
                } else if (l.length === 3) {
                    out.push({ name: l[0], light: l[1], dark: l[2], text: '', style: 'colorOnly' });
                }
            } else if (typeof l === 'object' && l.text) {
                out.push({
                    name: l.name || 'Yocitu',
                    light: l.light,
                    dark: l.dark,
                    text: this._storyReplaceUser(l.text),
                    style: l.name === 'Yocitu' ? 'self' : 'other'
                });
            }
        }
        return out;
    }

    _storyEnterNode(nodeId) {
        if (!nodeId || !this.story) {
            this.currentNode = null;
            return;
        }
        const node = this.story.nodes.find(n => n.id === nodeId);
        if (!node) {
            this.currentNode = null;
            return;
        }
        const key = `${this.story.id}:${nodeId}`;
        if (!this.storyState.visitedRewards.has(key)) {
            this.storyState.visitedRewards.add(key);
            this._storyApplyReward(node);
        }
        this.currentNode = node;
    }

    loadStoryManifest(args) {
        try {
            this.storyManifest = JSON.parse(args.JSON);
        } catch (e) {
            console.error('manifest 解析失败', e);
        }
    }

    loadStoryJson(args) {
        try {
            const parsed = JSON.parse(args.JSON);
            const list = Array.isArray(parsed) ? parsed : [parsed];
            list.forEach(s => {
                if (s && s.id) this.storiesCache[s.id] = s;
            });
            if (!this.currentStoryId && list[0] && list[0].id) {
                this.currentStoryId = list[0].id;
                this.story = list[0];
            }
        } catch (e) {
            console.error('章节 JSON 解析失败', e);
        }
    }

    startStoryNode(args) {
        const nodeId = args.NODE || (this.story && this.story.start) || 'n1';
        this._storyEnterNode(nodeId);
    }

    storyNextChapter(args) {
        const afterNode = args.AFTER_NODE || (this.currentNode ? this.currentNode.id : '');
        const files = (this.storyManifest && this.storyManifest.files) || [];
        const currentId = this.currentStoryId;
        const currentIndex = files.findIndex(f => f.replace(/\.json$/i, '') === currentId);

        const linked = Object.values(this.storiesCache).find(
            s => s.afterStoryId === currentId && (!s.afterNodeId || s.afterNodeId === afterNode)
        );
        if (linked) {
            this.currentStoryId = linked.id;
            this.story = linked;
            this._storyEnterNode(linked.startAt || linked.start || 'n1');
            return;
        }

        const candidates = Object.values(this.storiesCache)
            .filter(s => s.requires && this._storyMatchRequirements(s.requires))
            .sort((a, b) => (b.priority || 0) - (a.priority || 0));
        if (candidates.length > 0) {
            const picked = candidates[0];
            this.currentStoryId = picked.id;
            this.story = picked;
            this._storyEnterNode(picked.start || 'n1');
            return;
        }

        if (currentIndex >= 0 && currentIndex + 1 < files.length) {
            const nextId = files[currentIndex + 1].replace(/\.json$/i, '');
            const nextStory = this.storiesCache[nextId];
            if (nextStory && this._storyMatchSeason(nextStory)) {
                this.currentStoryId = nextStory.id;
                this.story = nextStory;
                this._storyEnterNode(nextStory.start || 'n1');
                return;
            }
        }
        this.currentNode = null;
    }

    storyStep() {
        if (!this.currentNode) return;
        const node = this.currentNode;
        if (node.next) {
            this._storyEnterNode(node.next);
        } else if (this.currentStoryId) {
            this.storyNextChapter({ AFTER_NODE: node.id });
        } else {
            this.currentNode = null;
        }
    }

    _storyGetValidChoices() {
        if (!this.currentNode || !Array.isArray(this.currentNode.choices)) return [];
        return this.currentNode.choices.filter(c => this._storyMatchConditions(c));
    }

    storyChoose(args) {
        const valid = this._storyGetValidChoices();
        const idx = Math.max(0, Math.min(valid.length - 1, args.INDEX - 1));
        const c = valid[idx];
        if (!c) return;
        this._storyApplyReward(c);
        if (c.next) {
            this._storyEnterNode(c.next);
        } else {
            this.currentNode = null;
        }
    }

    _storyGetActiveLinesData() {
        if (!this.currentNode) return [];
        const node = this.currentNode;
        if (Array.isArray(node.variants)) {
            for (const v of node.variants) {
                if (this._storyMatchConditions(v)) return this._storyResolveLinesData(v.lines);
            }
        }
        return this._storyResolveLinesData(node.lines);
    }

    storyGetLines() {
        return this._storyGetActiveLinesData().map(x => `${x.name}: ${x.text}`).join('\n');
    }

    storyGetLinesData() {
        return JSON.stringify(this._storyGetActiveLinesData());
    }

    storyGetNarration() {
        if (!this.currentNode) return '';
        return this._storyReplaceUser(this.currentNode.narration || '');
    }

    storyGetChoices() {
        return this._storyGetValidChoices().map((c, i) => `${i + 1}. ${this._storyReplaceUser(c.text)}`).join('\n');
    }

    storyGetChoicesData() {
        return JSON.stringify(this._storyGetValidChoices());
    }

    storyGetAffinity() { return this.storyState.affinity; }
    storyGetMood() { return this.storyState.mood; }
    storyGetCandy() { return this.storyState.candy; }
    storyGetFlower() { return this.storyState.flower; }

    storySetState(args) {
        this.storyState.affinity = args.A;
        this.storyState.mood = args.M;
        this.storyState.candy = args.C;
        this.storyState.flower = args.F;
    }

    storySetUserName(args) {
        this.storyState.userName = args.NAME;
    }

    storyGetGlance(args) {
        const p = args.PERIOD || 'morning';
        return (this.storyManifest && this.storyManifest.ui && this.storyManifest.ui.glance && this.storyManifest.ui.glance[p]) || '';
    }

    _storyFindCharacter(id) {
        if (!this.storyManifest || !Array.isArray(this.storyManifest.characters)) return null;
        return this.storyManifest.characters.find(c => c.id === id) || null;
    }

    storyGetEatPhrase(args) {
        const ch = this._storyFindCharacter(args.ID);
        if (!ch || !Array.isArray(ch.eatPhrases) || ch.eatPhrases.length === 0) return '';
        const p = ch.eatPhrases[Math.floor(Math.random() * ch.eatPhrases.length)];
        return this._storyReplaceUser(p);
    }

    storyGetGiveBackPhrase(args) {
        const ch = this._storyFindCharacter(args.ID);
        if (!ch || !Array.isArray(ch.giveBackPhrases) || ch.giveBackPhrases.length === 0) return '';
        const p = ch.giveBackPhrases[Math.floor(Math.random() * ch.giveBackPhrases.length)];
        return this._storyReplaceUser(p);
    }

    // ============================================================
    // ===== 舞台预览与复制代码 =====
    // ============================================================

    async _storyCopyText(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return '已复制到剪贴板';
            }
        } catch (e) {}
        try {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return ok ? '已复制到剪贴板' : '复制失败';
        } catch (e) {
            return `复制失败: ${e.message}`;
        }
    }

    storyShowPreview() {
        this.storyHidePreview();

        const stage = document.querySelector('.stage_stage_1fD7k') || document.querySelector('canvas');
        const rect = stage ? stage.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

        const box = document.createElement('div');
        box.id = 'tiry-story-preview';
        box.style.position = 'fixed';
        box.style.left = `${rect.left + rect.width / 2}px`;
        box.style.top = `${rect.top + rect.height / 2}px`;
        box.style.transform = 'translate(-50%, -50%)';
        box.style.width = '560px';
        box.style.maxWidth = '92vw';
        box.style.maxHeight = '82vh';
        box.style.overflowY = 'auto';
        box.style.zIndex = '10000';
        box.style.background = 'rgba(18, 26, 28, 0.96)';
        box.style.color = '#E8F6F4';
        box.style.borderRadius = '16px';
        box.style.padding = '16px';
        box.style.fontFamily = 'sans-serif';
        box.style.boxShadow = '0 8px 32px rgba(0,0,0,0.45)';
        box.style.border = '1px solid rgba(95, 227, 196, 0.35)';

        const header = document.createElement('div');
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.alignItems = 'center';
        header.style.marginBottom = '10px';

        const title = document.createElement('div');
        title.style.fontWeight = 'bold';
        title.style.fontSize = '16px';
        title.style.color = '#5FE3C4';
        title.textContent = `剧情预览 · ${this.story ? (this.story.title || this.story.id) : '未加载'} · 节点 ${this.currentNode ? this.currentNode.id : '无'}`;

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '关闭';
        closeBtn.style.padding = '4px 10px';
        closeBtn.style.borderRadius = '8px';
        closeBtn.style.border = 'none';
        closeBtn.style.background = '#0E7C68';
        closeBtn.style.color = '#fff';
        closeBtn.style.cursor = 'pointer';
        closeBtn.onclick = () => this.storyHidePreview();

        header.appendChild(title);
        header.appendChild(closeBtn);
        box.appendChild(header);

        const stats = document.createElement('div');
        stats.style.fontSize = '13px';
        stats.style.marginBottom = '10px';
        stats.style.color = '#A8D5CE';
        stats.textContent = `好感 ${this.storyState.affinity} · 心情 ${this.storyState.mood} · 糖果 ${this.storyState.candy} · 小花 ${this.storyState.flower}`;
        box.appendChild(stats);

        const narration = this.storyGetNarration();
        if (narration) {
            const nEl = document.createElement('div');
            nEl.style.fontStyle = 'italic';
            nEl.style.textAlign = 'center';
            nEl.style.color = '#9AB8B4';
            nEl.style.margin = '8px 0 12px';
            nEl.textContent = narration;
            box.appendChild(nEl);
        }

        const linesData = this._storyGetActiveLinesData();
        const linesWrap = document.createElement('div');
        linesWrap.style.display = 'flex';
        linesWrap.style.flexDirection = 'column';
        linesWrap.style.gap = '8px';

        linesData.forEach(item => {
            const row = document.createElement('div');
            const isOther = item.style === 'other';
            row.style.alignSelf = isOther ? 'flex-start' : 'flex-end';
            row.style.maxWidth = '86%';

            const nameEl = document.createElement('div');
            nameEl.style.fontSize = '12px';
            nameEl.style.marginBottom = '2px';
            nameEl.style.color = item.light || '#5FE3C4';
            nameEl.textContent = item.name || 'Yocitu';

            const bubble = document.createElement('div');
            bubble.style.padding = '8px 12px';
            bubble.style.borderRadius = '12px';
            bubble.style.fontSize = '14px';
            bubble.style.lineHeight = '1.5';
            bubble.style.background = isOther ? 'rgba(43, 98, 217, 0.22)' : 'rgba(14, 124, 104, 0.35)';
            bubble.style.border = `1px solid ${item.light || '#5FE3C4'}`;
            bubble.style.color = '#F0FFFC';
            bubble.textContent = item.text || '';

            row.appendChild(nameEl);
            row.appendChild(bubble);
            linesWrap.appendChild(row);
        });
        box.appendChild(linesWrap);

        const choices = this._storyGetValidChoices();
        if (choices.length > 0) {
            const choicesTitle = document.createElement('div');
            choicesTitle.style.marginTop = '14px';
            choicesTitle.style.marginBottom = '6px';
            choicesTitle.style.fontSize = '13px';
            choicesTitle.style.color = '#5FE3C4';
            choicesTitle.textContent = '可选项：';
            box.appendChild(choicesTitle);

            choices.forEach((c, idx) => {
                const btn = document.createElement('button');
                btn.textContent = `${idx + 1}. ${this._storyReplaceUser(c.text)}`;
                btn.style.display = 'block';
                btn.style.width = '100%';
                btn.style.textAlign = 'left';
                btn.style.padding = '8px 10px';
                btn.style.marginBottom = '6px';
                btn.style.borderRadius = '10px';
                btn.style.border = '1px solid rgba(95, 227, 196, 0.4)';
                btn.style.background = 'rgba(14, 124, 104, 0.25)';
                btn.style.color = '#E8F6F4';
                btn.style.cursor = 'pointer';
                btn.onclick = () => {
                    this.storyChoose({ INDEX: idx + 1 });
                    this.storyShowPreview();
                };
                box.appendChild(btn);
            });
        } else if (this.currentNode) {
            const nextBtn = document.createElement('button');
            nextBtn.textContent = '推进到下一节点';
            nextBtn.style.display = 'block';
            nextBtn.style.width = '100%';
            nextBtn.style.padding = '8px 10px';
            nextBtn.style.marginTop = '12px';
            nextBtn.style.borderRadius = '10px';
            nextBtn.style.border = 'none';
            nextBtn.style.background = '#0E7C68';
            nextBtn.style.color = '#fff';
            nextBtn.style.cursor = 'pointer';
            nextBtn.onclick = () => {
                this.storyStep();
                this.storyShowPreview();
            };
            box.appendChild(nextBtn);
        }

        const copyRow = document.createElement('div');
        copyRow.style.display = 'flex';
        copyRow.style.gap = '8px';
        copyRow.style.marginTop = '12px';

        const copyJsonBtn = document.createElement('button');
        copyJsonBtn.textContent = '复制当前章节 JSON';
        copyJsonBtn.style.flex = '1';
        copyJsonBtn.style.padding = '8px';
        copyJsonBtn.style.borderRadius = '10px';
        copyJsonBtn.style.border = '1px solid rgba(255,255,255,0.2)';
        copyJsonBtn.style.background = '#1D3336';
        copyJsonBtn.style.color = '#E8F6F4';
        copyJsonBtn.style.cursor = 'pointer';
        copyJsonBtn.onclick = async () => {
            await this.storyCopyCurrentJson();
            copyJsonBtn.textContent = '已复制！';
            setTimeout(() => copyJsonBtn.textContent = '复制当前章节 JSON', 1200);
        };

        const copyStateBtn = document.createElement('button');
        copyStateBtn.textContent = '复制进度状态代码';
        copyStateBtn.style.flex = '1';
        copyStateBtn.style.padding = '8px';
        copyStateBtn.style.borderRadius = '10px';
        copyStateBtn.style.border = '1px solid rgba(255,255,255,0.2)';
        copyStateBtn.style.background = '#1D3336';
        copyStateBtn.style.color = '#E8F6F4';
        copyStateBtn.style.cursor = 'pointer';
        copyStateBtn.onclick = async () => {
            await this.storyCopyStateCode();
            copyStateBtn.textContent = '已复制！';
            setTimeout(() => copyStateBtn.textContent = '复制进度状态代码', 1200);
        };

        copyRow.appendChild(copyJsonBtn);
        copyRow.appendChild(copyStateBtn);
        box.appendChild(copyRow);

        document.body.appendChild(box);
        this.storyPreviewBox = box;
    }

    storyHidePreview() {
        if (this.storyPreviewBox) {
            this.storyPreviewBox.remove();
            this.storyPreviewBox = null;
        }
    }

    async storyCopyCurrentJson() {
        const json = this.story ? JSON.stringify(this.story, null, 2) : '{}';
        return await this._storyCopyText(json);
    }

    storyGetStateCode() {
        const payload = {
            storyId: this.currentStoryId || '',
            nodeId: this.currentNode ? this.currentNode.id : '',
            affinity: this.storyState.affinity,
            mood: this.storyState.mood,
            candy: this.storyState.candy,
            flower: this.storyState.flower,
            userName: this.storyState.userName,
            visitedRewards: Array.from(this.storyState.visitedRewards || [])
        };
        return JSON.stringify(payload, null, 2);
    }

    async storyCopyStateCode() {
        return await this._storyCopyText(this.storyGetStateCode());
    }
}

Scratch.extensions.register(new TrVExtension());