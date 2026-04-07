const mongoose = require('mongoose');

const folderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },
    color: { type: String, default: '#6366f1' },
    icon: { type: String, default: 'folder' },
    isStarred: { type: Boolean, default: false },
    isTrashed: { type: Boolean, default: false },
    trashedAt: { type: Date, default: null },
    path: { type: String, default: '/' }, // breadcrumb path
    isPublic: { type: Boolean, default: false },
    shareToken: { type: String, unique: true, sparse: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

folderSchema.index({ owner: 1, parent: 1 });
folderSchema.index({ owner: 1, isTrashed: 1 });

module.exports = mongoose.model('Folder', folderSchema);
