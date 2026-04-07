const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    file: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
    sessionId: { type: String, required: true },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        sources: [{ fileId: String, fileName: String, snippet: String }],
      },
    ],
    title: { type: String, default: 'New Chat' },
  },
  { timestamps: true }
);

chatSchema.index({ user: 1, sessionId: 1 });
chatSchema.index({ user: 1, file: 1 });

module.exports = mongoose.model('Chat', chatSchema);
