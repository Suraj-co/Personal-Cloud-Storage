const File = require('../models/File');
const User = require('../models/User');

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
const getStats = async (req, res) => {
  const userId = req.user._id;

  const [user, fileCounts, storageByType, recentFiles, duplicateCount] = await Promise.all([
    User.findById(userId),
    File.aggregate([
      { $match: { owner: userId, isTrashed: false } },
      { $group: { _id: '$fileType', count: { $sum: 1 }, totalSize: { $sum: '$size' } } },
    ]),
    File.aggregate([
      { $match: { owner: userId, isTrashed: false } },
      { $group: { _id: '$fileType', size: { $sum: '$size' } } },
    ]),
    File.find({ owner: userId, isTrashed: false })
      .sort({ createdAt: -1 })
      .limit(8)
      .select('name fileType secureUrl size createdAt thumbnailUrl'),
    File.aggregate([
      { $match: { owner: userId, isTrashed: false, fileHash: { $ne: null } } },
      { $group: { _id: '$fileHash', count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $count: 'duplicates' },
    ]),
  ]);

  const typeMap = {};
  fileCounts.forEach((item) => {
    typeMap[item._id] = { count: item.count, size: item.totalSize };
  });

  const totalFiles = fileCounts.reduce((sum, item) => sum + item.count, 0);
  const storageUsed = user.storageUsed;
  const storageLimit = user.storageLimit;
  const storagePercent = Math.round((storageUsed / storageLimit) * 100);

  res.json({
    success: true,
    data: {
      storage: {
        used: storageUsed,
        limit: storageLimit,
        percent: storagePercent,
        byType: typeMap,
      },
      files: {
        total: totalFiles,
        byType: typeMap,
      },
      duplicates: duplicateCount[0]?.duplicates || 0,
      recentFiles,
    },
  });
};

// @desc    Get storage analytics
// @route   GET /api/dashboard/analytics
const getAnalytics = async (req, res) => {
  const userId = req.user._id;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [uploadsByDay, topTags] = await Promise.all([
    File.aggregate([
      { $match: { owner: userId, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          size: { $sum: '$size' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    File.aggregate([
      { $match: { owner: userId, isTrashed: false } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  res.json({ success: true, data: { uploadsByDay, topTags } });
};

// @desc    Get AI suggestions (duplicates, cleanup)
// @route   GET /api/dashboard/suggestions
const getSuggestions = async (req, res) => {
  const userId = req.user._id;

  const [duplicates, largeFiles, oldUnusedFiles] = await Promise.all([
    // Find duplicate groups
    File.aggregate([
      { $match: { owner: userId, isTrashed: false, fileHash: { $ne: null } } },
      { $group: { _id: '$fileHash', files: { $push: { _id: '$_id', name: '$name', size: '$size', createdAt: '$createdAt' } }, count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $limit: 10 },
    ]),
    // Large files (>50MB)
    File.find({ owner: userId, isTrashed: false, size: { $gte: 50 * 1024 * 1024 } })
      .sort({ size: -1 })
      .limit(5)
      .select('name size fileType createdAt'),
    // Old files not accessed in 6 months
    File.find({
      owner: userId,
      isTrashed: false,
      updatedAt: { $lt: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) },
    })
      .sort({ size: -1 })
      .limit(5)
      .select('name size fileType updatedAt'),
  ]);

  res.json({
    success: true,
    data: {
      duplicates: duplicates.map((g) => ({ fileHash: g._id, files: g.files, count: g.count })),
      largeFiles,
      oldUnusedFiles,
    },
  });
};

module.exports = { getStats, getAnalytics, getSuggestions };
