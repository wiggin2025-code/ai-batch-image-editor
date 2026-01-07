/**
 * ==========================================================================
 * 上传模块 (uploader.js)
 * ==========================================================================
 * 
 * 功能说明：
 * - 拖拽上传区域管理
 * - 多选文件支持
 * - 文件格式校验（JPG/PNG/WebP）
 * - 单次上限 50 张限制
 * - 文件预览生成
 * 
 * @module Uploader
 * @version 1.0.0
 * @requires FileUtils
 * @requires UIUtils
 */

const Uploader = (function () {
    'use strict';

    // =========================================================================
    // 私有变量
    // =========================================================================

    /**
     * 上传区域元素
     * @type {HTMLElement|null}
     */
    let dropZone = null;

    /**
     * 文件输入元素
     * @type {HTMLInputElement|null}
     */
    let fileInput = null;

    /**
     * 已选择的文件列表
     * @type {File[]}
     */
    let selectedFiles = [];

    /**
     * 文件选择回调函数
     * @type {Function|null}
     */
    let onFilesSelectedCallback = null;

    // =========================================================================
    // 私有方法
    // =========================================================================

    /**
     * 处理拖拽进入事件
     * @param {DragEvent} e - 拖拽事件
     * @private
     */
    function handleDragEnter(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
    }

    /**
     * 处理拖拽悬停事件
     * @param {DragEvent} e - 拖拽事件
     * @private
     */
    function handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
    }

    /**
     * 处理拖拽离开事件
     * @param {DragEvent} e - 拖拽事件
     * @private
     */
    function handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');
    }

    /**
     * 处理文件放置事件
     * @param {DragEvent} e - 拖拽事件
     * @private
     */
    function handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');

        const files = e.dataTransfer.files;
        if (files.length > 0) {
            processFiles(files);
        }
    }

    /**
     * 处理点击上传事件
     * @private
     */
    function handleClick() {
        fileInput.click();
    }

    /**
     * 处理文件选择事件
     * @param {Event} e - 事件对象
     * @private
     */
    function handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            processFiles(files);
        }
        // 重置 input，允许重复选择同一文件
        e.target.value = '';
    }

    /**
     * 处理文件列表
     * @param {FileList} files - 文件列表
     * @private
     */
    function processFiles(files) {
        // 验证文件
        const { validFiles, errors } = FileUtils.validateFiles(files);

        // 显示错误信息
        if (errors.length > 0) {
            errors.slice(0, 3).forEach(error => {
                UIUtils.showWarning(error);
            });

            if (errors.length > 3) {
                UIUtils.showWarning(`还有 ${errors.length - 3} 个错误...`);
            }
        }

        // 更新已选文件列表
        if (validFiles.length > 0) {
            selectedFiles = validFiles;
            updateDropZoneDisplay();

            // 触发回调
            if (onFilesSelectedCallback) {
                onFilesSelectedCallback(selectedFiles);
            }

            UIUtils.showSuccess(`已选择 ${validFiles.length} 张图片`);
        }
    }

    /**
     * 更新上传区域显示
     * @private
     */
    function updateDropZoneDisplay() {
        // 移除之前的选中提示
        const existingInfo = dropZone.querySelector('.upload-zone__selected');
        if (existingInfo) {
            existingInfo.remove();
        }

        // 添加新的选中提示
        if (selectedFiles.length > 0) {
            const info = document.createElement('div');
            info.className = 'upload-zone__selected';
            info.innerHTML = `
                📁 已选择 <strong>${selectedFiles.length}</strong> 张图片
                <span style="margin-left: 8px; opacity: 0.7;">点击重新选择</span>
            `;
            dropZone.appendChild(info);
        }
    }

    // =========================================================================
    // 公共方法
    // =========================================================================

    /**
     * 初始化上传器
     * @param {string} dropZoneId - 上传区域元素 ID
     * @param {Function} onFilesSelected - 文件选择回调
     */
    function init(dropZoneId, onFilesSelected) {
        dropZone = document.getElementById(dropZoneId);

        if (!dropZone) {
            console.error(`[Uploader] 找不到上传区域元素: #${dropZoneId}`);
            return;
        }

        // 保存回调
        onFilesSelectedCallback = onFilesSelected;

        // 创建隐藏的文件输入框
        fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.multiple = true;
        fileInput.accept = FileUtils.SUPPORTED_EXTENSIONS.join(',');
        fileInput.style.display = 'none';
        document.body.appendChild(fileInput);

        // 绑定事件
        dropZone.addEventListener('dragenter', handleDragEnter);
        dropZone.addEventListener('dragover', handleDragOver);
        dropZone.addEventListener('dragleave', handleDragLeave);
        dropZone.addEventListener('drop', handleDrop);
        dropZone.addEventListener('click', handleClick);
        fileInput.addEventListener('change', handleFileSelect);

        console.log('[Uploader] 初始化完成');
    }

    /**
     * 获取已选择的文件列表
     * @returns {File[]} 文件列表
     */
    function getFiles() {
        return [...selectedFiles];
    }

    /**
     * 获取文件数量
     * @returns {number} 文件数量
     */
    function getFileCount() {
        return selectedFiles.length;
    }

    /**
     * 清空已选择的文件
     */
    function clear() {
        selectedFiles = [];
        updateDropZoneDisplay();
        console.log('[Uploader] 已清空文件列表');
    }

    /**
     * 禁用上传区域
     * @param {boolean} disabled - 是否禁用
     */
    function setDisabled(disabled) {
        if (dropZone) {
            dropZone.style.pointerEvents = disabled ? 'none' : 'auto';
            dropZone.style.opacity = disabled ? '0.5' : '1';
        }
    }

    /**
     * 销毁上传器，清理事件监听
     */
    function destroy() {
        if (dropZone) {
            dropZone.removeEventListener('dragenter', handleDragEnter);
            dropZone.removeEventListener('dragover', handleDragOver);
            dropZone.removeEventListener('dragleave', handleDragLeave);
            dropZone.removeEventListener('drop', handleDrop);
            dropZone.removeEventListener('click', handleClick);
        }

        if (fileInput) {
            fileInput.removeEventListener('change', handleFileSelect);
            fileInput.remove();
        }

        selectedFiles = [];
        console.log('[Uploader] 已销毁');
    }

    // =========================================================================
    // 模块导出
    // =========================================================================

    return {
        init,
        getFiles,
        getFileCount,
        clear,
        setDisabled,
        destroy
    };
})();

// 如果在模块环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Uploader;
}
