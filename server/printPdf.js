const PDFDocument = require('pdfkit')

function buildCalendarPdfBuffer(events) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36 })
    const chunks = []

    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.fontSize(20).text('Calendar Events', { underline: true })
    doc.moveDown(0.7)
    doc.fontSize(10).text(`Generated ${new Date().toLocaleString('en-IN')}`)
    doc.moveDown(1)

    events.forEach((event, index) => {
      doc.fontSize(12).text(`${index + 1}. ${event.title}`)
      doc.fontSize(10).text(`Type: ${event.type || 'N/A'}`)
      doc.text(`Start: ${new Date(event.startDate).toLocaleString('en-IN')}`)
      doc.text(`End: ${new Date(event.endDate).toLocaleString('en-IN')}`)
      doc.text(`Location: ${event.location || 'N/A'}`)
      doc.moveDown(0.5)
    })

    doc.end()
  })
}

module.exports = {
  buildCalendarPdfBuffer,
}
