const LEVELS = [
    {
        id: 1,
        name: '入门：Base64 编码',
        description: '这是最基础的编码方式。Base64 常用于将二进制数据转换为可打印的 ASCII 字符。观察密文的结尾，通常有 = 或 == 作为填充。',
        plaintext: 'Hello World! Welcome to cryptography.',
        hint: 'Base64 编码的字符串通常以 = 结尾作为填充。尝试直接解密看看？',
        difficulty: 1,
        encrypt: () => {
            return {
                ciphertext: CryptoLib.toBase64('Hello World! Welcome to cryptography.'),
                method: 'base64',
                key: null,
                acceptedMethods: ['base64']
            };
        }
    },
    {
        id: 2,
        name: 'ROT13 回转',
        description: 'ROT13 是凯撒密码的一种特殊形式，字母移动 13 位。由于 26 是字母表长度，ROT13 加密两次就会还原！',
        plaintext: 'The quick brown fox jumps over the lazy dog.',
        hint: ' ROT13 将每个字母替换为字母表中第 13 个之后的字母。A↔N, B↔O...',
        difficulty: 1,
        encrypt: () => {
            return {
                ciphertext: CryptoLib.rot13('The quick brown fox jumps over the lazy dog.'),
                method: 'rot13',
                key: null,
                acceptedMethods: ['rot13', 'caesar']
            };
        }
    },
    {
        id: 3,
        name: '凯撒密码',
        description: '凯撒密码通过将字母按固定偏移量移动来加密。据传凯撒大帝用它与将军通信。尝试暴力破解找出正确的偏移！',
        plaintext: 'Cryptography is the art of writing or solving codes.',
        hint: '试试暴力破解功能！字母 E 是英语中最常见的字母，密文中出现最多的字母很可能是 E。',
        difficulty: 2,
        encrypt: () => {
            const shift = 7;
            return {
                ciphertext: CryptoLib.caesarCipher('Cryptography is the art of writing or solving codes.', shift),
                method: 'caesar',
                key: shift,
                acceptedMethods: ['caesar']
            };
        }
    },
    {
        id: 4,
        name: '简单异或',
        description: '异或（XOR）操作是现代密码学的基础。当你用同一个密钥对文本进行两次异或，就会还原原文。密文已被编码为 Base64。',
        plaintext: 'A single key can lock and unlock the same door.',
        hint: '尝试一些简单的密钥，比如单词、数字。异或解密后应该得到可读的英文文本。',
        difficulty: 2,
        encrypt: () => {
            const key = 'SECRET';
            return {
                ciphertext: CryptoLib.xorEncrypt('A single key can lock and unlock the same door.', key),
                method: 'xor',
                key: key,
                acceptedMethods: ['xor']
            };
        }
    },
    {
        id: 5,
        name: '替换密码',
        description: '替换密码将明文中的每个字母替换为另一个固定的字母。这比凯撒密码更复杂——每个字母的映射都是独立的。使用频率分析工具来帮助你！',
        plaintext: 'The frequency of letters in the English language follows a predictable pattern. The letter E appears most often, followed by T, A, O, I, N, S, H, and R.',
        hint: '打开频率分析面板！将密文中最常见的字母映射到英文高频字母 E(12.7%), T(9.1%), A(8.2%), O(7.5%)。通过试错来调整。',
        difficulty: 3,
        encrypt: () => {
            const key = CryptoLib.generateSubstitutionKey('MYSTERY');
            const pt = 'The frequency of letters in the English language follows a predictable pattern. The letter E appears most often, followed by T, A, O, I, N, S, H, and R.';
            return {
                ciphertext: CryptoLib.substitutionEncrypt(pt, key),
                method: 'substitution',
                key: key,
                acceptedMethods: ['substitution']
            };
        }
    },
    {
        id: 6,
        name: '维吉尼亚密码',
        description: '维吉尼亚密码使用一个关键词作为密钥，通过多表替换来加密。相同的明文字母会被加密成不同的字母，这取决于它在文本中的位置。',
        plaintext: 'Blaise de Vigenere was a French diplomat and cryptographer who lived in the 16th century.',
        hint: '密钥是一个有意义的英文单词。你可以使用重合指数来帮助判断密钥长度。先尝试短关键词（4-8个字母）。',
        difficulty: 4,
        encrypt: () => {
            const key = 'CIPHER';
            return {
                ciphertext: CryptoLib.vigenereEncrypt('Blaise de Vigenere was a French diplomat and cryptographer who lived in the 16th century.', key),
                method: 'vigenere',
                key: key,
                acceptedMethods: ['vigenere']
            };
        }
    },
    {
        id: 7,
        name: '混合挑战',
        description: '这个消息经过了两层加密！先凯撒移位，然后 Base64 编码。你需要逆向操作才能看到原文。',
        plaintext: 'Congratulations on mastering the basics of classical cryptography!',
        hint: 'Base64 解码后仍然是乱码？那就对了——再用凯撒密码的暴力破解看看。',
        difficulty: 4,
        encrypt: () => {
            const shift = 11;
            const pt = 'Congratulations on mastering the basics of classical cryptography!';
            const step1 = CryptoLib.caesarCipher(pt, shift);
            return {
                ciphertext: CryptoLib.toBase64(step1),
                method: 'mixed',
                key: { shift, step1: 'caesar', step2: 'base64' },
                acceptedMethods: ['mixed']
            };
        }
    },
    {
        id: 8,
        name: '终极挑战',
        description: '最后的考验！一个关键词替换密码，用于加密一条重要的消息。仔细利用频率分析工具，找到正确的字母映射。',
        plaintext: 'To the Codebreaker: You have proven yourself worthy. The ancient order of cryptographers welcomes you into their ranks. May your mind always find the pattern, even in the most chaotic of ciphers.',
        hint: '先列出最常见的字母。在英文中，最常见的单词是 THE。尝试寻找三个字母的重复模式。单字母单词通常是 A 或 I。',
        difficulty: 5,
        encrypt: () => {
            const key = CryptoLib.generateSubstitutionKey('PHANTOM');
            const pt = 'To the Codebreaker: You have proven yourself worthy. The ancient order of cryptographers welcomes you into their ranks. May your mind always find the pattern, even in the most chaotic of ciphers.';
            return {
                ciphertext: CryptoLib.substitutionEncrypt(pt, key),
                method: 'substitution',
                key: key,
                acceptedMethods: ['substitution']
            };
        }
    }
];
