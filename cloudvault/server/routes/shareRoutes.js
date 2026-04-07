const express = require('express');
const router = express.Router();
const File = require('../models/File');

// @desc    Access shared file (public route)
// @route   GET /api/share/:token
router.get('/:token', async (req, res) => {
  const file = await File.findOne({ shareToken: req.params.token, isPublic: true });
  if (!file) return res.status(404).json({ success: false, message: 'Shared file not found or link expired' });

  if (file.shareExpires && file.shareExpires < new Date()) {
    return res.status(410).json({ success: false, message: 'Share link has expired' });
  }

  await File.findByIdAndUpdate(file._id, { $inc: { shareDownloadCount: 1 } });

  res.json({
    success: true,
    data: {
      name: file.name,
      fileType: file.fileType,
      mimeType: file.mimeType,
      size: file.size,
      secureUrl: file.secureUrl,
      thumbnailUrl: file.thumbnailUrl,
      createdAt: file.createdAt,
    },
  });
});

module.exports = router;
