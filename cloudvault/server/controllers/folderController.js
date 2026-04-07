const Folder = require('../models/Folder');
const File = require('../models/File');

// @desc    Create folder
// @route   POST /api/folders
const createFolder = async (req, res) => {
  const { name, parentId, color, icon } = req.body;

  if (!name?.trim()) {
    return res.status(400).json({ success: false, message: 'Folder name is required' });
  }

  // Build path
  let folderPath = '/';
  if (parentId) {
    const parent = await Folder.findOne({ _id: parentId, owner: req.user._id });
    if (!parent) return res.status(404).json({ success: false, message: 'Parent folder not found' });
    folderPath = `${parent.path}${parent.name}/`;
  }

  const folder = await Folder.create({
    name: name.trim(),
    owner: req.user._id,
    parent: parentId || null,
    color: color || '#6366f1',
    icon: icon || 'folder',
    path: folderPath,
  });

  res.status(201).json({ success: true, data: folder });
};

// @desc    Get folders
// @route   GET /api/folders
const getFolders = async (req, res) => {
  const { parentId, trashed } = req.query;

  const query = { owner: req.user._id, isTrashed: trashed === 'true' };
  if (parentId === 'root') query.parent = null;
  else if (parentId) query.parent = parentId;

  const folders = await Folder.find(query).sort({ name: 1 });
  res.json({ success: true, data: folders });
};

// @desc    Rename folder
// @route   PUT /api/folders/:id
const updateFolder = async (req, res) => {
  const { name, color, icon } = req.body;
  const updates = {};

  if (name?.trim()) updates.name = name.trim();
  if (color) updates.color = color;
  if (icon) updates.icon = icon;

  const folder = await Folder.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    updates,
    { new: true }
  );
  if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });

  res.json({ success: true, data: folder });
};

// @desc    Star folder
// @route   PUT /api/folders/:id/star
const starFolder = async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id });
  if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });

  folder.isStarred = !folder.isStarred;
  await folder.save();
  res.json({ success: true, data: folder });
};

// @desc    Trash/restore folder
// @route   PUT /api/folders/:id/trash
const trashFolder = async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id });
  if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });

  folder.isTrashed = !folder.isTrashed;
  folder.trashedAt = folder.isTrashed ? new Date() : null;
  await folder.save();

  // Also trash/restore all files in folder
  await File.updateMany(
    { folder: folder._id, owner: req.user._id },
    { isTrashed: folder.isTrashed, trashedAt: folder.trashedAt }
  );

  res.json({ success: true, message: folder.isTrashed ? 'Folder trashed' : 'Folder restored', data: folder });
};

// @desc    Delete folder permanently
// @route   DELETE /api/folders/:id
const deleteFolder = async (req, res) => {
  const folder = await Folder.findOne({ _id: req.params.id, owner: req.user._id });
  if (!folder) return res.status(404).json({ success: false, message: 'Folder not found' });

  // Move files to root
  await File.updateMany({ folder: folder._id }, { folder: null });

  await Folder.deleteOne({ _id: folder._id });
  res.json({ success: true, message: 'Folder deleted' });
};

// @desc    Get folder contents (breadcrumb + files + subfolders)
// @route   GET /api/folders/:id/contents
const getFolderContents = async (req, res) => {
  const folderId = req.params.id === 'root' ? null : req.params.id;
  const userId = req.user._id;

  const [subfolders, files] = await Promise.all([
    Folder.find({ parent: folderId, owner: userId, isTrashed: false }).sort({ name: 1 }),
    File.find({ folder: folderId, owner: userId, isTrashed: false }).sort({ createdAt: -1 }),
  ]);

  let breadcrumb = [];
  if (folderId) {
    let current = await Folder.findById(folderId);
    while (current) {
      breadcrumb.unshift({ _id: current._id, name: current.name });
      current = current.parent ? await Folder.findById(current.parent) : null;
    }
  }

  res.json({ success: true, data: { folders: subfolders, files, breadcrumb } });
};

module.exports = { createFolder, getFolders, updateFolder, starFolder, trashFolder, deleteFolder, getFolderContents };
