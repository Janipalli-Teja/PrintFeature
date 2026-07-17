require('dotenv').config()
const express = require('express')
const cors = require('cors')
const calendarRoutes = require('./routes/calendarRoutes')

const app = express()
const port = 4000

const mongoose = require('mongoose')
mongoose.connect('mongodb://localhost:27017/demodata')
  .then(() => console.log('Mongoose connected to MongoDB'))
  .catch(err => console.error('Mongoose connection error:', err))

app.use(cors())
app.use(express.json())
app.use((req, res, next) => {
  console.log(`Incoming ${req.method} ${req.path}`)
  next()
})

app.use('/api/calendar', calendarRoutes)

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`)
})
