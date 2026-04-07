const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');
const {
  uploadFiles, getFiles, getFile, renameFile, moveFile,
  starFile, trashFile, deleteFile, updateTags, shareFile, revokeShare, bulkDelete,
} = require('../controllers/fileController');

router.use(protect);

router.post('/upload', upload.array('files', 10), uploadFiles);
router.get('/', getFiles);
router.get('/:id', getFile);
router.put('/:id/rename', renameFile);
router.put('/:id/move', moveFile);
router.put('/:id/star', starFile);
router.put('/:id/trash', trashFile);
router.delete('/bulk', bulkDelete);
router.delete('/:id', deleteFile);
router.put('/:id/tags', updateTags);
router.post('/:id/share', shareFile);
router.delete('/:id/share', revokeShare);

module.exports = router;
