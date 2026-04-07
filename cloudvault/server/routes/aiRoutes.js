const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  semanticSearch, chatWithFiles, getChatHistory, getChatSession,
  performOCR, autoTag, imageEdit, summarizeFile, findDuplicates,
} = require('../controllers/aiController');

router.use(protect);

router.post('/search', semanticSearch);
router.post('/chat', chatWithFiles);
router.get('/chat/history', getChatHistory);
router.get('/chat/:sessionId', getChatSession);
router.post('/ocr/:fileId', performOCR);
router.post('/tag/:fileId', autoTag);
router.post('/image-edit', imageEdit);
router.post('/summarize/:fileId', summarizeFile);
router.get('/duplicates', findDuplicates);

module.exports = router;
