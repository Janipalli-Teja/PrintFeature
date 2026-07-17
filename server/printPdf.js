const PDFDocument = require("pdfkit");

function createPdfStream(res) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 36,
  });

  res.setHeader("Content-Type", "application/pdf");

  res.setHeader(
    "Content-Disposition",
    'attachment; filename="calendar-events.pdf"'
  );

  doc.pipe(res);

  doc
    .fontSize(20)
    .text("Calendar Events", {
      underline: true,
    });

  doc.moveDown();

  doc
    .fontSize(10)
    .text(
      `Generated ${new Date().toLocaleString("en-IN")}`
    );

  doc.moveDown();

  return doc;
}

function writeEvent(doc, event, index) {
  doc
    .fontSize(12)
    .text(`${index}. ${event.title}`);

  doc
    .fontSize(10)
    .text(`Type: ${event.type || "N/A"}`);

  doc.text(
    `Start: ${new Date(
      event.startDate || event.start_date
    ).toLocaleString("en-IN")}`
  );

  doc.text(
    `End: ${new Date(
      event.endDate || event.end_date
    ).toLocaleString("en-IN")}`
  );

  doc.text(
    `Location: ${event.location || "N/A"}`
  );

  doc.moveDown();
}

module.exports = {
  createPdfStream,
  writeEvent,
};