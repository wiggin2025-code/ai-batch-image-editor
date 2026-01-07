/**
 * ==========================================================================
 * 文件工具模块 (file-utils.js)
 * ==========================================================================
 * 
 * 功能说明：
 * - 文件格式验证
 * - 文件大小检查
 * - 文件名处理
 * - 时间戳生成
 * 
 * @module FileUtils
 * @version 1.0.0
 */

const FileUtils = (function() {
    'use strict';

    // =========================================================================
    // 常量定义
    // =========================================================================
    
    /**
     * 支持的图片格式列表
     * @constant {string[]}
     */
    const SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp'];
    
    /**
     * 支持的文件扩展名
     * @constant {string[]}
     */
    const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
    
    /**
     * 最大文件大小（10MB）
     * @constant {number}
     */
    const MAX_FILE_SIZE = 10 * 1024 * 1024;
    
    /**
     * 单次上传最大文件数量
     * @constant {number}
     */
    const MAX_FILE_COUNT = 50;

    // =========================================================================
    // 公共方法
    // =========================================================================

    /**
     * 验证文件格式是否支持
     * @param {File} file - 待验证的文件对象
     * @returns {boolean} 是否为支持的格式
     */
    function isValidFormat(file) {
        if (!file || !file.type) {
            return false;
        }
        return SUPPORTED_FORMATS.includes(file.type.toLowerCase());
    }

    /**
     * 验证文件大小是否在限制内
     * @param {File} file - 待验证的文件对象
     * @returns {boolean} 是否在大小限制内
     */
    function isValidSize(file) {
        if (!file || typeof file.size !== 'number') {
            return false;
        }
        return file.size <= MAX_FILE_SIZE;
    }

    /**
     * 验证文件是否有效（格式+大小）
     * @param {File} file - 待验证的文件对象
     * @returns {{valid: boolean, error: string|null}} 验证结果
     */
    function validateFile(file) {
        if (!isValidFormat(file)) {
            return {
                valid: false,
                error: `不支持的文件格式: ${file.name}，仅支持 JPG/PNG/WebP`
            };
        }
        
        if (!isValidSize(file)) {
            return {
                valid: false,
                error: `文件过大: ${file.name}，最大支持 10MB`
            };
        }
        
        return { valid: true, error: null };
    }

    /**
     * 批量验证文件列表
     * @param {FileList|File[]} files - 文件列表
     * @returns {{validFiles: File[], errors: string[]}} 验证结果
     */
    function validateFiles(files) {
        const validFiles = [];
        const errors = [];
        
        // 检查文件数量
        if (files.length > MAX_FILE_COUNT) {
            errors.push(`一次最多上传 ${MAX_FILE_COUNT} 张图片，当前选择了 ${files.length} 张`);
        }
        
        // 逐个验证文件
        const filesToCheck = Array.from(files).slice(0, MAX_FILE_COUNT);
        
        for (const file of filesToCheck) {
            const result = validateFile(file);
            if (result.valid) {
                validFiles.push(file);
            } else {
                errors.push(result.error);
            }
        }
        
        return { validFiles, errors };
    }

    /**
     * 生成带时间戳的文件名
     * @param {string} prefix - 文件名前缀
     * @param {string} extension - 文件扩展名（包含.）
     * @returns {string} 生成的文件名
     */
    function generateTimestampFilename(prefix = 'processed', extension = '.zip') {
        const now = new Date();
        const timestamp = now.getFullYear().toString() +
            String(now.getMonth() + 1).padStart(2, '0') +
            String(now.getDate()).padStart(2, '0') +
            '_' +
            String(now.getHours()).padStart(2, '0') +
            String(now.getMinutes()).padStart(2, '0') +
            String(now.getSeconds()).padStart(2, '0');
        
        return `${prefix}_${timestamp}${extension}`;
    }

    /**
     * 获取文件扩展名
     * @param {string} filename - 文件名
     * @returns {string} 扩展名（包含.）
     */
    function getFileExtension(filename) {
        if (!filename || typeof filename !== 'string') {
            return '';
        }
        const lastDot = filename.lastIndexOf('.');
        return lastDot > 0 ? filename.substring(lastDot).toLowerCase() : '';
    }

    /**
     * 获取不带扩展名的文件名
     * @param {string} filename - 完整文件名
     * @returns {string} 不带扩展名的文件名
     */
    function getBasename(filename) {
        if (!filename || typeof filename !== 'string') {
            return '';
        }
        const lastDot = filename.lastIndexOf('.');
        return lastDot > 0 ? filename.substring(0, lastDot) : filename;
    }

    /**
     * 格式化文件大小为可读字符串
     * @param {number} bytes - 字节数
     * @returns {string} 格式化后的大小字符串
     */
    function formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const units = ['B', 'KB', 'MB', 'GB'];
        const k = 1024;
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
    }

    /**
     * 将 File 对象转换为 Base64 字符串
     * @param {File} file - 文件对象
     * @returns {Promise<string>} Base64 字符串
     */
    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('文件读取失败'));
            reader.readAsDataURL(file);
        });
    }

    /**
     * 将 Blob 对象转换为 File 对象
     * @param {Blob} blob - Blob 对象
     * @param {string} filename - 文件名
     * @returns {File} File 对象
     */
    function blobToFile(blob, filename) {
        return new File([blob], filename, { type: blob.type });
    }

    // =========================================================================
    // 模块导出
    // =========================================================================
    
    return {
        // 常量
        SUPPORTED_FORMATS,
        SUPPORTED_EXTENSIONS,
        MAX_FILE_SIZE,
        MAX_FILE_COUNT,
        
        // 方法
        isValidFormat,
        isValidSize,
        validateFile,
        validateFiles,
        generateTimestampFilename,
        getFileExtension,
        getBasename,
        formatFileSize,
        fileToBase64,
        blobToFile
    };
})();

// 如果在模块环境中，导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FileUtils;
}
