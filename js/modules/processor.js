/**
 * ==========================================================================
 * 图像处理模块 (processor.js)
 * ==========================================================================
 * 
 * 功能说明：
 * - 任务队列管理
 * - 调用 Photoroom API 进行图像处理
 * - 进度回调通知
 * - 异常处理（失败继续处理下一张）
 * - 支持取消处理
 * 
 * @module Processor
 * @version 1.0.0
 * @requires ApiConfig
 * @requires UIUtils
 */

const Processor = (function () {
    'use strict';

    // =========================================================================
    // 常量定义
    // =========================================================================

    /**
     * 并发处理数量
     * @constant {number}
     */
    const CONCURRENT_LIMIT = 3;

    /**
     * 单个请求超时时间（毫秒）
     * @constant {number}
     */
    const REQUEST_TIMEOUT = 60000;

    // =========================================================================
    // 私有变量
    // =========================================================================

    /**
     * 是否正在处理中
     * @type {boolean}
     */
    let isProcessing = false;

    /**
     * 是否已取消
     * @type {boolean}
     */
    let isCancelled = false;

    /**
     * 已处理的文件数量
     * @type {number}
     */
    let processedCount = 0;

    /**
     * 总文件数量
     * @type {number}
     */
    let totalCount = 0;

    /**
     * 处理结果列表
     * @type {Array<{file: File, result: Blob|null, status: string, error: string|null}>}
     */
    let results = [];

    // =========================================================================
    // 私有方法
    // =========================================================================

    /**
     * 创建带超时的 fetch 请求
     * @param {string} url - 请求 URL
     * @param {Object} options - fetch 选项
     * @param {number} timeout - 超时时间（毫秒）
     * @returns {Promise<Response>}
     * @private
     */
    function fetchWithTimeout(url, options, timeout = REQUEST_TIMEOUT) {
        return new Promise((resolve, reject) => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => {
                controller.abort();
                reject(new Error('请求超时'));
            }, timeout);

            fetch(url, { ...options, signal: controller.signal })
                .then(response => {
                    clearTimeout(timeoutId);
                    resolve(response);
                })
                .catch(error => {
                    clearTimeout(timeoutId);
                    reject(error);
                });
        });
    }

    /**
     * 处理单张图片
     * @param {File} file - 图片文件
     * @param {Object} options - 处理选项
     * @returns {Promise<{result: Blob|null, error: string|null}>}
     * @private
     */
    async function processImage(file, options) {
        const apiKey = ApiConfig.getKey();
        const endpoint = ApiConfig.getEndpoint();

        if (!apiKey) {
            return { result: null, error: '未配置 API Key' };
        }

        try {
            // 构建 FormData
            const formData = new FormData();
            formData.append('image_file', file);

            // 设置输出格式
            if (options.background === 'white') {
                formData.append('format', 'jpg');
                formData.append('bg_color', '#FFFFFF');
            } else {
                formData.append('format', 'png');
            }

            // 设置阴影选项
            if (options.shadow) {
                formData.append('shadow', 'ai_natural');
            }

            // 发送请求
            const response = await fetchWithTimeout(endpoint, {
                method: 'POST',
                headers: {
                    'x-api-key': apiKey
                },
                body: formData
            });

            // 处理响应
            if (!response.ok) {
                const errorText = await response.text();
                let errorMessage = `API 错误: ${response.status}`;

                try {
                    const errorJson = JSON.parse(errorText);
                    errorMessage = errorJson.message || errorJson.error || errorMessage;
                } catch (e) {
                    // 使用默认错误信息
                }

                return { result: null, error: errorMessage };
            }

            // 获取处理后的图片
            const blob = await response.blob();
            return { result: blob, error: null };

        } catch (error) {
            console.error('[Processor] 处理图片失败:', file.name, error);

            if (error.name === 'AbortError') {
                return { result: null, error: '请求超时' };
            }

            return { result: null, error: error.message || '处理失败' };
        }
    }

    /**
     * 处理任务队列（并发控制）
     * @param {File[]} files - 文件列表
     * @param {Object} options - 处理选项
     * @param {Object} callbacks - 回调函数
     * @private
     */
    async function processQueue(files, options, callbacks) {
        const { onProgress, onSuccess, onError, onComplete } = callbacks;

        // 初始化状态
        isProcessing = true;
        isCancelled = false;
        processedCount = 0;
        totalCount = files.length;
        results = [];

        // 创建任务队列
        const queue = [...files];
        const activePromises = [];

        /**
         * 处理下一个任务
         */
        async function processNext() {
            if (isCancelled || queue.length === 0) {
                return;
            }

            const file = queue.shift();
            const index = totalCount - queue.length - activePromises.length;

            try {
                // 通知进度
                onProgress && onProgress({
                    current: processedCount,
                    total: totalCount,
                    file: file,
                    status: 'processing'
                });

                // 处理图片
                const { result, error } = await processImage(file, options);

                processedCount++;

                if (error) {
                    // 处理失败
                    results.push({
                        file,
                        result: null,
                        status: 'error',
                        error
                    });

                    onError && onError({
                        file,
                        error,
                        current: processedCount,
                        total: totalCount
                    });
                } else {
                    // 处理成功
                    results.push({
                        file,
                        result,
                        status: 'success',
                        error: null
                    });

                    onSuccess && onSuccess({
                        file,
                        result,
                        current: processedCount,
                        total: totalCount
                    });
                }

                // 更新进度
                onProgress && onProgress({
                    current: processedCount,
                    total: totalCount,
                    file: file,
                    status: error ? 'error' : 'success'
                });

            } catch (err) {
                // 意外错误
                processedCount++;
                results.push({
                    file,
                    result: null,
                    status: 'error',
                    error: err.message
                });

                onError && onError({
                    file,
                    error: err.message,
                    current: processedCount,
                    total: totalCount
                });
            }
        }

        /**
         * 并发执行任务
         */
        async function runConcurrent() {
            while (queue.length > 0 && !isCancelled) {
                // 填充并发槽位
                while (activePromises.length < CONCURRENT_LIMIT && queue.length > 0 && !isCancelled) {
                    const promise = processNext();
                    activePromises.push(promise);
                    promise.then(() => {
                        const idx = activePromises.indexOf(promise);
                        if (idx > -1) {
                            activePromises.splice(idx, 1);
                        }
                    });
                }

                // 等待一个任务完成
                if (activePromises.length > 0) {
                    await Promise.race(activePromises);
                }
            }

            // 等待所有剩余任务完成
            await Promise.all(activePromises);
        }

        // 开始处理
        await runConcurrent();

        // 处理完成
        isProcessing = false;

        const successCount = results.filter(r => r.status === 'success').length;
        const errorCount = results.filter(r => r.status === 'error').length;

        onComplete && onComplete({
            total: totalCount,
            success: successCount,
            error: errorCount,
            results: results,
            cancelled: isCancelled
        });
    }

    // =========================================================================
    // 公共方法
    // =========================================================================

    /**
     * 开始处理图片队列
     * @param {File[]} files - 待处理的文件列表
     * @param {Object} options - 处理选项
     * @param {boolean} options.shadow - 是否添加阴影
     * @param {('transparent'|'white')} options.background - 背景颜色
     * @param {Object} callbacks - 回调函数集合
     * @param {Function} callbacks.onProgress - 进度回调
     * @param {Function} callbacks.onSuccess - 单张成功回调
     * @param {Function} callbacks.onError - 单张失败回调
     * @param {Function} callbacks.onComplete - 全部完成回调
     */
    function start(files, options, callbacks) {
        if (isProcessing) {
            UIUtils.showWarning('正在处理中，请稍候...');
            return;
        }

        if (!files || files.length === 0) {
            UIUtils.showWarning('请先选择要处理的图片');
            return;
        }

        if (!ApiConfig.hasKey()) {
            UIUtils.showWarning('请先配置 API Key');
            return;
        }

        console.log('[Processor] 开始处理任务队列:', files.length, '张图片');
        processQueue(files, options, callbacks);
    }

    /**
     * 取消当前处理
     */
    function cancel() {
        if (isProcessing) {
            isCancelled = true;
            console.log('[Processor] 取消处理');
            UIUtils.showWarning('正在取消处理...');
        }
    }

    /**
     * 检查是否正在处理
     * @returns {boolean} 是否正在处理
     */
    function isRunning() {
        return isProcessing;
    }

    /**
     * 获取处理进度
     * @returns {{current: number, total: number}} 进度信息
     */
    function getProgress() {
        return {
            current: processedCount,
            total: totalCount
        };
    }

    /**
     * 获取处理结果
     * @returns {Array} 结果列表
     */
    function getResults() {
        return [...results];
    }

    /**
     * 获取成功处理的结果
     * @returns {Array} 成功结果列表
     */
    function getSuccessResults() {
        return results.filter(r => r.status === 'success');
    }

    /**
     * 清空处理结果
     */
    function clearResults() {
        results = [];
        processedCount = 0;
        totalCount = 0;
    }

    // =========================================================================
    // 模块导出
    // =========================================================================

    return {
        start,
        cancel,
        isRunning,
        getProgress,
        getResults,
        getSuccessResults,
        clearResults
    };
})();

// 如果在模块环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Processor;
}
