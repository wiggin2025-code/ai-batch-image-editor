/**
 * 下载模块 (downloader.js) - 单张下载与批量ZIP打包
 * @module Downloader
 * @version 1.0.0
 */

const Downloader = (function () {
    'use strict';

    /**
     * 下载单张图片
     * @param {Blob} blob - 图片Blob
     * @param {string} filename - 文件名
     */
    function downloadSingle(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 100);
    }

    /**
     * 批量下载为ZIP文件
     * @param {Array<{blob: Blob, filename: string}>} files - 文件列表
     * @returns {Promise<void>}
     */
    async function downloadAll(files) {
        if (!files || files.length === 0) {
            UIUtils.showWarning('没有可下载的文件');
            return;
        }

        // 检查JSZip是否可用
        if (typeof JSZip === 'undefined') {
            UIUtils.showError('ZIP功能不可用，请刷新页面重试');
            return;
        }

        UIUtils.showSuccess('正在打包文件...');

        try {
            const zip = new JSZip();
            const folder = zip.folder('processed_images');

            // 添加文件到ZIP
            for (const file of files) {
                const baseName = FileUtils.getBasename(file.filename);
                const ext = file.blob.type === 'image/jpeg' ? '.jpg' : '.png';
                const newName = `${baseName}_processed${ext}`;
                folder.file(newName, file.blob);
            }

            // 生成ZIP
            const zipBlob = await zip.generateAsync({
                type: 'blob',
                compression: 'DEFLATE',
                compressionOptions: { level: 6 }
            });

            // 下载ZIP
            const zipName = FileUtils.generateTimestampFilename('batch_processed', '.zip');
            downloadSingle(zipBlob, zipName);

            UIUtils.showSuccess(`已下载: ${zipName}`);
        } catch (error) {
            console.error('[Downloader] ZIP打包失败:', error);
            UIUtils.showError('打包失败，请重试');
        }
    }

    return {
        downloadSingle,
        downloadAll
    };
})();
