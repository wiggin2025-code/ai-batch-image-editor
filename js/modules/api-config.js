/**
 * ==========================================================================
 * API 配置模块 (api-config.js)
 * ==========================================================================
 * 
 * 功能说明：
 * - API Key 管理（获取/设置）
 * - Key 有效性验证
 * - 本地存储（localStorage）
 * - 验证状态管理
 * 
 * @module ApiConfig
 * @version 1.0.0
 * @requires UIUtils
 */

const ApiConfig = (function () {
    'use strict';

    // =========================================================================
    // 常量定义
    // =========================================================================

    /**
     * localStorage 存储键名
     * @constant {string}
     */
    const STORAGE_KEY = 'photoroom_api_key';

    /**
     * Photoroom API 端点
     * @constant {string}
     */
    const API_ENDPOINT = 'https://sdk.photoroom.com/v1/segment';

    // =========================================================================
    // 私有变量
    // =========================================================================

    /**
     * 当前 API Key
     * @type {string}
     */
    let currentKey = '';

    /**
     * Key 是否已验证
     * @type {boolean}
     */
    let isVerified = false;

    /**
     * 输入框元素
     * @type {HTMLInputElement|null}
     */
    let inputElement = null;

    /**
     * 验证按钮元素
     * @type {HTMLButtonElement|null}
     */
    let verifyButton = null;

    // =========================================================================
    // 私有方法
    // =========================================================================

    /**
     * 从 localStorage 加载 API Key
     * @private
     */
    function loadFromStorage() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                currentKey = stored;
                return true;
            }
        } catch (e) {
            console.warn('[ApiConfig] 无法从 localStorage 读取:', e);
        }
        return false;
    }

    /**
     * 保存 API Key 到 localStorage
     * @private
     */
    function saveToStorage() {
        try {
            if (currentKey) {
                localStorage.setItem(STORAGE_KEY, currentKey);
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (e) {
            console.warn('[ApiConfig] 无法保存到 localStorage:', e);
        }
    }

    /**
     * 更新验证按钮状态
     * @param {('idle'|'loading'|'verified'|'error')} status - 状态
     * @private
     */
    function updateVerifyButtonStatus(status) {
        if (!verifyButton) return;

        verifyButton.classList.remove('verified');
        verifyButton.disabled = false;

        switch (status) {
            case 'loading':
                verifyButton.innerHTML = '<span class="spinner"></span>';
                verifyButton.disabled = true;
                break;
            case 'verified':
                verifyButton.innerHTML = '✓ 已验证';
                verifyButton.classList.add('verified');
                break;
            case 'error':
                verifyButton.innerHTML = '✕ 无效';
                break;
            default:
                verifyButton.innerHTML = '验证';
        }
    }

    // =========================================================================
    // 公共方法
    // =========================================================================

    /**
     * 初始化 API 配置模块
     * @param {string} inputId - API Key 输入框 ID
     * @param {string} buttonId - 验证按钮 ID
     */
    function init(inputId, buttonId) {
        inputElement = document.getElementById(inputId);
        verifyButton = document.getElementById(buttonId);

        if (!inputElement) {
            console.error(`[ApiConfig] 找不到输入框元素: #${inputId}`);
            return;
        }

        // 从 localStorage 加载已保存的 Key
        if (loadFromStorage()) {
            inputElement.value = currentKey;
            // 自动验证已保存的 Key
            validateKey(currentKey).then(valid => {
                if (valid) {
                    updateVerifyButtonStatus('verified');
                }
            });
        }

        // 绑定输入事件
        inputElement.addEventListener('input', (e) => {
            currentKey = e.target.value.trim();
            isVerified = false;
            updateVerifyButtonStatus('idle');
        });

        // 绑定验证按钮事件
        if (verifyButton) {
            verifyButton.addEventListener('click', handleVerifyClick);
        }

        console.log('[ApiConfig] 初始化完成');
    }

    /**
     * 处理验证按钮点击
     * @private
     */
    async function handleVerifyClick() {
        const key = inputElement.value.trim();

        if (!key) {
            UIUtils.showWarning('请输入 API Key');
            return;
        }

        updateVerifyButtonStatus('loading');

        const valid = await validateKey(key);

        if (valid) {
            currentKey = key;
            isVerified = true;
            saveToStorage();
            updateVerifyButtonStatus('verified');
            UIUtils.showSuccess('API Key 验证成功');
        } else {
            isVerified = false;
            updateVerifyButtonStatus('error');
            UIUtils.showError('API Key 无效，请检查后重试');
        }
    }

    /**
     * 获取当前 API Key
     * @returns {string} API Key
     */
    function getKey() {
        return currentKey || inputElement?.value.trim() || '';
    }

    /**
     * 设置 API Key
     * @param {string} key - API Key
     */
    function setKey(key) {
        currentKey = key;
        if (inputElement) {
            inputElement.value = key;
        }
        saveToStorage();
    }

    /**
     * 验证 API Key 有效性
     * 通过发送一个小请求来验证 Key 是否可用
     * @param {string} key - 待验证的 API Key
     * @returns {Promise<boolean>} 是否有效
     */
    async function validateKey(key) {
        if (!key || key.length < 10) {
            return false;
        }

        try {
            // 创建一个 1x1 的测试图片
            const canvas = document.createElement('canvas');
            canvas.width = 1;
            canvas.height = 1;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 1, 1);

            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));

            const formData = new FormData();
            formData.append('image_file', blob, 'test.png');

            const response = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'x-api-key': key
                },
                body: formData
            });

            // 如果返回 401 或 403，说明 Key 无效
            if (response.status === 401 || response.status === 403) {
                return false;
            }

            // 其他状态（包括 200 或 4xx 参数错误）都说明 Key 本身是有效的
            return response.ok || response.status === 400 || response.status === 422;
        } catch (error) {
            console.error('[ApiConfig] 验证请求失败:', error);
            // 网络错误时返回 true，不阻止用户使用
            // 实际处理时会再次尝试
            return true;
        }
    }

    /**
     * 检查是否已配置并验证 API Key
     * @returns {boolean} 是否已验证
     */
    function isKeyVerified() {
        return isVerified && currentKey.length > 0;
    }

    /**
     * 检查是否已配置 API Key（不需要验证）
     * @returns {boolean} 是否已配置
     */
    function hasKey() {
        return getKey().length > 10;
    }

    /**
     * 清除 API Key
     */
    function clearKey() {
        currentKey = '';
        isVerified = false;
        if (inputElement) {
            inputElement.value = '';
        }
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
            // 忽略错误
        }
        updateVerifyButtonStatus('idle');
    }

    /**
     * 获取 API 端点
     * @returns {string} API 端点 URL
     */
    function getEndpoint() {
        return API_ENDPOINT;
    }

    // =========================================================================
    // 模块导出
    // =========================================================================

    return {
        init,
        getKey,
        setKey,
        validateKey,
        isKeyVerified,
        hasKey,
        clearKey,
        getEndpoint
    };
})();

// 如果在模块环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ApiConfig;
}
