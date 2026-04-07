const File = require('../models/File');
const Chat = require('../models/Chat');
const aiService = require('../ai-services/aiService');
const { uploadToCloudinary } = require('../config/cloudinary');
const { v4: uuidv4 } = require('uuid');

// @desc    Semantic search
// @route   POST /api/ai/search
const semanticSearch = async (req, res) => {
  const { query, limit = 10, fileType } = req.body;

  if (!query?.trim()) {
    return res.status(400).json({ success: false, message: 'Search query is required' });
  }

  const userId = req.user._id.toString();

  try {
    // Try vector search first
    const vectorResults = await aiService.semanticSearch(query, userId, limit, fileType);

    if (vectorResults?.length > 0) {
      const fileIds = vectorResults.map((r) => r.id);
      const files = await File.find({ _id: { $in: fileIds }, owner: req.user._id, isTrashed: false });

      // Merge with scores
      const filesWithScores = files.map((f) => {
        const result = vectorResults.find((r) => r.id === f._id.toString());
        return { ...f.toJSON(), relevanceScore: result?.score || 0 };
      });
      filesWithScores.sort((a, b) => b.relevanceScore - a.relevanceScore);

      return res.json({ success: true, data: filesWithScores, searchType: 'semantic' });
    }
  } catch (e) {
    console.error('Vector search failed, falling back to text search:', e.message);
  }

  // Fallback: MongoDB text search
  const textQuery = {
    owner: req.user._id,
    isTrashed: false,
    $text: { $search: query },
  };
  if (fileType) textQuery.fileType = fileType;

  const files = await File.find(textQuery, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .limit(limit);

  res.json({ success: true, data: files, searchType: 'text' });
};

// @desc    Chat with file(s) - RAG
// @route   POST /api/ai/chat
const chatWithFiles = async (req, res) => {
  const { message, fileId, sessionId } = req.body;

  if (!message?.trim()) {
    return res.status(400).json({ success: false, message: 'Message is required' });
  }

  const sid = sessionId || uuidv4();
  const userId = req.user._id;

  // Get or create chat session
  let chat = await Chat.findOne({ user: userId, sessionId: sid });
  if (!chat) {
    chat = await Chat.create({
      user: userId,
      file: fileId || null,
      sessionId: sid,
      messages: [],
    });
  }

  // Gather context
  let context = '';
  let sources = [];

  if (fileId) {
    const file = await File.findOne({ _id: fileId, owner: userId });
    if (file) {
      if (file.ocrText) {
        context += `File: "${file.name}"\nContent:\n${file.ocrText.slice(0, 4000)}\n\n`;
        sources.push({ fileId: file._id, fileName: file.name, snippet: file.ocrText.slice(0, 200) });
      }
      if (file.aiSummary) context += `Summary: ${file.aiSummary}\n`;
      if (file.aiTags?.length) context += `Tags: ${file.aiTags.join(', ')}\n`;
      if (file.fileType === 'image') {
        context += `Image URL: ${file.secureUrl}\n`;
      }
    }
  } else {
    // Semantic search across user files
    try {
      const semanticResults = await aiService.semanticSearch(message, userId.toString(), 3);
      if (semanticResults?.length > 0) {
        const fileIds = semanticResults.map((r) => r.id);
        const files = await File.find({ _id: { $in: fileIds }, owner: userId });
        files.forEach((f) => {
          if (f.ocrText) {
            context += `File: "${f.name}"\n${f.ocrText.slice(0, 2000)}\n\n`;
            sources.push({ fileId: f._id, fileName: f.name, snippet: f.ocrText.slice(0, 150) });
          }
        });
      }
    } catch (e) {
      console.error('Context retrieval failed:', e.message);
    }
  }

  // Build conversation history
  const historyMessages = chat.messages.slice(-8).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    const response = await aiService.chatWithContext(message, context, historyMessages, fileId);

    // Save messages
    chat.messages.push({ role: 'user', content: message });
    chat.messages.push({ role: 'assistant', content: response, sources });

    if (chat.messages.length === 2) {
      chat.title = message.slice(0, 60);
    }
    await chat.save();

    res.json({
      success: true,
      data: {
        sessionId: sid,
        message: response,
        sources,
        chatId: chat._id,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'AI chat failed: ' + err.message });
  }
};

// @desc    Get chat history
// @route   GET /api/ai/chat/history
const getChatHistory = async (req, res) => {
  const chats = await Chat.find({ user: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(20)
    .select('sessionId title file updatedAt messages');

  res.json({ success: true, data: chats });
};

// @desc    Get single chat session
// @route   GET /api/ai/chat/:sessionId
const getChatSession = async (req, res) => {
  const chat = await Chat.findOne({ user: req.user._id, sessionId: req.params.sessionId });
  if (!chat) return res.status(404).json({ success: false, message: 'Chat not found' });
  res.json({ success: true, data: chat });
};

// @desc    OCR a file
// @route   POST /api/ai/ocr/:fileId
const performOCR = async (req, res) => {
  const file = await File.findOne({ _id: req.params.fileId, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  if (!['image', 'pdf'].includes(file.fileType)) {
    return res.status(400).json({ success: false, message: 'OCR only works on images and PDFs' });
  }

  try {
    // Fetch file from Cloudinary
    const axios = require('axios');
    const response = await axios.get(file.secureUrl, { responseType: 'arraybuffer' });
    const buffer = Buffer.from(response.data);

    const ocrText = await aiService.extractText(buffer, file.mimeType);
    await File.findByIdAndUpdate(file._id, { ocrText: ocrText?.slice(0, 10000) || '' });

    res.json({ success: true, data: { ocrText } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'OCR failed: ' + err.message });
  }
};

// @desc    Auto-tag a file
// @route   POST /api/ai/tag/:fileId
const autoTag = async (req, res) => {
  const file = await File.findOne({ _id: req.params.fileId, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  try {
    let tags = [];
    if (file.fileType === 'image') {
      tags = await aiService.generateImageTags(file.secureUrl);
    } else {
      const textContent = file.ocrText || file.name;
      tags = await aiService.generateTextTags(textContent);
    }

    await File.findByIdAndUpdate(file._id, { aiTags: tags });
    res.json({ success: true, data: { tags } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Auto-tagging failed: ' + err.message });
  }
};

// @desc    AI Image editing (background removal, upscale, style transfer)
// @route   POST /api/ai/image-edit
const imageEdit = async (req, res) => {
  const { fileId, operation, prompt, style } = req.body;

  if (!fileId || !operation) {
    return res.status(400).json({ success: false, message: 'fileId and operation are required' });
  }

  const file = await File.findOne({ _id: fileId, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });
  if (file.fileType !== 'image') {
    return res.status(400).json({ success: false, message: 'Image editing only works on images' });
  }

  try {
    const result = await aiService.editImage(file.secureUrl, operation, { prompt, style });

    if (result?.url) {
      // Optionally save as new file
      res.json({ success: true, data: { editedUrl: result.url, operation } });
    } else {
      res.status(500).json({ success: false, message: 'Image editing returned no result' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Image editing failed: ' + err.message });
  }
};

// @desc    Summarize file
// @route   POST /api/ai/summarize/:fileId
const summarizeFile = async (req, res) => {
  const file = await File.findOne({ _id: req.params.fileId, owner: req.user._id });
  if (!file) return res.status(404).json({ success: false, message: 'File not found' });

  const content = file.ocrText || file.aiTags?.join(', ') || file.name;
  if (!content) {
    return res.status(400).json({ success: false, message: 'No content available to summarize' });
  }

  try {
    const summary = await aiService.summarizeContent(content, file.fileType);
    await File.findByIdAndUpdate(file._id, { aiSummary: summary });
    res.json({ success: true, data: { summary } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Summarization failed: ' + err.message });
  }
};

// @desc    Find duplicates
// @route   GET /api/ai/duplicates
const findDuplicates = async (req, res) => {
  const duplicateGroups = await File.aggregate([
    { $match: { owner: req.user._id, isTrashed: false, fileHash: { $ne: null } } },
    {
      $group: {
        _id: '$fileHash',
        files: {
          $push: {
            _id: '$_id', name: '$name', size: '$size',
            fileType: '$fileType', secureUrl: '$secureUrl', createdAt: '$createdAt',
          },
        },
        count: { $sum: 1 },
        totalSize: { $sum: '$size' },
      },
    },
    { $match: { count: { $gt: 1 } } },
    { $sort: { totalSize: -1 } },
  ]);

  const totalWaste = duplicateGroups.reduce(
    (sum, g) => sum + g.totalSize - (g.totalSize / g.count), 0
  );

  res.json({ success: true, data: { duplicateGroups, totalWaste, groupCount: duplicateGroups.length } });
};

module.exports = {
  semanticSearch,
  chatWithFiles,
  getChatHistory,
  getChatSession,
  performOCR,
  autoTag,
  imageEdit,
  summarizeFile,
  findDuplicates,
};
