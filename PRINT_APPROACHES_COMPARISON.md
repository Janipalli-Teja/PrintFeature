# Print Approaches Architecture

## Overview

This project implements two distinct approaches for downloading calendar events as a PDF document. Both approaches allow the user to apply search filters and pagination, ensuring the exported document matches the current UI view.

1. **Server-side PDF Generation (PDFKit)**
2. **Client-side PDF Generation (jsPDF)**

---

## Approach 1: Server-side PDF Generation

### Flow

1. **User action:** The user clicks "Download PDF (server)".
2. **Request:** React triggers a download via the browser using a `fetch` request to `/api/calendar/events/file-download`. The current pagination and search filters are appended as URL parameters.
3. **Backend processing:** The Node.js Express backend receives the request.
4. **Data fetching:** The backend queries the MongoDB database for the events matching the filters.
5. **PDF generation:** The backend uses `pdfkit` to programmatically draw the PDF document in memory (see `server/printPdf.js`).
6. **Response:** The generated PDF is streamed back to the browser as a blob.
7. **Download:** React receives the blob, creates an ObjectURL, and programmatically clicks a hidden anchor tag (`<a download="calendar-events.pdf">`) to trigger the browser's save dialog.

### Pros

- **Offloads processing:** Heavy document generation is handled by the server, keeping the client thin.
- **Consistent output:** The PDF layout is strictly controlled by the backend logic, unaffected by browser differences or client-side font availability.
- **Security & Data Hiding:** You don't need to send the entire dataset to the client if you only want them to receive the final report.

### Cons

- **Server Load:** Generating PDFs on the server consumes CPU and memory.
- **Latency:** Requires a full roundtrip to the server to download the document.
- **Maintenance:** Requires managing PDF libraries (`pdfkit`) on the backend.

---

## Approach 2: Client-side PDF Generation (jsPDF)

### Flow

1. **User action:** The user clicks "Generate PDF (client-side)".
2. **Data Fetching:** React makes an API call to `GET /api/calendar/events` with the current search and pagination filters to retrieve JSON data.
3. **Data received:** React receives the JSON array of events.
4. **PDF generation:** React uses the `jspdf` library to programmatically generate a PDF document directly in the browser's memory.
5. **Download:** Once the document is built, `doc.save("calendar.pdf")` is called, which triggers the browser's native download/save behavior.

### Pros

- **Zero Server Overhead:** The server only serves standard JSON APIs. No PDF generation CPU/memory costs are incurred on the backend.
- **Fast generation:** Because it happens locally in the browser, generating the document can feel very fast.
- **Offline capabilities:** If the data is already in memory or cached locally, the PDF can be generated without network access.

### Cons

- **Client-side bundle size:** Adds the `jspdf` dependency to your React application bundle.
- **Browser inconsistency:** While jsPDF is quite robust, minor differences in browser rendering or available system fonts can sometimes affect the output.
- **Data overhead:** Requires downloading the full raw dataset to the client before the PDF can be constructed.

---

## Conclusion & Recommendation

For a **Serverless Application**, **Approach 2 (Client-side jsPDF)** is generally recommended.

Serverless functions (like AWS Lambda, Vercel Functions) have strict execution time limits and memory constraints. Generating complex PDFs on a serverless backend can easily hit these limits, leading to timeouts and failed downloads. By shifting the PDF generation to the client browser (jsPDF), your serverless APIs remain lightweight, fast, and highly scalable, focusing only on serving JSON data.

Use the **Server-side (PDFKit)** approach only if the PDF requires complex formatting that is impossible to achieve in jsPDF, or if security constraints prohibit sending the raw JSON data to the client.
