const crypto = require('crypto');
const path = require('path');

/**
 * Generate SHA-256 hash of file buffer for duplicate detection
 */
const generateFileHash = (buffer) => {
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

/**
 * Format bytes to human-readable size
 */
const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Get file extension from filename
 */
const getExtension = (filename) => {
  return path.extname(filename).toLowerCase().slice(1);
};

/**
 * Determine resource type for Cloudinary based on mime
 */
const getCloudinaryResourceType = (mimeType) => {
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('image/')) return 'image';
  return 'raw';
};

/**
 * Generate a safe filename (remove special chars)
 */
const sanitizeFilename = (filename) => {
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
};

module.exports = { generateFileHash, formatBytes, getExtension, getCloudinaryResourceType, sanitizeFilename };
