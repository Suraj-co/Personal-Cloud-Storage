const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createFolder, getFolders, updateFolder, starFolder,
  trashFolder, deleteFolder, getFolderContents,
} = require('../controllers/folderController');

router.use(protect);

router.post('/', createFolder);
router.get('/', getFolders);
router.get('/:id/contents', getFolderContents);
router.put('/:id', updateFolder);
router.put('/:id/star', starFolder);
router.put('/:id/trash', trashFolder);
router.delete('/:id', deleteFolder);

module.exports = router;
