// ==================== 数据管理 ====================
class WordManager {
    constructor() {
        this.STORAGE_KEY = 'wordCards';
        this.words = this.loadWords();
        this.currentIndex = 0;
    }

    loadWords() {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        return stored ? JSON.parse(stored) : this.getDefaultWords();
    }

    saveWords() {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.words));
    }

    getDefaultWords() {
        return [
            {
                id: 1,
                word: 'serendipity',
                translation: '機緣巧合',
                pos: 'noun',
                example: 'Finding that book was pure serendipity.',
                etymology: 'serend- (尋求) + -ity (狀態)'
            },
            {
                id: 2,
                word: 'ephemeral',
                translation: '短暫的',
                pos: 'adjective',
                example: 'The beauty of cherry blossoms is ephemeral.',
                etymology: 'epi- (上) + hemera (日子) = 只持續一天'
            }
        ];
    }

    addWord(word) {
        const newWord = {
            id: Date.now(),
            ...word
        };
        this.words.push(newWord);
        this.saveWords();
        return newWord;
    }

    updateWord(id, updates) {
        const index = this.words.findIndex(w => w.id === id);
        if (index !== -1) {
            this.words[index] = { ...this.words[index], ...updates };
            this.saveWords();
            return this.words[index];
        }
        return null;
    }

    deleteWord(id) {
        this.words = this.words.filter(w => w.id !== id);
        this.saveWords();
    }

    getWord(index) {
        return this.words[index] || null;
    }

    getAllWords() {
        return this.words;
    }

    getTotalWords() {
        return this.words.length;
    }

    setCurrentIndex(index) {
        this.currentIndex = Math.max(0, Math.min(index, this.words.length - 1));
    }

    getCurrentIndex() {
        return this.currentIndex;
    }
}

// ==================== API 呼叫 ====================
class DictionaryAPI {
    static async fetchWordData(word) {
        const apiUrl = `https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`;

        try {
            const response = await fetch(apiUrl, {
                method: 'GET',
                mode: 'cors',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                return this.parseData(data[0]);
            }

            if (response.status === 403 || response.status === 429) {
                return await this.fetchViaProxy(apiUrl);
            }

            const errorBody = await response.json().catch(() => null);
            const message = errorBody && errorBody.title ? `${errorBody.title}` : `Word not found: ${word}`;
            throw new Error(message);
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    static async fetchViaProxy(apiUrl) {
        const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(apiUrl)}`;
        const proxyResponse = await fetch(proxyUrl, {
            method: 'GET',
            mode: 'cors',
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!proxyResponse.ok) {
            throw new Error('Unable to fetch word data from proxy fallback.');
        }

        const data = await proxyResponse.json();
        return this.parseData(data[0]);
    }

    static parseData(data) {
        const meanings = data.meanings || [];
        
        let pos = '';
        let example = '';
        let etymology = '';

        if (meanings.length > 0) {
            pos = meanings[0].partOfSpeech || '';
            if (meanings[0].definitions && meanings[0].definitions.length > 0) {
                example = meanings[0].definitions[0].example || '';
                example = example.replace(/^"|"$/g, '');
            }
        }

        if (data.origin) {
            etymology = data.origin;
        } else {
            etymology = '(暫無詞源資訊)';
        }

        return {
            translation: '',
            pos: pos,
            example: example || '(無例句)',
            etymology: etymology
        };
    }
}

class TranslationAPI {
    static async fetchChineseTranslation(word) {
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|zh-TW`;
        const response = await fetch(url, {
            method: 'GET',
            mode: 'cors',
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Translation API error');
        }

        const data = await response.json();
        return data.responseData?.translatedText || '';
    }
}

// ==================== UI 控制器 ====================
class UIController {
    constructor(wordManager) {
        this.wordManager = wordManager;
        this.isFlipped = false;
        this.setupEventListeners();
        this.renderLearningPage();
        this.renderManagePage();
    }

    setupEventListeners() {
        // 頁面導航
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchPage(e.target.dataset.page));
        });

        // 卡片控制
        document.getElementById('card').addEventListener('click', () => this.flipCard());
        document.getElementById('flip-btn').addEventListener('click', () => this.flipCard());
        document.getElementById('prev-btn').addEventListener('click', () => this.prevCard());
        document.getElementById('next-btn').addEventListener('click', () => this.nextCard());

        // 表單
        document.getElementById('add-word-form').addEventListener('submit', (e) => this.handleAddWord(e));
        document.getElementById('auto-fill-btn').addEventListener('click', () => this.handleAutoFill());

        // 鍵盤快捷鍵
        document.addEventListener('keydown', (e) => {
            if (document.getElementById('learning-page').classList.contains('active')) {
                if (e.code === 'ArrowLeft') this.prevCard();
                if (e.code === 'ArrowRight') this.nextCard();
                if (e.code === 'Space') {
                    e.preventDefault();
                    this.flipCard();
                }
            }
        });
    }

    switchPage(page) {
        // 更新按鈕
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.page === page) {
                btn.classList.add('active');
            }
        });

        // 切換頁面
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(`${page}-page`).classList.add('active');

        if (page === 'learning') {
            this.renderLearningPage();
        } else if (page === 'manage') {
            this.renderManagePage();
        }
    }

    flipCard() {
        const card = document.getElementById('card');
        this.isFlipped = !this.isFlipped;
        card.classList.toggle('flipped');
    }

    prevCard() {
        if (this.wordManager.getTotalWords() === 0) return;
        let newIndex = this.wordManager.getCurrentIndex() - 1;
        if (newIndex < 0) newIndex = this.wordManager.getTotalWords() - 1;
        this.wordManager.setCurrentIndex(newIndex);
        this.isFlipped = false;
        this.renderLearningPage();
    }

    nextCard() {
        if (this.wordManager.getTotalWords() === 0) return;
        let newIndex = this.wordManager.getCurrentIndex() + 1;
        if (newIndex >= this.wordManager.getTotalWords()) newIndex = 0;
        this.wordManager.setCurrentIndex(newIndex);
        this.isFlipped = false;
        this.renderLearningPage();
    }

    renderLearningPage() {
        const word = this.wordManager.getWord(this.wordManager.getCurrentIndex());
        
        if (!word) {
            document.getElementById('front-word').textContent = '沒有單詞';
            document.getElementById('total-words').textContent = '0';
            return;
        }

        // 更新卡片
        document.getElementById('front-word').textContent = word.word;
        document.getElementById('back-translation').textContent = word.translation;
        document.getElementById('back-pos').textContent = word.pos || '-';
        document.getElementById('back-example').textContent = word.example || '-';
        document.getElementById('back-etymology').textContent = word.etymology || '-';

        // 更新進度
        const current = this.wordManager.getCurrentIndex() + 1;
        const total = this.wordManager.getTotalWords();
        document.getElementById('word-count').textContent = `${current} / ${total}`;
        document.getElementById('total-words').textContent = total;

        // 重置翻轉狀態
        const card = document.getElementById('card');
        card.classList.remove('flipped');
        this.isFlipped = false;

        // 更新按鈕狀態
        this.updateButtonStates();
    }

    updateButtonStates() {
        const total = this.wordManager.getTotalWords();
        document.getElementById('prev-btn').disabled = total <= 1;
        document.getElementById('next-btn').disabled = total <= 1;
    }

    async handleAutoFill() {
        const wordInput = document.getElementById('word-input').value.trim();
        const statusEl = document.getElementById('auto-fill-status');

        if (!wordInput) {
            this.showStatus('請先輸入英文單詞', 'error', statusEl);
            return;
        }

        try {
            this.showStatus('正在查詢...' + wordInput, 'loading', statusEl);
            const [wordData, translation] = await Promise.all([
                DictionaryAPI.fetchWordData(wordInput),
                TranslationAPI.fetchChineseTranslation(wordInput)
            ]);

            document.getElementById('translation-input').value = translation || '(暫無中文翻譯)';
            document.getElementById('pos-input').value = wordData.pos;
            document.getElementById('example-input').value = wordData.example;
            document.getElementById('etymology-input').value = wordData.etymology;

            this.showStatus('✓ 自動填入成功！', 'success', statusEl);
        } catch (error) {
            this.showStatus(`✗ 錯誤: ${error.message}`, 'error', statusEl);
        }
    }

    async handleAddWord(e) {
        e.preventDefault();

        const word = document.getElementById('word-input').value.trim();
        const translation = document.getElementById('translation-input').value.trim();
        const pos = document.getElementById('pos-input').value.trim();
        const example = document.getElementById('example-input').value.trim();
        const etymology = document.getElementById('etymology-input').value.trim();

        if (!word || !translation) {
            alert('請填入單詞和翻譯');
            return;
        }

        this.wordManager.addWord({
            word,
            translation,
            pos,
            example,
            etymology
        });

        // 清空表單
        e.target.reset();
        document.getElementById('auto-fill-status').classList.remove('show');

        // 更新列表
        this.renderManagePage();
        this.showStatus('✓ 單詞已新增！', 'success', document.getElementById('auto-fill-status'));

        // 提示用戶
        setTimeout(() => {
            document.getElementById('auto-fill-status').classList.remove('show');
        }, 3000);
    }

    renderManagePage() {
        const wordList = document.getElementById('word-list');
        const words = this.wordManager.getAllWords();

        if (words.length === 0) {
            wordList.innerHTML = '<div class="empty-state"><p>還沒有單詞，請新增一個。</p></div>';
            return;
        }

        wordList.innerHTML = words.map(word => `
            <div class="word-item">
                <div class="word-item-header">
                    <div class="word-item-word">${this.escapeHtml(word.word)}</div>
                    <span class="word-item-pos">${this.escapeHtml(word.pos || '-')}</span>
                </div>
                <div class="word-item-translation">${this.escapeHtml(word.translation)}</div>
                ${word.example ? `<div class="word-item-example" style="font-size: 12px; color: #666; margin-top: 8px;"><strong>例:</strong> ${this.escapeHtml(word.example)}</div>` : ''}
                <div class="word-item-actions">
                    <button class="btn-edit" onclick="uiController.editWord(${word.id})">編輯</button>
                    <button class="btn-delete" onclick="uiController.deleteWord(${word.id})">刪除</button>
                </div>
            </div>
        `).join('');
    }

    editWord(id) {
        const word = this.wordManager.getAllWords().find(w => w.id === id);
        if (!word) return;

        document.getElementById('word-input').value = word.word;
        document.getElementById('translation-input').value = word.translation;
        document.getElementById('pos-input').value = word.pos || '';
        document.getElementById('example-input').value = word.example || '';
        document.getElementById('etymology-input').value = word.etymology || '';

        // 更改按鈕為更新模式
        const form = document.getElementById('add-word-form');
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.textContent = '更新單詞';
        submitBtn.dataset.mode = 'edit';
        submitBtn.dataset.id = id;

        // 滾動到表單
        form.scrollIntoView({ behavior: 'smooth' });
    }

    deleteWord(id) {
        if (confirm('確定要刪除這個單詞嗎？')) {
            this.wordManager.deleteWord(id);
            this.renderManagePage();
        }
    }

    showStatus(message, type, element) {
        element.textContent = message;
        element.className = `status-message show ${type}`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// ==================== 初始化 ====================
let wordManager;
let uiController;

document.addEventListener('DOMContentLoaded', () => {
    wordManager = new WordManager();
    uiController = new UIController(wordManager);

    // 處理表單提交（支持新增和更新）
    document.getElementById('add-word-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const wordInput = document.getElementById('word-input').value.trim();
        const translationInput = document.getElementById('translation-input').value.trim();

        if (!wordInput || !translationInput) {
            alert('請填入單詞和翻譯');
            return;
        }

        if (submitBtn.dataset.mode === 'edit') {
            const id = parseInt(submitBtn.dataset.id);
            wordManager.updateWord(id, {
                word: wordInput,
                translation: translationInput,
                pos: document.getElementById('pos-input').value.trim(),
                example: document.getElementById('example-input').value.trim(),
                etymology: document.getElementById('etymology-input').value.trim()
            });
            submitBtn.textContent = '新增單詞';
            submitBtn.dataset.mode = 'add';
            delete submitBtn.dataset.id;
            uiController.showStatus('✓ 單詞已更新！', 'success', document.getElementById('auto-fill-status'));
        } else {
            uiController.handleAddWord(e);
        }

        e.target.reset();
        uiController.renderManagePage();
    });
});
