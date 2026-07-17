const express = require('express')
const router = express.Router()
const {
  fetchEvents,
  downloadPdf,
  bulkInsertEvents,
  fetchEventsStream
} = require('../controllers/calendarController')

router.get('/events', fetchEvents)
router.get('/events/file-download', downloadPdf)
router.post('/bulk-insert', bulkInsertEvents)
router.get("/events-stream", fetchEventsStream);
module.exports = router

