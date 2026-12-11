const express = require('express');
const multer = require('multer');
const { authenticate } = require('../middleware/auth');
const transactionsController = require('../controllers/transactionsController');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.use(authenticate);

router.get('/', transactionsController.listTransactions);
router.get('/imports', transactionsController.getImportHistory);
router.post('/', transactionsController.createTransaction);
router.post('/import', upload.single('file'), transactionsController.importTransactions);
router.put('/:id', transactionsController.updateTransaction);
router.delete('/:id', transactionsController.deleteTransaction);
router.delete('/', transactionsController.deleteAllUserTransactions);

module.exports = router;
