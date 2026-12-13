const router = require('express').Router();

const {
  reserveStock,
  releaseStock
} = require('../controllers');

router.post('/reserve',reserveStock);
router.post('/release',releaseStock);

module.exports = router;