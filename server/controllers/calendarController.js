const { getCalendarEvents, streamCalendarEventsPdf,streamCalendarEvents } = require('../services/calendarService')
const { createPdfStream, writeEvent, } = require('../printPdf')
const CalendarEvent = require('../models/calendarEvent.model');


function parsePagination(query) {
  const page = Number(query.page) || 1
  const limit = query.limit === 'all' ? 0 : Number(query.limit) || 10
  return { page, limit }
}

async function fetchEvents(req, res) {
  try {
    const pagination = parsePagination(req.query)
    const { events, total } = await getCalendarEvents(pagination)
    res.json({
      events,
      total,
      page: pagination.page,
      limit: pagination.limit === 0 ? 'all' : pagination.limit,
    })
  } catch (error) {
    res.status(500).json({ message: 'Failed to load calendar events', error: error.message })
  }
}

function getCaseField(event, field) {
  return (event.case_id?.[field]) ?? event[`case_id.${field}`]
}

function formatDateValue(value) {
  if (!value) return 'N/A'
  return new Date(value).toLocaleString()
}

function filterEvents(events, searchQuery) {
  if (!searchQuery) return events
  const term = searchQuery.toLowerCase()
  return events.filter((event) => {
    const start = formatDateValue(event.startDate ?? event.start_date)
    const end = formatDateValue(event.endDate ?? event.end_date)
    return [
      event.title,
      event.type,
      event.location,
      event.organization_id,
      getCaseField(event, 'case_number'),
      getCaseField(event, 'title'),
      getCaseField(event, 'court_type'),
      getCaseField(event, 'court_name'),
      start,
      end,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term))
  })
}

async function downloadPdf(req, res) {
  try {
    const doc = createPdfStream(res);

    let index = 1;

    await streamCalendarEventsPdf(
      req.query.search,
      (event) => {
        writeEvent(doc, event, index++);
      }
    );

    doc.end();
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      res
        .status(500)
        .send("Failed to prepare PDF download");
    }
  }
}

const bulkInsertEvents = async (req, res) => {
  try {
    const totalRecords = Number(req?.body?.count) || 1000;
    const batchSize = 1000;

    let inserted = 0;

    const startTime = Date.now();

    while (inserted < totalRecords) {
      const currentBatchSize = Math.min(
        batchSize,
        totalRecords - inserted
      );

      const docs = [];

      for (let i = 0; i < currentBatchSize; i++) {
        const now = new Date();

        docs.push({
          title: "Optimized multi-channel synergy Case Review",
          organization_id: "539b2b09-2d53-4152-b663-2b505cec5280",
          type: "meeting",
          start_date: new Date("2025-12-07T05:19:05.205Z"),
          end_date: new Date("2025-12-07T06:19:05.205Z"),
          all_day: false,
          location: "Central City High Court",

          case_id: {
            case_number: "AZPJ/2010/6707",
            title: "Robust client-focused solution Hearing",
            court_type: "Family Court",
            court_name: "Central City High Court",
            is_deleted: false,
            created_at: now,
            updated_at: now,
          },
        });
      }

      await CalendarEvent.insertMany(docs);

      inserted += currentBatchSize;

      console.log(
        `Inserted ${inserted}/${totalRecords} records`
      );
    }

    const endTime = Date.now();

    res.status(201).json({
      success: true,
      message: "Bulk insert completed successfully.",
      totalInserted: inserted,
      batchSize,
      timeTaken: `${((endTime - startTime) / 1000).toFixed(2)} seconds`,
    });
  } catch (error) {
    console.error("Bulk Insert Error:", error);

    res.status(500).json({
      success: false,
      message: "Bulk insert failed.",
      error: error.message,
    });
  }
};

async function fetchEventsStream(req, res) {
  try {
    const pagination = parsePagination(req.query);

    res.setHeader("Content-Type", "application/x-ndjson");
    res.setHeader("Cache-Control", "no-cache");

    const meta = await streamCalendarEvents(
      pagination,
      async (event) => {
        const payload = {
          type: "event",
          data: event,
        };

        if (!res.write(JSON.stringify(payload) + "\n")) {
          await new Promise(resolve => res.once("drain", resolve));
        }
      }
    );

    res.write(
      JSON.stringify({
        type: "meta",
        total: meta.total,
        page: meta.page,
        limit: meta.limit === 0 ? "all" : meta.limit,
      }) + "\n"
    );

    res.end();
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      res.status(500).end();
    }
  }
}
module.exports = {
  fetchEvents,
  downloadPdf,
  _filterEvents: filterEvents,
  bulkInsertEvents,
  fetchEventsStream,
}
