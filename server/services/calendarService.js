const { MongoClient } = require('mongodb')

const mongoUri = 'mongodb://localhost:27017/'
const dbName = 'demodata'
const collectionName = 'calenderdata'

async function getCalendarEvents({ page = 1, limit = 10 } = {}) {
  const client = new MongoClient(mongoUri)

  try {
    await client.connect()
    const db = client.db(dbName)
    const collection = db.collection(collectionName)
    const total = await collection.countDocuments()

    const sanitizedPage = Number.isNaN(Number(page)) || page < 1 ? 1 : page
    const sanitizedLimit = Number.isNaN(Number(limit)) || limit < 0 ? 10 : limit

    let cursor = collection.find({}).sort({ startDate: 1 })
    if (sanitizedLimit > 0) {
      cursor = cursor.skip((sanitizedPage - 1) * sanitizedLimit).limit(sanitizedLimit)
    }

    const events = await cursor.toArray()
    return { events, total }
  } catch (error) {
    console.error('MongoDB connection failed:', error)
    throw error
  } finally {
    await client.close()
  }
}

async function streamCalendarEventsPdf(searchQuery, callback) {
  const client = new MongoClient(mongoUri);

  try {
    await client.connect();

    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const cursor = collection.find({}).sort({ startDate: 1 });

    for await (const event of cursor) {
      if (searchQuery) {
        const term = searchQuery.toLowerCase();

        const searchable = [
          event.title,
          event.type,
          event.location,
          event.organization_id,
          event.case_id?.case_number,
          event.case_id?.title,
          event.case_id?.court_type,
          event.case_id?.court_name,
          event.startDate,
          event.endDate,
          event.start_date,
          event.end_date,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchable.includes(term)) {
          continue;
        }
      }

      callback(event);
    }
  } finally {
    await client.close();
  }
}

async function streamCalendarEvents({ page = 1, limit = 10 }, callback) {
  const client = new MongoClient(mongoUri);

  try {
    await client.connect();

    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const total = await collection.countDocuments();

    const sanitizedPage =
      Number.isNaN(Number(page)) || page < 1 ? 1 : page;

    const sanitizedLimit =
      Number.isNaN(Number(limit)) || limit < 0 ? 10 : limit;

    let cursor = collection.find({}).sort({ startDate: 1 });

    if (sanitizedLimit > 0) {
      cursor = cursor
        .skip((sanitizedPage - 1) * sanitizedLimit)
        .limit(sanitizedLimit);
    }

    for await (const event of cursor) {
      await callback(event);
    }

    return {
      total,
      page: sanitizedPage,
      limit: sanitizedLimit,
    };
  } finally {
    await client.close();
  }
}

module.exports = {
  getCalendarEvents,
  streamCalendarEventsPdf,
  streamCalendarEvents
}
