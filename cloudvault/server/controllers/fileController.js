const File = require('../models/File');
const User = require('../models/User');
const Folder = require('../models/Folder');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const aiService = require('../ai-services/aiService');
const { generateFileHash } = require('../utils/fileUtils');
const crypto = require('crypto');
const path = require('path');

// Determine file type from mime
const getFileType = (mimeType) => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType.startsWith('text/') || mimeType.includes('document') || mimeType.includes('spreadsheet'))
    return 'document';
  return 'other';
};

// @desc    Upload file(s)
// @route   POST /api/files/upload
const uploadFiles = async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'No files provided' });
  }

  const { folderId, tags } = req.body;
  const userId = req.user._id;
  const uploadedFiles = [];
  const errors = [];

  for (const file of req.files) {
    try {
      const fileHash = generateFileHash(file.buffer);
      const fileType = getFileType(file.mimetype);

      // Check storage limit
      const user = await User.findById(userId);
      if (user.storageUsed + file.size > user.storageLimit) {
        errors.push({ file: file.originalname, error: 'Storage limit exceeded' });
        continue;
      }

      // Check for duplicate
      const duplicate = await File.findOne({ owner: userId, fileHash, isTrashed: false });

      // Upload to Cloudinary
      const resourceType = fileType === 'video' ? 'video' : fileType === 'image' ? 'image' : 'raw';
      const cloudResult = await uploadToCloudinary(file.buffer, {
        resource_type: resourceType,
        public_id: `${userId}/${Date.now()}_${path.parse(file.originalname).name}`,
        tags: [`user_${userId}`, fileType],
      });

      // Parse user tags
      const userTags = tags ? (Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim())) : [];

      // Create file record
      const newFile = await File.create({
        name: file.originalname,
        originalName: file.originalname,
        owner: userId,
        folder: folderId || null,
        cloudinaryId: cloudResult.public_id,
        cloudinaryUrl: cloudResult.url,
        secureUrl: cloudResult.secure_url,
        thumbnailUrl: cloudResult.eager?.[0]?.secure_url || null,
        fileType,
        mimeType: file.mimetype,
        size: file.size,
        dimensions:
          cloudResult.width && cloudResult.height
            ? { width: cloudResult.width, height: cloudResult.height }
            : undefined,
        duration: cloudResult.duration || null,
        tags: userTags,
        fileHash,
        processingStatus: 'pending',
      });

      // Update user storage
      await User.findByIdAndUpdate(userId, { $inc: { storageUsed: file.size } });

      uploadedFiles.push(newFile);

      // Async AI processing
      processFileAI(newFile._id, file.buffer, fileType, file.mimetype, userId).catch((err) =>
        console.error(`AI processing failed for ${newFile._id}:`, err.message)
      );

      if (duplicate) {
        newFile._doc.duplicateOf = duplicate._id;
      }
    } catch (err) {
      console.error(`Upload error for ${file.originalname}:`, err.message);
      errors.push({ file: file.originalname, error: err.message });
    }
  }

  res.status(201).json({
    success: true,
    message: `${uploadedFiles.length} file(s) uploaded successfully`,
    data: uploadedFiles,
    errors,
  });
};

// Background AI processing
const processFileAI = async (fileId, buffer, fileType, mimeType, userId) => {
  try {
    await File.findByIdAndUpdate(fileId, { processingStatus: 'processing' });

    const file = await File.findById(fileId);
    const updates = {};

    // OCR for images and PDFs
    if (fileType === 'image' || fileType === 'pdf') {
      try {
        const ocrText = await aiService.extractText(buffer, mimeType);
        if (ocrText) updates.ocrText = ocrText.slice(0, 10000);
      } catch (e) {
        console.error('OCR failed:', e.message);
      }
    }

    // AI auto-tagging for images
    if (fileType === 'image') {
      try {
        const tags = await aiService.generateImageTags(file.secureUrl);
        if (tags?.length) updates.aiTags = tags;
      } catch (e) {
        console.error('Auto-tagging failed:', e.message);
      }
    }

    // Generate embedding for semantic search
    try {
      const textToEmbed = [
        file.originalName,
        updates.ocrText || '',
        (updates.aiTags || []).join(' '),
        file.tags?.join(' ') || '',
      ]
        .filter(Boolean)
        .join(' ')
        .slice(0, 8000);

      if (textToEmbed.trim()) {
        const embeddingId = await aiService.generateAndStoreEmbedding(fileId.toString(), textToEmbed, {
          userId: userId.toString(),
          fileType,
          fileName: file.originalName,
        });
        if (embeddingId) updates.embeddingId = embeddingId;
      }
    } catch (e) {
      console.error('Embedding failed:', e.message);
    }

    updates.processingStatus = 'completed';
    await File.findByIdAndUpdate(fileId, updates);
  } catch (err) {
    await File.findByIdAndUpdate(fileId, { processingStatus: 'failed', processingError: err.message });
  }
};

// @desc    Get all files (with filters)
// @route   GET /api/files
const getFiles = async (req, res) => {
  const {
    page = 1,
    limit = 20,
    fileType,
    folderId,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    starred,
    trashed,
  } = req.query;

  const query = { owner: req.user._id, isTrashed: trashed === 'true' };

  if (fileType && fileType !== 'all') query.fileType = fileType;
  if (folderId === 'root') query.folder = null;
  else if (folderId) query.folder = folderId;
  if (starred === 'true') query.isStarred = true;

  if (search) {
    query.$text = { $search: search };
  }

  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };
  const skip = (Number(page) - 1) * Number(limit);

  const [files, total] = await Promise.all([
    File.find(query).sort(sort).skip(skip).limit(Number(limit)).populate('folder', 'name'),
    File.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: files,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  });
};

// @desc    Get single file
// @route   GET /api/files/:id
const getFile = async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id }).populate('folder', 'name');
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  await File.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });
  res.json({ success: true, data: file });
};

// @desc    Rename file
// @route   PUT /api/files/:id/rename
const renameFile = async (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ success: false, message: 'Name is required' });

  const file = await File.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { name: name.trim() },
    { new: true }
  );
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  res.json({ success: true, message: 'File renamed', data: file });
};

// @desc    Move file to folder
// @route   PUT /api/files/:id/move
const moveFile = async (req, res) => {
  const { folderId } = req.body;

  if (folderId) {
    const folder = await Folder.findOne({ _id: folderId, owner: req.user._id });
    if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });
  }

  const file = await File.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { folder: folderId || null },
    { new: true }
  );
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  res.json({ success: true, message: 'File moved', data: file });
};

// @desc    Star/unstar file
// @route   PUT /api/files/:id/star
const starFile = async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  file.isStarred = !file.isStarred;
  await file.save();
  res.json({ success: true, message: file.isStarred ? 'File starred' : 'File unstarred', data: file });
};

// @desc    Trash/restore file
// @route   PUT /api/files/:id/trash
const trashFile = async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  file.isTrashed = !file.isTrashed;
  file.trashedAt = file.isTrashed ? new Date() : null;
  await file.save();
  res.json({ success: true, message: file.isTrashed ? 'Moved to trash' : 'Restored from trash', data: file });
};

// @desc    Permanently delete file
// @route   DELETE /api/files/:id
const deleteFile = async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  await deleteFromCloudinary(file.cloudinaryId, file.fileType === 'video' ? 'video' : 'auto');
  await User.findByIdAndUpdate(req.user._id, { $inc: { storageUsed: -file.size } });
  await File.deleteOne({ _id: file._id });

  res.json({ success: true, message: 'File permanently deleted' });
};

// @desc    Update file tags
// @route   PUT /api/files/:id/tags
const updateTags = async (req, res) => {
  const { tags } = req.body;
  if (!Array.isArray(tags)) return res.status(400).json({ success: false, message: 'Tags must be an array' });

  const file = await File.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { tags: tags.map((t) => t.toLowerCase().trim()) },
    { new: true }
  );
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  res.json({ success: true, data: file });
};

// @desc    Generate share link
// @route   POST /api/files/:id/share
const shareFile = async (req, res) => {
  const { expiresIn } = req.body; // hours

  const file = await File.findOne({ _id: req.params.id, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  const shareToken = crypto.randomBytes(32).toString('hex');
  file.shareToken = shareToken;
  file.isPublic = true;
  file.shareExpires = expiresIn ? new Date(Date.now() + expiresIn * 3600000) : null;
  await file.save();

  const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/share/${shareToken}`;
  res.json({ success: true, data: { shareUrl, shareToken, expiresAt: file.shareExpires } });
};

// @desc    Revoke share link
// @route   DELETE /api/files/:id/share
const revokeShare = async (req, res) => {
  const file = await File.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { shareToken: null, isPublic: false, shareExpires: null },
    { new: true }
  );
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });
  res.json({ success: true, message: 'Share link revoked' });
};

// @desc    Bulk delete
// @route   DELETE /api/files/bulk
const bulkDelete = async (req, res) => {
  const { fileIds } = req.body;
  if (!Array.isArray(fileIds) || fileIds.length === 0) {
    return res.status(400).json({ success: false, message: 'File IDs array required' });
  }

  const files = await File.find({ _id: { $in: fileIds }, owner: req.user._id });
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  await Promise.all(files.map((f) => deleteFromCloudinary(f.cloudinaryId)));
  await File.deleteMany({ _id: { $in: fileIds }, owner: req.user._id });
  await User.findByIdAndUpdate(req.user._id, { $inc: { storageUsed: -totalSize } });

  res.json({ success: true, message: `${files.length} files deleted` });
};

module.exports = {
  uploadFiles,
  getFiles,
  getFile,
  renameFile,
  moveFile,
  starFile,
  trashFile,
  deleteFile,
  updateTags,
  shareFile,
  revokeShare,
  bulkDelete,
};
