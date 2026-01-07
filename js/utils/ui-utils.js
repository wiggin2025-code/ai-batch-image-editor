/**
 * ==========================================================================
 * UI 工具模块 (ui-utils.js)
 * ==========================================================================
 * 
 * 功能说明：
 * - Toast 消息提示
 * - Loading 状态管理
 * - DOM 操作辅助
 * - 动画效果
 * 
 * @module UIUtils
 * @version 1.0.0
 */

const UIUtils = (function () {
    'use strict';

    // =========================================================================
    // Toast 消息提示
    // =========================================================================

    /**
     * Toast 容器元素
     * @type {HTMLElement|null}
     */
    let toastContainer = null;

    /**
     * 初始化 Toast 容器
     * @private
     */
    function initToastContainer() {
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }
    }

    /**
     * 显示 Toast 消息
     * @param {string} message - 消息内容
     * @param {('success'|'error'|'warning'|'info')} type - 消息类型
     * @param {number} duration - 显示时长（毫秒），默认 3000
     */
    function showToast(message, type = 'info', duration = 3000) {
        initToastContainer();

        // 创建 Toast 元素
        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;

        // 根据类型设置图标
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };

        toast.innerHTML = `
            <span class="toast__icon">${icons[type] || icons.info}</span>
            <span class="toast__message">${escapeHtml(message)}</span>
        `;

        toastContainer.appendChild(toast);

        // 自动移除
        setTimeout(() => {
            toast.style.animation = 'slideIn 0.3s ease reverse';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, duration);
    }

    /**
     * 显示成功消息
     * @param {string} message - 消息内容
     */
    function showSuccess(message) {
        showToast(message, 'success');
    }

    /**
     * 显示错误消息
     * @param {string} message - 消息内容
     */
    function showError(message) {
        showToast(message, 'error', 5000);
    }

    /**
     * 显示警告消息
     * @param {string} message - 消息内容
     */
    function showWarning(message) {
        showToast(message, 'warning', 4000);
    }

    // =========================================================================
    // Loading 状态管理
    // =========================================================================

    /**
     * 设置按钮加载状态
     * @param {HTMLElement} button - 按钮元素
     * @param {boolean} loading - 是否加载中
     * @param {string} loadingText - 加载时的文字
     */
    function setButtonLoading(button, loading, loadingText = '处理中...') {
        if (!button) return;

        if (loading) {
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = `<span class="spinner"></span> ${loadingText}`;
            button.disabled = true;
        } else {
            button.innerHTML = button.dataset.originalText || button.innerHTML;
            button.disabled = false;
        }
    }

    // =========================================================================
    // DOM 操作辅助
    // =========================================================================

    /**
     * 安全获取 DOM 元素
     * @param {string} selector - CSS 选择器
     * @returns {HTMLElement|null} DOM 元素
     */
    function $(selector) {
        return document.querySelector(selector);
    }

    /**
     * 获取多个 DOM 元素
     * @param {string} selector - CSS 选择器
     * @returns {NodeList} DOM 元素列表
     */
    function $$(selector) {
        return document.querySelectorAll(selector);
    }

    /**
     * 创建 DOM 元素
     * @param {string} tag - 标签名
     * @param {Object} attrs - 属性对象
     * @param {string|HTMLElement|HTMLElement[]} children - 子元素
     * @returns {HTMLElement} 创建的元素
     */
    function createElement(tag, attrs = {}, children = null) {
        const element = document.createElement(tag);

        // 设置属性
        Object.entries(attrs).forEach(([key, value]) => {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'style' && typeof value === 'object') {
                Object.assign(element.style, value);
            } else if (key.startsWith('on') && typeof value === 'function') {
                element.addEventListener(key.substring(2).toLowerCase(), value);
            } else if (key === 'dataset' && typeof value === 'object') {
                Object.assign(element.dataset, value);
            } else {
                element.setAttribute(key, value);
            }
        });

        // 添加子元素
        if (children) {
            if (typeof children === 'string') {
                element.innerHTML = children;
            } else if (Array.isArray(children)) {
                children.forEach(child => element.appendChild(child));
            } else if (children instanceof HTMLElement) {
                element.appendChild(children);
            }
        }

        return element;
    }

    /**
     * 添加/移除 CSS 类
     * @param {HTMLElement} element - DOM 元素
     * @param {string} className - 类名
     * @param {boolean} add - true 添加，false 移除
     */
    function toggleClass(element, className, add) {
        if (!element) return;

        if (add) {
            element.classList.add(className);
        } else {
            element.classList.remove(className);
        }
    }

    /**
     * 显示/隐藏元素
     * @param {HTMLElement} element - DOM 元素
     * @param {boolean} visible - 是否可见
     */
    function setVisible(element, visible) {
        toggleClass(element, 'visible', visible);
    }

    // =========================================================================
    // 安全处理
    // =========================================================================

    /**
     * HTML 转义，防止 XSS
     * @param {string} text - 原始文本
     * @returns {string} 转义后的文本
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // =========================================================================
    // 动画效果
    // =========================================================================

    /**
     * 淡入动画
     * @param {HTMLElement} element - DOM 元素
     * @param {number} duration - 动画时长（毫秒）
     */
    function fadeIn(element, duration = 300) {
        if (!element) return;

        element.style.opacity = '0';
        element.style.display = 'block';
        element.style.transition = `opacity ${duration}ms ease`;

        requestAnimationFrame(() => {
            element.style.opacity = '1';
        });
    }

    /**
     * 淡出动画
     * @param {HTMLElement} element - DOM 元素
     * @param {number} duration - 动画时长（毫秒）
     */
    function fadeOut(element, duration = 300) {
        if (!element) return;

        element.style.transition = `opacity ${duration}ms ease`;
        element.style.opacity = '0';

        setTimeout(() => {
            element.style.display = 'none';
        }, duration);
    }

    // =========================================================================
    // 确认对话框
    // =========================================================================

    /**
     * 显示确认对话框
     * @param {string} message - 确认消息
     * @returns {Promise<boolean>} 用户确认结果
     */
    function confirm(message) {
        return new Promise((resolve) => {
            resolve(window.confirm(message));
        });
    }

    // =========================================================================
    // 模块导出
    // =========================================================================

    return {
        // Toast
        showToast,
        showSuccess,
        showError,
        showWarning,

        // Loading
        setButtonLoading,

        // DOM
        $,
        $$,
        createElement,
        toggleClass,
        setVisible,

        // 安全
        escapeHtml,

        // 动画
        fadeIn,
        fadeOut,

        // 对话框
        confirm
    };
})();

// 如果在模块环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIUtils;
}
