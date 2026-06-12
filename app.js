const Game = (function () {
    const STORAGE_KEY = 'crypto-cracker-save-v1';
    const HINT_BASE_COST = 10;

    let state = {
        currentLevelId: 1,
        points: 100,
        completedLevels: [],
        timeline: [],
        levelData: {},
        hintsUsed: {},
        substitutionMap: {},
        xorAttempts: 10,
        vigenereAttempts: 15,
        isCustomChallenge: false,
        customLevel: null
    };

    let currentLevel = null;
    let cipherData = null;

    const ENCYCLOPEDIA = {
        base64: {
            title: 'Base64 编码',
            content: `
                <h4>什么是 Base64？</h4>
                <p>Base64 是一种基于 64 个可打印字符来表示二进制数据的编码方式。它不是加密算法，而是编码方式——任何人只要知道是 Base64 就能还原。</p>
                <h4>工作原理</h4>
                <p>将 3 字节（24位）的数据拆分为 4 组 6 位，每组对应一个 Base64 字符。字符表包含 A-Z、a-z、0-9 以及 + 和 /。末尾用 = 填充。</p>
                <div class="example">
                    <div class="example-label">示例：</div>
                    "Hello" → "SGVsbG8="<br>
                    特征：可能包含 =、+/ 等字符，通常很长。
                </div>
                <h4>常见用途</h4>
                <ul>
                    <li>邮件附件编码（MIME）</li>
                    <li>URL中的数据传输</li>
                    <li>配置文件中的二进制数据</li>
                    <li>网页中嵌入图片（data URI）</li>
                </ul>
            `
        },
        rot13: {
            title: 'ROT13 密码',
            content: `
                <h4>什么是 ROT13？</h4>
                <p>ROT13 是凯撒密码的特例，将字母在字母表中移动 13 位。因为 26 是字母表长度，ROT13 加密两次就恢复原文！</p>
                <div class="example">
                    <div class="example-label">字母映射：</div>
                    A↔N, B↔O, C↔P, D↔Q, E↔R, ..., M↔Z<br>
                    <div class="example-label" style="margin-top:8px">示例：</div>
                    "HELLO" → "URYYB" → 再次 ROT13 → "HELLO"
                </div>
                <h4>为什么是 13？</h4>
                <p>13 恰好是 26 的一半，这使 ROT13 成为自身的逆运算。它不提供真正的安全性，主要用于在线论坛中隐藏剧透、笑话答案等。</p>
                <h4>破解方法</h4>
                <p>直接再应用一次 ROT13 即可解密！或者在凯撒密码中尝试偏移量 13。</p>
            `
        },
        caesar: {
            title: '凯撒密码',
            content: `
                <h4>历史背景</h4>
                <p>凯撒密码是已知最早的加密技术之一，由古罗马大帝尤利乌斯·凯撒（公元前100年-44年）使用，用于与远方将领通信。</p>
                <h4>工作原理</h4>
                <p>将明文中的每个字母在字母表中按固定偏移量移动。例如偏移量为 3 时：</p>
                <div class="example">
                    <div class="example-label">偏移量 = 3：</div>
                    A→D, B→E, C→F, ..., X→A, Y→B, Z→C<br>
                    <div class="example-label" style="margin-top:8px">示例：</div>
                    明文: "ATTACK AT DAWN"<br>
                    密文: "DWWDFN DW GDZQ"
                </div>
                <h4>破解方法</h4>
                <ul>
                    <li><strong>暴力破解</strong>：只有 25 种可能的偏移量，全部尝试即可</li>
                    <li><strong>频率分析</strong>：字母 E 在英文中出现频率最高（约12.7%），密文中最常见的字母很可能对应 E</li>
                </ul>
                <h4>弱点</h4>
                <p>密钥空间太小（只有 25 种可能），即使手动尝试也只需几分钟。</p>
            `
        },
        vigenere: {
            title: '维吉尼亚密码',
            content: `
                <h4>历史</h4>
                <p>维吉尼亚密码于 16 世纪提出，曾被称为"无法破译的密码"（le chiffre indechiffrable）。直到 19 世纪才被英国人巴贝奇找到破解方法。</p>
                <h4>工作原理</h4>
                <p>使用一个关键词作为密钥，循环使用来加密明文。本质上是多个凯撒密码的组合！</p>
                <div class="example">
                    <div class="example-label">密钥: "LEMON" (L=11, E=4, M=12, O=14, N=13)</div>
                    明文: A T T A C K A T D A W N<br>
                    密钥: L E M O N L E M O N L E<br>
                    密文: L X F O P Y E A R O Y R
                </div>
                <h4>破解方法</h4>
                <ul>
                    <li><strong>重合指数（IoC）</strong>：帮助判断密钥长度。英文 IoC ≈ 0.0667</li>
                    <li><strong> Kasiski 检验</strong>：寻找重复的密文段，其间距可能是密钥长度的倍数</li>
                    <li>确定密钥长度后，每一列单独用凯撒密码的频率分析破解</li>
                </ul>
                <h4>为什么比凯撒密码安全？</h4>
                <p>相同的明文字母会根据位置加密成不同字母，频率分析的效果大大降低。</p>
            `
        },
        xor: {
            title: '异或（XOR）密码',
            content: `
                <h4>异或运算</h4>
                <p>异或（XOR）是位运算，规则是：相同为 0，不同为 1。</p>
                <div class="example">
                    0 XOR 0 = 0<br>
                    0 XOR 1 = 1<br>
                    1 XOR 0 = 1<br>
                    1 XOR 1 = 0
                </div>
                <h4>为什么异或适合加密？</h4>
                <ul>
                    <li><strong>自反性</strong>：A XOR B XOR B = A。用同一密钥加密两次还原</li>
                    <li><strong>计算极快</strong>：现代 CPU 一个时钟周期就能完成</li>
                    <li>是几乎所有现代加密算法（AES、DES等）的基本组成部分</li>
                </ul>
                <h4>简单异或密码</h4>
                <p>将明文的每个字符的 ASCII 码与密钥字符的 ASCII 码进行异或。结果再用 Base64 编码方便传输。</p>
                <div class="example">
                    <div class="example-label">示例：</div>
                    明文 'A'(65) XOR 密钥 'K'(75) = 10 → 不可打印字符<br>
                    所以通常用 Base64 再编码一次
                </div>
            `
        },
        substitution: {
            title: '替换密码',
            content: `
                <h4>什么是替换密码？</h4>
                <p>将明文中的每个字母独立替换为另一个固定字母。与凯撒密码不同，每个字母的映射是独立的——A 可以映射到 Z，B 映射到 Q，完全任意。</p>
                <h4>密钥空间</h4>
                <p>26! ≈ 4×10²⁶ 种可能的映射。暴力破解？完全不可能！</p>
                <h4>频率分析破解法</h4>
                <p>虽然密钥空间巨大，但替换密码<strong>不改变字母的频率分布</strong>。</p>
                <div class="example">
                    <div class="example-label">英文高频字母（由高到低）：</div>
                    E(12.7%) T(9.1%) A(8.2%) O(7.5%) I(7.0%) N(6.7%)<br>
                    S(6.3%) H(6.1%) R(6.0%) D(4.3%) L(4.0%) ...<br>
                    <div class="example-label" style="margin-top:8px">常见单词模式：</div>
                    最常见 3 字母单词: THE, AND, FOR, ARE, BUT, NOT...<br>
                    单字母单词: A, I<br>
                    撇号后: 'S, 'T, 'RE, 'VE, 'LL...
                </div>
                <h4>破解步骤</h4>
                <ol>
                    <li>统计密文字母频率，对照英文参考</li>
                    <li>找单字母词 → A 或 I</li>
                    <li>找 THE（最常见的三字母词）</li>
                    <li>逐步填入，结合上下文推断</li>
                </ol>
            `
        }
    };

    function init() {
        loadProgress();
        setupEventListeners();
        renderLevelButtons();
        loadLevel(state.currentLevelId);
        renderEncyclopedia('base64');
        renderSubstitutionMapper();
    }

    function setupEventListeners() {
        document.querySelectorAll('.tool-tab').forEach(tab => {
            tab.addEventListener('click', () => switchToolTab(tab.dataset.tab));
        });

        document.querySelectorAll('.encyclopedia-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.encyclopedia-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                renderEncyclopedia(tab.dataset.algo);
            });
        });

        document.querySelectorAll('.btn-decrypt').forEach(btn => {
            btn.addEventListener('click', () => handleDecrypt(btn.dataset.method));
        });

        document.getElementById('btn-brute-caesar').addEventListener('click', bruteForceCaesar);
        document.getElementById('btn-ioc').addEventListener('click', calculateIoC);
        document.getElementById('btn-frequency').addEventListener('click', showFrequencyAnalysis);
        document.getElementById('btn-close-frequency').addEventListener('click', hideFrequencyAnalysis);
        document.getElementById('btn-apply-keyword').addEventListener('click', applyKeyword);

        document.getElementById('btn-submit').addEventListener('click', submitAnswer);
        document.getElementById('btn-hint').addEventListener('click', showHint);
        document.getElementById('btn-copy-cipher').addEventListener('click', copyCiphertext);

        document.getElementById('btn-save').addEventListener('click', () => {
            saveProgress();
            showToast('游戏进度已保存！', 'success');
        });
        document.getElementById('btn-reset').addEventListener('click', resetGame);
        document.getElementById('btn-clear-timeline').addEventListener('click', clearTimeline);

        document.getElementById('btn-create-challenge').addEventListener('click', openCustomChallengeModal);
        document.getElementById('btn-close-modal').addEventListener('click', closeCustomChallengeModal);
        document.getElementById('custom-method').addEventListener('change', updateCustomKeyLabel);
        document.getElementById('btn-generate-challenge').addEventListener('click', generateCustomChallenge);

        document.getElementById('btn-next-level').addEventListener('click', goToNextLevel);
        document.getElementById('btn-replay').addEventListener('click', () => loadLevel(state.currentLevelId));
        document.getElementById('btn-close-result').addEventListener('click', closeResultModal);

        document.getElementById('custom-challenge-modal').addEventListener('click', (e) => {
            if (e.target.id === 'custom-challenge-modal') closeCustomChallengeModal();
        });
        document.getElementById('result-modal').addEventListener('click', (e) => {
            if (e.target.id === 'result-modal') closeResultModal();
        });
    }

    function switchToolTab(tabName) {
        document.querySelectorAll('.tool-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tool-panel').forEach(p => p.classList.remove('active'));
        document.querySelector(`.tool-tab[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`panel-${tabName}`).classList.add('active');
    }

    function renderLevelButtons() {
        const container = document.getElementById('level-buttons');
        container.innerHTML = '';

        LEVELS.forEach(level => {
            const btn = document.createElement('button');
            btn.className = 'level-btn';
            btn.dataset.levelId = level.id;
            btn.textContent = `${level.id}`;

            if (state.completedLevels.includes(level.id)) {
                btn.classList.add('completed');
            }
            if (level.id === state.currentLevelId) {
                btn.classList.add('active');
            }
            if (!isLevelUnlocked(level.id)) {
                btn.classList.add('locked');
            }

            btn.addEventListener('click', () => {
                if (!isLevelUnlocked(level.id)) {
                    showToast('请先完成前一关解锁！', 'warning');
                    return;
                }
                loadLevel(level.id);
            });

            container.appendChild(btn);
        });
    }

    function isLevelUnlocked(levelId) {
        if (levelId === 1) return true;
        return state.completedLevels.includes(levelId - 1) || state.completedLevels.includes(levelId);
    }

    function loadLevel(levelId) {
        const level = LEVELS.find(l => l.id === levelId);
        if (!level) return;

        state.currentLevelId = levelId;
        currentLevel = level;
        state.isCustomChallenge = false;
        state.customLevel = null;
        cipherData = level.encrypt();

        state.substitutionMap = {};
        state.xorAttempts = 10;
        state.vigenereAttempts = 15;
        state.timeline = [];

        document.getElementById('level-title').textContent = `关卡 ${level.id}：${level.name}`;
        document.getElementById('level-description').textContent = level.description;
        
        const difficultyStars = '⭐'.repeat(level.difficulty);
        document.getElementById('level-difficulty').querySelector('.difficulty-stars').textContent = difficultyStars;

        document.getElementById('ciphertext').textContent = cipherData.ciphertext;
        document.getElementById('decryption-attempt').value = '';
        document.getElementById('hint-display').classList.remove('visible');
        document.getElementById('hint-display').textContent = '';
        document.getElementById('brute-caesar-results').innerHTML = '';
        document.getElementById('ioc-result').textContent = '';
        hideFrequencyAnalysis();
        updateAttemptsDisplay();

        renderSubstitutionMapper();
        renderLevelButtons();
        renderTimeline();

        addTimeline('info', `进入关卡 ${level.id}`, `加载密文，长度: ${cipherData.ciphertext.length} 字符`);
    }

    function handleDecrypt(method) {
        let result = '';
        let params = {};

        try {
            switch (method) {
                case 'base64':
                    result = CryptoLib.fromBase64(cipherData.ciphertext);
                    if (result === null) throw new Error('无效的 Base64 编码');
                    params = { method: 'Base64解码' };
                    break;

                case 'rot13':
                    result = CryptoLib.rot13(cipherData.ciphertext);
                    params = { method: 'ROT13解码' };
                    break;

                case 'caesar':
                    const shift = parseInt(document.getElementById('caesar-shift').value) || 0;
                    result = CryptoLib.caesarDecrypt(cipherData.ciphertext, shift);
                    params = { method: `凯撒解码(偏移=${shift})` };
                    break;

                case 'xor':
                    if (state.xorAttempts <= 0) {
                        showToast('异或尝试次数已用完！', 'error');
                        return;
                    }
                    const xorKey = document.getElementById('xor-key').value;
                    if (!xorKey) {
                        showToast('请输入密钥！', 'warning');
                        return;
                    }
                    result = CryptoLib.xorDecrypt(cipherData.ciphertext, xorKey);
                    if (result === null) throw new Error('解密失败');
                    state.xorAttempts--;
                    updateAttemptsDisplay();
                    params = { method: `异或解码(密钥="${xorKey}")` };
                    break;

                case 'vigenere':
                    if (state.vigenereAttempts <= 0) {
                        showToast('维吉尼亚尝试次数已用完！', 'error');
                        return;
                    }
                    const vigKey = document.getElementById('vigenere-key').value;
                    if (!vigKey) {
                        showToast('请输入关键词密钥！', 'warning');
                        return;
                    }
                    result = CryptoLib.vigenereDecrypt(cipherData.ciphertext, vigKey);
                    state.vigenereAttempts--;
                    updateAttemptsDisplay();
                    params = { method: `维吉尼亚解码(密钥="${vigKey}")` };
                    break;

                case 'substitution':
                    const userKey = buildSubstitutionKey();
                    if (!userKey) {
                        showToast('请至少建立一个字母映射！', 'warning');
                        return;
                    }
                    result = CryptoLib.substitutionDecrypt(cipherData.ciphertext, userKey);
                    params = { method: '替换密码解码', key: userKey };
                    break;
            }

            document.getElementById('decryption-attempt').value = result;
            addTimeline('info', `使用${params.method}`, result.length > 100 ? result.substring(0, 100) + '...' : result);

        } catch (e) {
            showToast(`解密失败：${e.message}`, 'error');
            addTimeline('error', `${params.method || '解密'}失败`, e.message);
        }
    }

    function bruteForceCaesar() {
        const results = CryptoLib.bruteForceCaesar(cipherData.ciphertext);
        const container = document.getElementById('brute-caesar-results');
        container.innerHTML = '';

        results.forEach(r => {
            const item = document.createElement('div');
            item.className = 'brute-result-item';
            item.innerHTML = `
                <span class="brute-shift">偏移 ${r.shift}</span>
                <span class="brute-text">${escapeHtml(r.text.substring(0, 80))}${r.text.length > 80 ? '...' : ''}</span>
            `;
            item.addEventListener('click', () => {
                document.getElementById('caesar-shift').value = r.shift;
                document.getElementById('decryption-attempt').value = r.text;
                showToast(`已填入偏移量 ${r.shift} 的结果`, 'success');
            });
            container.appendChild(item);
        });

        addTimeline('info', '凯撒暴力破解', '已生成 26 种可能的解密结果');
    }

    function calculateIoC() {
        const ioc = CryptoLib.indexOfCoincidence(cipherData.ciphertext);
        const analysis = [];
        
        if (ioc > 0.06) {
            analysis.push('重合指数较高（>0.06），可能是单表替换（如凯撒、简单替换）');
        } else if (ioc < 0.045) {
            analysis.push('重合指数较低（<0.045），可能是多表替换（如维吉尼亚）');
        } else {
            analysis.push('重合指数介于 0.045-0.06 之间，难以直接判断');
        }
        analysis.push(`英文文本的典型 IoC ≈ 0.0667`);

        document.getElementById('ioc-result').innerHTML = `
            <strong>重合指数 (IoC):</strong> ${ioc.toFixed(4)}<br>
            <div style="margin-top:8px; color: var(--text-muted);">${analysis.join('<br>')}</div>
        `;
        addTimeline('info', '计算重合指数', `IoC = ${ioc.toFixed(4)}`);
    }

    function showFrequencyAnalysis() {
        const panel = document.getElementById('frequency-panel');
        const content = document.getElementById('frequency-content');
        const analysis = CryptoLib.frequencyAnalysis(cipherData.ciphertext);

        let html = `
            <div class="frequency-stats">
                总字母数：<strong>${analysis.totalLetters}</strong> &nbsp;|&nbsp; 
                不同字母：<strong>${analysis.frequencies.length}</strong>
            </div>
            <div class="frequency-table">
        `;

        const maxFreq = analysis.frequencies.length > 0 ? Math.max(...analysis.frequencies.map(f => parseFloat(f.percentage))) : 1;
        const refMax = 12.7;

        for (let i = 0; i < 26; i++) {
            const letter = CryptoLib.ALPHABET[i];
            const freqData = analysis.frequencies.find(f => f.letter === letter);
            const count = freqData ? freqData.count : 0;
            const percent = freqData ? parseFloat(freqData.percentage) : 0;
            const refPercent = analysis.englishReference[letter] || 0;

            const barWidth = (percent / maxFreq) * 100;
            const refWidth = (refPercent / refMax) * 100;

            html += `
                <div class="frequency-row">
                    <span class="freq-letter">${letter}</span>
                    <div class="freq-bar-container">
                        <div class="freq-bar ref" style="width:${refWidth}%"></div>
                        <div class="freq-bar" style="width:${barWidth}%"></div>
                    </div>
                    <span class="freq-count">${count}次</span>
                    <span class="freq-percent">${percent.toFixed(1)}%</span>
                </div>
            `;
        }

        html += `
            </div>
            <div class="freq-legend">
                <div class="legend-item">
                    <div class="legend-color" style="background: linear-gradient(90deg, var(--accent), var(--purple));"></div>
                    <span>密文频率</span>
                </div>
                <div class="legend-item">
                    <div class="legend-color" style="background: linear-gradient(90deg, var(--success), var(--warning)); opacity:0.4;"></div>
                    <span>英文参考频率</span>
                </div>
            </div>
        `;

        content.innerHTML = html;
        panel.style.display = 'block';
        addTimeline('info', '打开频率分析', `共 ${analysis.totalLetters} 个字母`);
    }

    function hideFrequencyAnalysis() {
        document.getElementById('frequency-panel').style.display = 'none';
    }

    function renderSubstitutionMapper() {
        const grid = document.getElementById('mapper-grid');
        grid.innerHTML = '';

        for (let i = 0; i < 26; i++) {
            const letter = CryptoLib.ALPHABET[i];
            const cell = document.createElement('div');
            cell.className = 'mapper-cell';
            cell.innerHTML = `
                <span class="mapper-cipher">${letter}</span>
                <input type="text" class="mapper-input" maxlength="1" data-cipher="${letter}" 
                       value="${state.substitutionMap[letter] || ''}" placeholder="?">
            `;
            grid.appendChild(cell);
        }

        grid.querySelectorAll('.mapper-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const cipher = e.target.dataset.cipher;
                const val = e.target.value.toUpperCase();
                e.target.value = val;

                if (val && CryptoLib.ALPHABET.includes(val)) {
                    state.substitutionMap[cipher] = val;
                } else {
                    delete state.substitutionMap[cipher];
                }
            });
        });
    }

    function buildSubstitutionKey() {
        let key = '';
        for (let i = 0; i < 26; i++) {
            const letter = CryptoLib.ALPHABET[i];
            key += state.substitutionMap[letter] || letter;
        }
        if (key === CryptoLib.ALPHABET) return null;
        return key;
    }

    function applyKeyword() {
        const keyword = document.getElementById('substitution-keyword').value;
        if (!keyword) {
            showToast('请输入关键词！', 'warning');
            return;
        }
        const key = CryptoLib.generateSubstitutionKey(keyword);
        
        state.substitutionMap = {};
        for (let i = 0; i < 26; i++) {
            const cipherLetter = key[i];
            const plainLetter = CryptoLib.ALPHABET[i];
            if (cipherLetter !== plainLetter) {
                state.substitutionMap[cipherLetter] = plainLetter;
            }
        }
        
        renderSubstitutionMapper();
        showToast(`已应用关键词 "${keyword}"`, 'success');
        addTimeline('info', `应用替换关键词`, `关键词: "${keyword}" → 密钥: ${key}`);
    }

    function updateAttemptsDisplay() {
        document.getElementById('xor-attempts-left').textContent = state.xorAttempts;
        document.getElementById('vigenere-attempts-left').textContent = state.vigenereAttempts;
    }

    function submitAnswer() {
        const userAnswer = document.getElementById('decryption-attempt').value.trim();
        if (!userAnswer) {
            showToast('请输入解密结果！', 'warning');
            return;
        }

        const correctAnswer = currentLevel ? currentLevel.plaintext : (state.customLevel ? state.customLevel.plaintext : '');
        
        const normalize = (s) => s.replace(/\s+/g, '').toLowerCase().replace(/[.,!?;:'"()]/g, '');
        
        if (normalize(userAnswer) === normalize(correctAnswer)) {
            const reward = calculateReward();
            state.points += reward;
            
            if (!state.isCustomChallenge && !state.completedLevels.includes(state.currentLevelId)) {
                state.completedLevels.push(state.currentLevelId);
            }
            
            saveProgress();
            addTimeline('success', '🎉 解密成功！', `获得 ${reward} 积分`);
            showResultModal(true, reward, correctAnswer);
        } else {
            addTimeline('error', '答案不正确', `提交: ${userAnswer.substring(0, 50)}${userAnswer.length > 50 ? '...' : ''}`);
            showToast('答案不正确，再试试！', 'error');
        }
    }

    function calculateReward() {
        if (!currentLevel) return 50;
        const base = 100;
        const difficultyBonus = currentLevel.difficulty * 20;
        const hintPenalty = (state.hintsUsed[state.currentLevelId] || 0) * 15;
        return Math.max(10, base + difficultyBonus - hintPenalty);
    }

    function showHint() {
        const cost = HINT_BASE_COST + ((state.hintsUsed[state.currentLevelId] || 0) * 10);
        
        if (state.points < cost) {
            showToast(`积分不足！需要 ${cost} 积分`, 'error');
            return;
        }

        state.points -= cost;
        state.hintsUsed[state.currentLevelId] = (state.hintsUsed[state.currentLevelId] || 0) + 1;
        updatePointsDisplay();

        const hint = currentLevel ? currentLevel.hint : (state.customLevel ? state.customLevel.hint : '多尝试不同的解密方法！');
        const hintDisplay = document.getElementById('hint-display');
        hintDisplay.textContent = hint;
        hintDisplay.classList.add('visible');

        document.getElementById('hint-cost').textContent = HINT_BASE_COST + (state.hintsUsed[state.currentLevelId] * 10);

        addTimeline('warning', `使用提示 (-${cost}积分)`, hint);
    }

    function updatePointsDisplay() {
        document.getElementById('points').textContent = state.points;
    }

    function copyCiphertext() {
        navigator.clipboard.writeText(cipherData.ciphertext).then(() => {
            showToast('密文已复制到剪贴板！', 'success');
            addTimeline('info', '复制密文', '');
        }).catch(() => {
            showToast('复制失败，请手动复制', 'error');
        });
    }

    function addTimeline(type, action, detail) {
        const entry = {
            time: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
            type,
            action,
            detail
        };
        state.timeline.unshift(entry);
        if (state.timeline.length > 50) state.timeline.pop();
        renderTimeline();
    }

    function renderTimeline() {
        const container = document.getElementById('timeline');
        if (state.timeline.length === 0) {
            container.innerHTML = '<div class="timeline-empty">暂无操作记录</div>';
            return;
        }
        container.innerHTML = state.timeline.map(entry => `
            <div class="timeline-item ${entry.type}">
                <div class="timeline-time">${entry.time}</div>
                <div class="timeline-action">${entry.action}</div>
                ${entry.detail ? `<div class="timeline-detail">${escapeHtml(entry.detail)}</div>` : ''}
            </div>
        `).join('');
    }

    function clearTimeline() {
        state.timeline = [];
        renderTimeline();
        showToast('时间线已清空', 'success');
    }

    function renderEncyclopedia(algo) {
        const content = ENCYCLOPEDIA[algo];
        const container = document.getElementById('encyclopedia-content');
        if (content) {
            container.innerHTML = `<h4 style="color: var(--purple); margin-bottom: 12px;">${content.title}</h4>` + content.content;
        }
    }

    function openCustomChallengeModal() {
        document.getElementById('custom-challenge-modal').classList.add('visible');
        updateCustomKeyLabel();
    }

    function closeCustomChallengeModal() {
        document.getElementById('custom-challenge-modal').classList.remove('visible');
    }

    function updateCustomKeyLabel() {
        const method = document.getElementById('custom-method').value;
        const label = document.getElementById('custom-key-label');
        const group = document.getElementById('custom-key-group');
        
        const keyLabels = {
            base64: '密钥 (不需要)',
            rot13: '密钥 (不需要)',
            caesar: '偏移量 (0-25，留空随机)',
            vigenere: '关键词密钥',
            xor: '加密密钥',
            substitution: '关键词 (留空随机生成)'
        };

        label.textContent = keyLabels[method] || '密钥';
        
        if (method === 'base64' || method === 'rot13') {
            group.style.opacity = '0.5';
            document.getElementById('custom-key').disabled = true;
        } else {
            group.style.opacity = '1';
            document.getElementById('custom-key').disabled = false;
        }
    }

    function generateCustomChallenge() {
        const plaintext = document.getElementById('custom-plaintext').value.trim();
        const method = document.getElementById('custom-method').value;
        const key = document.getElementById('custom-key').value;

        if (!plaintext) {
            showToast('请输入明文消息！', 'warning');
            return;
        }

        let ciphertext = '';
        let actualKey = key;
        let hint = '';

        try {
            switch (method) {
                case 'base64':
                    ciphertext = CryptoLib.toBase64(plaintext);
                    hint = '使用 Base64 解码即可还原';
                    break;
                case 'rot13':
                    ciphertext = CryptoLib.rot13(plaintext);
                    hint = '使用 ROT13 解码（或凯撒密码偏移13）';
                    break;
                case 'caesar':
                    const shift = key ? parseInt(key) : Math.floor(Math.random() * 25) + 1;
                    ciphertext = CryptoLib.caesarCipher(plaintext, shift);
                    actualKey = shift;
                    hint = `凯撒密码。尝试暴力破解或分析字母频率。偏移量: ${shift}`;
                    break;
                case 'vigenere':
                    if (!key) {
                        showToast('维吉尼亚密码需要关键词密钥！', 'warning');
                        return;
                    }
                    ciphertext = CryptoLib.vigenereEncrypt(plaintext, key);
                    hint = `维吉尼亚密码。关键词长度: ${key.length}`;
                    break;
                case 'xor':
                    if (!key) {
                        showToast('异或密码需要密钥！', 'warning');
                        return;
                    }
                    ciphertext = CryptoLib.xorEncrypt(plaintext, key);
                    hint = `异或密码（结果已Base64编码）。密钥长度: ${key.length}`;
                    break;
                case 'substitution':
                    const keyword = key || generateRandomKeyword();
                    const subKey = CryptoLib.generateSubstitutionKey(keyword);
                    ciphertext = CryptoLib.substitutionEncrypt(plaintext, subKey);
                    actualKey = keyword;
                    hint = `替换密码。使用频率分析工具。关键词首字母: ${keyword[0]}`;
                    break;
            }

            const resultDiv = document.getElementById('custom-result');
            resultDiv.classList.add('visible');
            resultDiv.innerHTML = `
                <div class="custom-result-label">生成的密文（点击复制）：</div>
                <div class="custom-result-cipher" id="custom-cipher-text" style="cursor:pointer;">${escapeHtml(ciphertext)}</div>
                <div class="custom-result-key">加密方式: <span>${method.toUpperCase()}</span></div>
                ${actualKey ? `<div class="custom-result-key">密钥: <span>${escapeHtml(String(actualKey))}</span></div>` : ''}
                <div class="custom-result-actions">
                    <button class="btn btn-primary btn-small" id="btn-use-challenge">🎮 作为当前挑战</button>
                    <button class="btn btn-secondary btn-small" id="btn-copy-custom">📋 复制密文</button>
                </div>
            `;

            document.getElementById('custom-cipher-text').addEventListener('click', () => {
                navigator.clipboard.writeText(ciphertext);
                showToast('密文已复制！', 'success');
            });
            document.getElementById('btn-copy-custom').addEventListener('click', () => {
                navigator.clipboard.writeText(ciphertext);
                showToast('密文已复制！', 'success');
            });
            document.getElementById('btn-use-challenge').addEventListener('click', () => {
                loadCustomChallenge(plaintext, ciphertext, method, actualKey, hint);
                closeCustomChallengeModal();
            });

            showToast('挑战生成成功！', 'success');

        } catch (e) {
            showToast(`生成失败：${e.message}`, 'error');
        }
    }

    function generateRandomKeyword() {
        const words = ['MYSTERY', 'SECRET', 'CIPHER', 'PHANTOM', 'ENIGMA', 'CRYPTO', 'SHADOW', 'PUZZLE'];
        return words[Math.floor(Math.random() * words.length)];
    }

    function loadCustomChallenge(plaintext, ciphertext, method, key, hint) {
        state.isCustomChallenge = true;
        state.customLevel = { plaintext, ciphertext, method, key, hint };
        cipherData = { ciphertext, method, key };
        currentLevel = null;

        state.substitutionMap = {};
        state.xorAttempts = 10;
        state.vigenereAttempts = 15;
        state.timeline = [];

        document.getElementById('level-title').textContent = '自定义挑战';
        document.getElementById('level-description').textContent = `这是一个自定义加密挑战！使用 ${method.toUpperCase()} 加密。尝试破译它吧！`;
        document.getElementById('level-difficulty').querySelector('.difficulty-stars').textContent = '⭐⭐⭐';
        document.getElementById('ciphertext').textContent = ciphertext;
        document.getElementById('decryption-attempt').value = '';
        document.getElementById('hint-display').classList.remove('visible');
        document.getElementById('hint-display').textContent = '';
        updateAttemptsDisplay();

        document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
        renderSubstitutionMapper();
        renderTimeline();
        addTimeline('info', '加载自定义挑战', `加密方式: ${method.toUpperCase()}`);
    }

    function showResultModal(success, reward, plaintext) {
        const modal = document.getElementById('result-modal');
        const icon = document.getElementById('result-icon');
        const title = document.getElementById('result-title');
        const message = document.getElementById('result-message');
        const resultPlaintext = document.getElementById('result-plaintext');
        const nextBtn = document.getElementById('btn-next-level');

        if (success) {
            icon.textContent = '🎉';
            title.textContent = '解密成功！';
            title.className = 'success';
            message.innerHTML = state.isCustomChallenge 
                ? `你成功破解了自定义挑战！`
                : `恭喜完成关卡 ${state.currentLevelId}！获得了 <strong style="color:var(--warning)">${reward}</strong> 积分。`;
            resultPlaintext.textContent = plaintext;
            
            const nextId = state.currentLevelId + 1;
            const hasNext = LEVELS.some(l => l.id === nextId);
            nextBtn.style.display = (state.isCustomChallenge || !hasNext) ? 'none' : 'inline-flex';
        }

        modal.classList.add('visible');
        renderLevelButtons();
        updatePointsDisplay();
    }

    function closeResultModal() {
        document.getElementById('result-modal').classList.remove('visible');
    }

    function goToNextLevel() {
        closeResultModal();
        const nextId = state.currentLevelId + 1;
        if (LEVELS.some(l => l.id === nextId)) {
            loadLevel(nextId);
        }
    }

    function saveProgress() {
        const data = {
            currentLevelId: state.currentLevelId,
            points: state.points,
            completedLevels: state.completedLevels,
            hintsUsed: state.hintsUsed
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error('保存失败', e);
        }
    }

    function loadProgress() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                state.currentLevelId = parsed.currentLevelId || 1;
                state.points = parsed.points ?? 100;
                state.completedLevels = parsed.completedLevels || [];
                state.hintsUsed = parsed.hintsUsed || {};
            }
        } catch (e) {
            console.error('加载失败', e);
        }
        updatePointsDisplay();
    }

    function resetGame() {
        if (!confirm('确定要重置所有游戏进度吗？积分和关卡进度都会清除！')) return;
        localStorage.removeItem(STORAGE_KEY);
        state = {
            currentLevelId: 1,
            points: 100,
            completedLevels: [],
            timeline: [],
            levelData: {},
            hintsUsed: {},
            substitutionMap: {},
            xorAttempts: 10,
            vigenereAttempts: 15,
            isCustomChallenge: false,
            customLevel: null
        };
        updatePointsDisplay();
        loadLevel(1);
        showToast('游戏已重置！', 'success');
    }

    function showToast(message, type = 'info') {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.className = `toast visible ${type}`;
        setTimeout(() => {
            toast.classList.remove('visible');
        }, 2500);
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        init,
        saveProgress,
        loadLevel
    };
})();
