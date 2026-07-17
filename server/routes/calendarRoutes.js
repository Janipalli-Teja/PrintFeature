const express = require('express')
const router = express.Router()
const {
  fetchEvents,
  downloadPdf,
  bulkInsertEvents
} = require('../controllers/calendarController')

router.get('/events', fetchEvents)
router.get('/events/file-download', downloadPdf)
router.post('/bulk-insert', bulkInsertEvents)
module.exports = router

