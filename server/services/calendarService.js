const { MongoClient } = require('mongodb')

const mongoUri = 'mongodb://localhost:27017/'
const dbName = 'demodata'
const collectionName = 'calender-data'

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

module.exports = {
  getCalendarEvents,
}
