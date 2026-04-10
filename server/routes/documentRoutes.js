const express = require('express');
const router = express.Router();
const DocumentController = require('../controllers/documentController');
const upload = require('../middleware/upload');

// Upload a document
router.post('/upload', upload.single('document'), DocumentController.upload);

// Get all documents
router.get('/', DocumentController.getAll);

// Get a single document
router.get('/:id', DocumentController.getById);

// Delete a document
router.delete('/:id', DocumentController.delete);

// Reprocess a document
router.post('/:id/reprocess', DocumentController.reprocess);

module.exports = router;
