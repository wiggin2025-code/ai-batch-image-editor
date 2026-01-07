/**
 * 应用入口 (app.js) - 初始化和协调各模块
 * @module App
 * @version 1.0.0
 */

(function () {
    'use strict';

    // DOM元素引用
    let shadowToggle, bgTransparent, bgWhite, btnProcess, btnDownloadAll;
    let progressSection, progressBar, progressStats, downloadBar;

    // 处理选项
    const options = {
        shadow: true,
        background: 'transparent'
    };

    /**
     * 初始化DOM元素引用
     */
    function initElements() {
        shadowToggle = document.getElementById('shadowToggle');
        bgTransparent = document.getElementById('bgTransparent');
        bgWhite = document.getElementById('bgWhite');
        btnProcess = document.getElementById('btnProcess');
        btnDownloadAll = document.getElementById('btnDownloadAll');
        progressSection = document.getElementById('progressSection');
        progressBar = document.getElementById('progressBar');
        progressStats = document.getElementById('progressStats');
        downloadBar = document.getElementById('downloadBar');
    }

    /**
     * 绑定设置事件
     */
    function bindSettingsEvents() {
        // 阴影开关
        shadowToggle?.addEventListener('click', () => {
            shadowToggle.classList.toggle('active');
            options.shadow = shadowToggle.classList.contains('active');
        });

        // 背景色选择
        bgTransparent?.addEventListener('click', () => {
            bgTransparent.classList.add('active');
            bgWhite?.classList.remove('active');
            options.background = 'transparent';
        });

        bgWhite?.addEventListener('click', () => {
            bgWhite.classList.add('active');
            bgTransparent?.classList.remove('active');
            options.background = 'white';
        });
    }

    /**
     * 绑定处理按钮事件
     */
    function bindProcessEvents() {
        btnProcess?.addEventListener('click', startProcessing);
        btnDownloadAll?.addEventListener('click', downloadAllFiles);
    }

    /**
     * 开始处理图片
     */
    function startProcessing() {
        const files = Uploader.getFiles();

        if (files.length === 0) {
            UIUtils.showWarning('请先选择要处理的图片');
            return;
        }

        if (!ApiConfig.hasKey()) {
            UIUtils.showWarning('请先配置 API Key');
            return;
        }

        // 清空之前的结果
        Preview.clear();
        UIUtils.setVisible(downloadBar, false);

        // 禁用上传区域
        Uploader.setDisabled(true);
        UIUtils.setButtonLoading(btnProcess, true, '处理中...');

        // 显示进度条
        UIUtils.setVisible(progressSection, true);
        updateProgress(0, files.length);

        // 预先创建所有卡片
        files.forEach(file => Preview.addCard(file));

        // 开始处理
        Processor.start(files, options, {
            onProgress: handleProgress,
            onSuccess: handleSuccess,
            onError: handleError,
            onComplete: handleComplete
        });
    }

    /**
     * 处理进度回调
     */
    function handleProgress(data) {
        updateProgress(data.current, data.total);
    }

    /**
     * 单张成功回调
     */
    function handleSuccess(data) {
        Preview.updateCard(data.file.name, 'success', data.result);
    }

    /**
     * 单张失败回调
     */
    function handleError(data) {
        Preview.updateCard(data.file.name, 'error', data.error);
    }

    /**
     * 全部完成回调
     */
    function handleComplete(data) {
        // 恢复UI状态
        Uploader.setDisabled(false);
        UIUtils.setButtonLoading(btnProcess, false);

        // 更新按钮文字
        btnProcess.innerHTML = '🚀 重新处理';

        // 显示完成消息
        if (data.cancelled) {
            UIUtils.showWarning(`处理已取消，成功 ${data.success} 张，失败 ${data.error} 张`);
        } else {
            UIUtils.showSuccess(`处理完成！成功 ${data.success} 张，失败 ${data.error} 张`);
        }

        // 显示下载按钮
        if (data.success > 0) {
            UIUtils.setVisible(downloadBar, true);
            btnDownloadAll.innerHTML = `<span class="btn-download-all__icon">📦</span> 下载全部 (${data.success} 张)`;
        }
    }

    /**
     * 更新进度显示
     */
    function updateProgress(current, total) {
        const percent = total > 0 ? (current / total * 100) : 0;
        if (progressBar) {
            progressBar.style.width = `${percent}%`;
        }
        if (progressStats) {
            progressStats.innerHTML = `<span class="progress-stats__current">${current}</span> / ${total}`;
        }
    }

    /**
     * 下载所有处理结果
     */
    function downloadAllFiles() {
        const results = Preview.getAllSuccessResults();
        if (results.length === 0) {
            UIUtils.showWarning('没有可下载的文件');
            return;
        }
        Downloader.downloadAll(results);
    }

    /**
     * 文件选择回调
     */
    function onFilesSelected(files) {
        // 启用处理按钮
        if (btnProcess) {
            btnProcess.disabled = false;
        }
    }

    /**
     * 检查网络状态
     */
    function checkNetwork() {
        if (!navigator.onLine) {
            UIUtils.showError('网络未连接，请检查网络设置');
        }

        window.addEventListener('online', () => {
            UIUtils.showSuccess('网络已连接');
        });

        window.addEventListener('offline', () => {
            UIUtils.showError('网络已断开');
        });
    }

    /**
     * 应用初始化
     */
    function init() {
        console.log('[App] 初始化中...');

        // 初始化DOM引用
        initElements();

        // 初始化各模块
        Uploader.init('uploadZone', onFilesSelected);
        ApiConfig.init('apiKeyInput', 'btnVerify');
        Preview.init('resultsSection', 'resultsGrid', 'resultsCount');

        // 绑定事件
        bindSettingsEvents();
        bindProcessEvents();

        // 检查网络
        checkNetwork();

        // 设置默认状态
        shadowToggle?.classList.add('active');
        bgTransparent?.classList.add('active');

        console.log('[App] 初始化完成');
    }

    // DOM加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
