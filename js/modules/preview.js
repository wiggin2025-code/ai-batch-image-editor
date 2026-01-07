/**
 * 预览模块 (preview.js) - 瀑布流展示处理结果
 * @module Preview
 * @version 1.0.0
 */

const Preview = (function () {
    'use strict';

    let resultsSection = null;
    let resultsGrid = null;
    let resultsCount = null;
    let cardMap = new Map();
    let cardIdCounter = 0;

    // 创建图片URL
    function createImageUrl(source) {
        return URL.createObjectURL(source);
    }

    // 创建卡片元素
    function createCardElement(id, originalFile) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.dataset.id = id;
        card.dataset.filename = originalFile.name;

        const originalUrl = createImageUrl(originalFile);
        card.dataset.originalUrl = originalUrl;

        card.innerHTML = `
            <div class="result-card__images">
                <div class="result-card__image-wrapper">
                    <img class="result-card__image" src="${originalUrl}" alt="原图">
                    <span class="result-card__image-label">原图</span>
                </div>
                <div class="result-card__image-wrapper checkerboard result-image-wrapper">
                    <div class="result-card__placeholder"><span class="spinner"></span></div>
                    <span class="result-card__image-label">处理中</span>
                </div>
            </div>
            <div class="result-card__footer">
                <span class="result-card__name" title="${originalFile.name}">${originalFile.name}</span>
                <div class="result-card__actions">
                    <span class="result-card__status result-card__status--processing">
                        <span class="spinner" style="width:12px;height:12px;"></span> 处理中
                    </span>
                </div>
            </div>
        `;
        return card;
    }

    // 更新卡片为成功状态
    function updateCardSuccess(card, resultBlob) {
        const resultWrapper = card.querySelector('.result-image-wrapper');
        const resultUrl = createImageUrl(resultBlob);
        card.dataset.resultUrl = resultUrl;
        card.resultBlob = resultBlob;

        resultWrapper.innerHTML = `
            <img class="result-card__image" src="${resultUrl}" alt="结果">
            <span class="result-card__image-label">结果</span>
        `;

        const actionsWrapper = card.querySelector('.result-card__actions');
        actionsWrapper.innerHTML = `
            <span class="result-card__status result-card__status--success">✓ 成功</span>
            <button class="btn-download-single" data-action="download">下载</button>
        `;

        actionsWrapper.querySelector('[data-action="download"]').addEventListener('click', (e) => {
            e.stopPropagation();
            downloadSingle(card);
        });
    }

    // 更新卡片为失败状态
    function updateCardError(card, error) {
        const resultWrapper = card.querySelector('.result-image-wrapper');
        resultWrapper.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
                <span style="font-size:2rem;">❌</span>
                <span style="font-size:0.7rem;color:var(--error-color);margin-top:8px;">${error}</span>
            </div>
            <span class="result-card__image-label">失败</span>
        `;

        const actionsWrapper = card.querySelector('.result-card__actions');
        actionsWrapper.innerHTML = `<span class="result-card__status result-card__status--error">✕ 失败</span>`;
    }

    // 下载单张图片
    function downloadSingle(card) {
        const blob = card.resultBlob;
        if (!blob) return;
        const baseName = FileUtils.getBasename(card.dataset.filename);
        const ext = blob.type === 'image/jpeg' ? '.jpg' : '.png';
        const url = createImageUrl(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${baseName}_processed${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    // 更新计数
    function updateCount() {
        if (!resultsCount) return;
        const total = cardMap.size;
        const success = document.querySelectorAll('.result-card__status--success').length;
        const error = document.querySelectorAll('.result-card__status--error').length;
        resultsCount.textContent = `共 ${total} 张 | 成功 ${success} | 失败 ${error}`;
    }

    return {
        init(sectionId, gridId, countId) {
            resultsSection = document.getElementById(sectionId);
            resultsGrid = document.getElementById(gridId);
            resultsCount = document.getElementById(countId);
        },

        addCard(originalFile) {
            const id = `card-${++cardIdCounter}`;
            const card = createCardElement(id, originalFile);
            resultsGrid.appendChild(card);
            cardMap.set(originalFile.name, card);
            UIUtils.setVisible(resultsSection, true);
            updateCount();
            return id;
        },

        updateCard(filename, status, data) {
            const card = cardMap.get(filename);
            if (!card) return;
            if (status === 'success') updateCardSuccess(card, data);
            else if (status === 'error') updateCardError(card, data);
            updateCount();
        },

        getAllSuccessResults() {
            const results = [];
            cardMap.forEach((card, filename) => {
                if (card.resultBlob) results.push({ blob: card.resultBlob, filename });
            });
            return results;
        },

        clear() {
            cardMap.forEach(card => {
                URL.revokeObjectURL(card.dataset.originalUrl);
                URL.revokeObjectURL(card.dataset.resultUrl);
            });
            if (resultsGrid) resultsGrid.innerHTML = '';
            cardMap.clear();
            cardIdCounter = 0;
            UIUtils.setVisible(resultsSection, false);
        },

        getSuccessCount() {
            return document.querySelectorAll('.result-card__status--success').length;
        }
    };
})();
