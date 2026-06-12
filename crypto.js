const CryptoLib = (function () {
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const ALPHABET_LOWER = 'abcdefghijklmnopqrstuvwxyz';

    function toBase64(text) {
        return btoa(unescape(encodeURIComponent(text)));
    }

    function fromBase64(encoded) {
        try {
            return decodeURIComponent(escape(atob(encoded)));
        } catch (e) {
            return null;
        }
    }

    function rot13(text) {
        return caesarCipher(text, 13);
    }

    function caesarCipher(text, shift) {
        shift = ((shift % 26) + 26) % 26;
        return text.split('').map(char => {
            if (ALPHABET.includes(char)) {
                return ALPHABET[(ALPHABET.indexOf(char) + shift) % 26];
            } else if (ALPHABET_LOWER.includes(char)) {
                return ALPHABET_LOWER[(ALPHABET_LOWER.indexOf(char) + shift) % 26];
            }
            return char;
        }).join('');
    }

    function caesarDecrypt(text, shift) {
        return caesarCipher(text, 26 - shift);
    }

    function bruteForceCaesar(ciphertext) {
        const results = [];
        for (let i = 0; i < 26; i++) {
            results.push({
                shift: i,
                text: caesarDecrypt(ciphertext, i)
            });
        }
        return results;
    }

    function vigenereEncrypt(plaintext, key) {
        key = key.toUpperCase().replace(/[^A-Z]/g, '');
        if (!key) return plaintext;
        let keyIndex = 0;
        return plaintext.split('').map(char => {
            if (ALPHABET.includes(char)) {
                const shift = ALPHABET.indexOf(key[keyIndex % key.length]);
                keyIndex++;
                return ALPHABET[(ALPHABET.indexOf(char) + shift) % 26];
            } else if (ALPHABET_LOWER.includes(char)) {
                const shift = ALPHABET.indexOf(key[keyIndex % key.length]);
                keyIndex++;
                return ALPHABET_LOWER[(ALPHABET_LOWER.indexOf(char) + shift) % 26];
            }
            return char;
        }).join('');
    }

    function vigenereDecrypt(ciphertext, key) {
        key = key.toUpperCase().replace(/[^A-Z]/g, '');
        if (!key) return ciphertext;
        let keyIndex = 0;
        return ciphertext.split('').map(char => {
            if (ALPHABET.includes(char)) {
                const shift = ALPHABET.indexOf(key[keyIndex % key.length]);
                keyIndex++;
                return ALPHABET[(ALPHABET.indexOf(char) - shift + 26) % 26];
            } else if (ALPHABET_LOWER.includes(char)) {
                const shift = ALPHABET.indexOf(key[keyIndex % key.length]);
                keyIndex++;
                return ALPHABET_LOWER[(ALPHABET_LOWER.indexOf(char) - shift + 26) % 26];
            }
            return char;
        }).join('');
    }

    function xorEncrypt(text, key) {
        const keyStr = String(key);
        if (!keyStr) return text;
        let result = '';
        for (let i = 0; i < text.length; i++) {
            const charCode = text.charCodeAt(i) ^ keyStr.charCodeAt(i % keyStr.length);
            result += String.fromCharCode(charCode);
        }
        return toBase64(result);
    }

    function xorDecrypt(encoded, key) {
        const decoded = fromBase64(encoded);
        if (decoded === null) return null;
        const keyStr = String(key);
        if (!keyStr) return encoded;
        let result = '';
        for (let i = 0; i < decoded.length; i++) {
            const charCode = decoded.charCodeAt(i) ^ keyStr.charCodeAt(i % keyStr.length);
            result += String.fromCharCode(charCode);
        }
        return result;
    }

    function generateSubstitutionKey(keyword) {
        keyword = (keyword || '').toUpperCase().replace(/[^A-Z]/g, '');
        const seen = new Set();
        let key = '';
        for (const char of keyword) {
            if (!seen.has(char)) {
                seen.add(char);
                key += char;
            }
        }
        for (const char of ALPHABET) {
            if (!seen.has(char)) {
                seen.add(char);
                key += char;
            }
        }
        return key;
    }

    function substitutionEncrypt(plaintext, key) {
        return plaintext.split('').map(char => {
            const upper = char.toUpperCase();
            if (ALPHABET.includes(upper)) {
                const idx = ALPHABET.indexOf(upper);
                const substituted = key[idx];
                return char === upper ? substituted : substituted.toLowerCase();
            }
            return char;
        }).join('');
    }

    function substitutionDecrypt(ciphertext, key) {
        return ciphertext.split('').map(char => {
            const upper = char.toUpperCase();
            if (ALPHABET.includes(upper)) {
                const idx = key.indexOf(upper);
                const original = ALPHABET[idx];
                return char === upper ? original : original.toLowerCase();
            }
            return char;
        }).join('');
    }

    function frequencyAnalysis(text) {
        const freq = {};
        let totalLetters = 0;
        for (const char of text.toUpperCase()) {
            if (ALPHABET.includes(char)) {
                freq[char] = (freq[char] || 0) + 1;
                totalLetters++;
            }
        }
        const sorted = Object.entries(freq)
            .map(([letter, count]) => ({
                letter,
                count,
                percentage: totalLetters > 0 ? ((count / totalLetters) * 100).toFixed(1) : 0
            }))
            .sort((a, b) => b.count - a.count);
        return {
            frequencies: sorted,
            totalLetters,
            englishReference: {
                E: 12.7, T: 9.1, A: 8.2, O: 7.5, I: 7.0, N: 6.7, S: 6.3, H: 6.1, R: 6.0,
                D: 4.3, L: 4.0, C: 2.8, U: 2.8, M: 2.4, W: 2.4, F: 2.2, G: 2.0, Y: 2.0,
                P: 1.9, B: 1.5, V: 1.0, K: 0.8, J: 0.2, X: 0.2, Q: 0.1, Z: 0.1
            }
        };
    }

    function indexOfCoincidence(text) {
        const letters = text.toUpperCase().split('').filter(c => ALPHABET.includes(c));
        const n = letters.length;
        if (n < 2) return 0;
        const freq = {};
        for (const c of letters) {
            freq[c] = (freq[c] || 0) + 1;
        }
        let sum = 0;
        for (const count of Object.values(freq)) {
            sum += count * (count - 1);
        }
        return sum / (n * (n - 1));
    }

    return {
        ALPHABET,
        toBase64,
        fromBase64,
        rot13,
        caesarCipher,
        caesarDecrypt,
        bruteForceCaesar,
        vigenereEncrypt,
        vigenereDecrypt,
        xorEncrypt,
        xorDecrypt,
        generateSubstitutionKey,
        substitutionEncrypt,
        substitutionDecrypt,
        frequencyAnalysis,
        indexOfCoincidence
    };
})();
