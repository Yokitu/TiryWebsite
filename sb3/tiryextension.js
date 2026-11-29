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
    }

    getInfo() {
        return {
            id: 'tiryExtension',
            name: 'Tiry扩展',
            color1: '#F9A825', // 黄色主题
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
}

Scratch.extensions.register(new TrVExtension());