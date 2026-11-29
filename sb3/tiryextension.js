class TrVExtension {
    constructor(runtime) {
        this.runtime = runtime;
        
        // AI 相关的配置变量
        this.apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
        this.apiKey = '';
        this.modelName = '';
        this.lastError = ''; // 用于存储最近一次的报错
        this.systemPrompt = ''; // 用于存储人设（如果没有，就是默认）
    }

    getInfo() {
        return {
            id: 'trvTime',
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
                // ------------------ AI 相关积木区 ------------------
                {
                    opcode: 'setAIConfig',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置 API地址 [URL] API Key [KEY] 模型 [MODEL]',
                    arguments: {
                        URL: { type: Scratch.ArgumentType.STRING, defaultValue: 'https://openrouter.ai/api/v1/chat/completions' },
                        KEY: { type: Scratch.ArgumentType.STRING, defaultValue: 'sk-or-v1-...' },
                        MODEL: { type: Scratch.ArgumentType.STRING, defaultValue: 'meta-llama/llama-3-8b-instruct:free' }
                    }
                },
                {
                    opcode: 'setPersona',
                    blockType: Scratch.BlockType.COMMAND,
                    text: '设置AI的人设为 [TYPE] [CUSTOM]',
                    arguments: {
                        TYPE: { type: Scratch.ArgumentType.STRING, menu: 'personaMenu', defaultValue: 'default' },
                        CUSTOM: { type: Scratch.ArgumentType.STRING, defaultValue: '你是一个专业的Tirvod世界向导。' }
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
                {
                    opcode: 'getInfoMessage',
                    blockType: Scratch.BlockType.REPORTER,
                    text: '关于此扩展'
                }
            ],
            menus: {
                timePartMenu: {
                    acceptReporters: true,
                    items: ['年份', '月份', '日期', '小时', '分钟', '季节'].map((text, i) => ({ text, value: ['year', 'month', 'day', 'hour', 'minute', 'season'][i] }))
                },
                personaMenu: {
                    acceptReporters: true,
                    items: [
                        { text: '默认', value: 'default' },
                        { text: '自定义', value: 'custom' }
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
        const key = ['year', 'month', 'day', 'hour', 'minute', 'season'].find(k => t[k].toString() === args.PART || k === args.PART) || 'year';
        // 兼容一下中文菜单传过来的值
        const map = {'年份':'year','月份':'month','日期':'day','小时':'hour','分钟':'minute','季节':'season'};
        return t[map[args.PART] || args.PART] || t.year;
    }

    // --- AI 配置逻辑 ---
    setAIConfig(args) {
        this.apiUrl = args.URL;
        this.apiKey = args.KEY;
        this.modelName = args.MODEL;
        this.lastError = ''; // 重置错误
    }

    setPersona(args) {
        if (args.TYPE === 'default') {
            this.systemPrompt = '你是一个名叫Tiry的AI助手，你来自于一个叫Tirvod的魔法世界。';
        } else {
            this.systemPrompt = args.CUSTOM;
        }
    }

    // --- 向 AI 提问（异步） ---
    async askAI(args) {
        this.lastError = ''; // 清空上次报错

        if (!this.apiKey || !this.apiUrl || !this.modelName) {
            this.lastError = '请先使用“设置 API”积木配置账号信息。';
            return '';
        }

        const prompt = args.PROMPT;
        const messages = [];
        
        if (this.systemPrompt) {
            messages.push({ role: 'system', content: this.systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: this.modelName,
                    messages: messages
                })
            });

            if (!response.ok) {
                // 如果 HTTP 状态码不是 200，记录错误
                const errorData = await response.text();
                this.lastError = `HTTP ${response.status}: ${errorData}`;
                return '';
            }

            const data = await response.json();
            
            // 提取 AI 的回复内容
            if (data.choices && data.choices.length > 0 && data.choices[0].message) {
                return data.choices[0].message.content;
            } else {
                this.lastError = '返回格式异常，未找到回复内容。';
                return '';
            }

        } catch (error) {
            // 捕获网络错误 (比如跨域失败)
            this.lastError = `网络请求失败: ${error.message}`;
            return '';
        }
    }

    getLastError() {
        return this.lastError || '无报错';
    }

    getInfoMessage() {
        return 'Tiry（原童友团）的TurboWarp扩展！包含时间与AI功能，会持续更新！v1.1';
    }
}

Scratch.extensions.register(new TrVExtension());