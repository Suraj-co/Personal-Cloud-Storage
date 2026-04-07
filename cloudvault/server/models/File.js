const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    originalName: { type: String, required: true },
    description: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder', default: null },

    // Storage
    cloudinaryId: { type: String, required: true },
    cloudinaryUrl: { type: String, required: true },
    thumbnailUrl: { type: String, default: null },
    secureUrl: { type: String, required: true },

    // File metadata
    fileType: {
      type: String,
      enum: ['image', 'video', 'audio', 'document', 'pdf', 'other'],
      required: true,
    },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true }, // bytes
    dimensions: {
      width: { type: Number, default: null },
      height: { type: Number, default: null },
    },
    duration: { type: Number, default: null }, // seconds (for video/audio)

    // AI features
    tags: [{ type: String, lowercase: true, trim: true }],
    aiTags: [{ type: String, lowercase: true, trim: true }],
    ocrText: { type: String, default: '' },
    aiSummary: { type: String, default: '' },
    embeddingId: { type: String, default: null }, // Pinecone vector ID
    colorPalette: [String],
    dominantColor: { type: String, default: null },

    // Duplicate detection
    fileHash: { type: String, index: true },
    perceptualHash: { type: String, default: null },

    // Sharing
    isPublic: { type: Boolean, default: false },
    shareToken: { type: String, unique: true, sparse: true },
    shareExpires: { type: Date, default: null },
    shareDownloadCount: { type: Number, default: 0 },

    // Status
    isStarred: { type: Boolean, default: false },
    isTrashed: { type: Boolean, default: false, index: true },
    trashedAt: { type: Date, default: null },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    processingError: { type: String, default: null },

    // Access control
    sharedWith: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        permission: { type: String, enum: ['view', 'edit', 'download'], default: 'view' },
      },
    ],

    downloadCount: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for search
fileSchema.index({ owner: 1, fileType: 1 });
fileSchema.index({ owner: 1, folder: 1 });
fileSchema.index({ owner: 1, isTrashed: 1 });
fileSchema.index({ tags: 1 });
fileSchema.index({ name: 'text', ocrText: 'text', aiSummary: 'text', tags: 'text' });

// Virtual: formatted size
fileSchema.virtual('formattedSize').get(function () {
  const bytes = this.size;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
});

module.exports = mongoose.model('File', fileSchema);
