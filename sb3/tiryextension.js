class TrVExtension {
    constructor(runtime) {
        this.runtime = runtime;
        
        // AI 相关的配置变量
        this.apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
        this.apiKey = '';
        this.modelName = '';
        this.lastError = ''; 
        this.systemPrompt = ''; 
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
                    text: '设置AI的人设为 [TYPE] [CUSTOM]（别在意默认值，AI生的，你们爱玩，我不知道但理解）',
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

    // --- 向 AI 提问（异步） ---
    async askAI(args) {
        this.lastError = ''; 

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

    getInfoMessage() {
        return 'Tiry（原童友团）的TurboWarp扩展！包含时间与AI功能，会持续更新！v1.2';
    }
}

Scratch.extensions.register(new TrVExtension());