import { useEffect, useState } from 'react'
import './App.css'
import { jsPDF } from 'jspdf'

type CaseInfo = {
  _id: string
  case_number: string
  title: string
  court_type: string
  court_name: string
  is_deleted: boolean
  created_at: string
  updated_at: string
}

type CalendarEvent = {
  _id: string
  title: string
  organization_id: string
  type: string
  startDate?: string
  endDate?: string
  start_date?: string
  end_date?: string
  all_day?: boolean
  location?: string
  case_id?: CaseInfo
}

// type LoadEventsResponse = {
//   events: CalendarEvent[]
//   total: number
//   page: number
//   limit: number | 'all'
// }

function App() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [status, setStatus] = useState('Loading preview...')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<number | 'all'>(10)
  const [total, setTotal] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')
  const [printLimit, setPrintLimit] = useState<number | 'all'>(50)

  const limitParam = limit === 'all' ? 'all' : String(limit)
  const totalPages = limit === 'all' ? 1 : Math.max(1, Math.ceil(total / Number(limit)))

  const getCaseField = (event: CalendarEvent, field: string) => {
    return (
      event.case_id?.[field as keyof CaseInfo] as string | undefined) ??
      (event as any)[`case_id.${field}`]
  }

  const formatDateValue = (value?: string) => {
    if (!value) return 'N/A'
    return new Date(value).toLocaleString()
  }

  const filteredEvents = events.filter((event) => {
    if (!searchQuery.trim()) return true
    const term = searchQuery.toLowerCase()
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
      .some((value) => value!.toLowerCase().includes(term))
  })
  const loadEvents = async (
    pageArg = page,
    limitArg: number | 'all' = limit
  ) => {
    try {
      setStatus('Loading events...')

      const queryString = new URLSearchParams({
        page: String(pageArg),
        limit: String(limitArg),
      }).toString()

      const response = await fetch(
        `http://localhost:4000/api/calendar/events-stream?${queryString}`,
        {
          cache: 'no-store',
        }
      )

      console.log(response.status)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      if (!response.body) {
        throw new Error('Streaming is not supported by this browser.')
      }

      // Clear previous data
      setEvents([])

      const reader = response.body.getReader()
      const decoder = new TextDecoder()

      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()

        if (done) break

        buffer += decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')

        // Save incomplete JSON for next chunk
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.trim()) continue

          const item = JSON.parse(line)

          if (item.type === 'meta') {
            setTotal(item.total)
            setPage(item.page)
            setLimit(item.limit)
          }

          if (item.type === 'event') {
            setEvents(prev => [...prev, item.data])
          }
        }
      }

      // Handle the final buffered line
      if (buffer.trim()) {
        const item = JSON.parse(buffer)

        if (item.type === 'meta') {
          setTotal(item.total)
          setPage(item.page)
          setLimit(item.limit)
        }

        if (item.type === 'event') {
          setEvents(prev => [...prev, item.data])
        }
      }

      setStatus('Preview ready. Choose an approach to print or download.')
    } catch (error) {
      console.error(error)
      setStatus('Unable to load preview. Check that the server is running.')
    }
  }

  useEffect(() => {
    loadEvents(1, limit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const getQueryString = (limitOverride?: number | 'all') => {
    const qPage = limitOverride ? '1' : String(page)
    const qLimit = limitOverride ? String(limitOverride) : String(limitParam)

    const params = new URLSearchParams({ page: qPage, limit: qLimit })
    if (searchQuery.trim()) {
      params.append('search', searchQuery.trim())
    }
    return params.toString()
  }

  const handleApproachFour = async () => {
    try {
      setStatus('Downloading PDF from server...')
      const response = await fetch(`http://localhost:4000/api/calendar/events/file-download?${getQueryString(printLimit)}`, {
        cache: 'no-store',
      })


      if (!response.ok) {
        throw new Error('Server PDF download failed')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'calendar-events.pdf'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      setStatus('PDF download started from server.')
    } catch (error) {
      console.error(error)
      setStatus('Unable to download PDF from server.')
    }
  }

const handleApproachClientPdf = async () => {
  try {
    setStatus('Generating PDF on client...')

    console.time('Client PDF Generation')

    const response = await fetch(
      `http://localhost:4000/api/calendar/events-stream?${getQueryString(printLimit)}`,
      {
        cache: 'no-store',
      }
    )

    console.log(response.status)

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    if (!response.body) {
      throw new Error('Streaming is not supported by this browser.')
    }

    const doc = new jsPDF({ orientation: 'landscape' })

    doc.setFontSize(16)
    doc.text('Calendar Events', 14, 18)

    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 24)
    doc.setTextColor(0)

    const headers = ['Title', 'Type', 'Case #', 'Start', 'End', 'Location']
    const colX = [14, 60, 100, 140, 195, 245]
    const colW = [44, 38, 38, 53, 48, 50]
    const startY = 32
    const lineHeight = 7

    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    headers.forEach((h, i) => doc.text(h, colX[i], startY))

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)

    let y = startY + lineHeight

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()

      if (done) break

      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.trim()) continue

        const item = JSON.parse(line)

        if (item.type !== 'event') continue

        const event = item.data

        const caseNum =
          (event.case_id as any)?.case_number ??
          (event as any)['case_id.case_number'] ??
          'N/A'

        const loc =
          (event.location ||
            (event.case_id as any)?.court_name) ??
          (event as any)['case_id.court_name'] ??
          'N/A'

        const row = [
          event.title ?? '',
          event.type ?? '',
          caseNum,
          formatDateValue(event.startDate ?? event.start_date),
          formatDateValue(event.endDate ?? event.end_date),
          loc,
        ]

        row.forEach((txt: string, i: number) => {
          const maxChars = Math.floor(colW[i] / 2)

          const display =
            String(txt).length > maxChars
              ? String(txt).substring(0, maxChars - 1) + '…'
              : String(txt)

          doc.text(display, colX[i], y)
        })

        y += lineHeight

        if (y > 190) {
          doc.addPage()

          y = 20

          doc.setFontSize(9)
          doc.setFont('helvetica', 'bold')
          headers.forEach((h, i) => doc.text(h, colX[i], y))

          doc.setFont('helvetica', 'normal')
          doc.setFontSize(8)

          y += lineHeight
        }
      }
    }

    // Handle final buffered line
    if (buffer.trim()) {
      const item = JSON.parse(buffer)

      if (item.type === 'event') {
        const event = item.data

        const caseNum =
          (event.case_id as any)?.case_number ??
          (event as any)['case_id.case_number'] ??
          'N/A'

        const loc =
          (event.location ||
            (event.case_id as any)?.court_name) ??
          (event as any)['case_id.court_name'] ??
          'N/A'

        const row = [
          event.title ?? '',
          event.type ?? '',
          caseNum,
          formatDateValue(event.startDate ?? event.start_date),
          formatDateValue(event.endDate ?? event.end_date),
          loc,
        ]

        row.forEach((txt: string, i: number) => {
          const maxChars = Math.floor(colW[i] / 2)

          const display =
            String(txt).length > maxChars
              ? String(txt).substring(0, maxChars - 1) + '…'
              : String(txt)

          doc.text(display, colX[i], y)
        })
      }
    }

    console.timeEnd('Client PDF Generation')

    doc.save('calendar.pdf')

    setStatus('PDF generated and saved (client-side).')
  } catch (error) {
    console.error(error)
    setStatus('Failed to generate PDF on client.')
  }
}

  const handleLimitChange = async (nextLimit: number | 'all') => {
    setLimit(nextLimit)
    setPage(1)
    await loadEvents(1, nextLimit)
  }

  const handlePageChange = async (nextPage: number) => {
    if (limit === 'all') return
    setPage(nextPage)
    await loadEvents(nextPage, limit)
  }

  return (
    <main className="app-shell">
      <section className="panel">
        <p className="eyebrow">Print feature demo</p>
        <p>
          This demo fetches calendar data from the backend and supports pagination and page-size filtering so your exported
          preview or PDF contains only the selected records.
        </p>


        <section className="approach-group approach-four">
          <p className="eyebrow">Approach</p>
          <h2>Direct Download filtered PDF</h2>
          <p>
            Use the pagination controls / search below to choose which results are included. The PDF export will contain only the
            documents currently selected by your filter.
          </p>
          <div className="download-actions" style={{ alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '12px' }}>
              <label htmlFor="printLimit" style={{ fontWeight: 600 }}>Print Records:</label>
              <select
                id="printLimit"
                value={printLimit}
                onChange={(e) => setPrintLimit(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                style={{ padding: '8px 12px', borderRadius: '999px', border: '1px solid #cbd5e1', cursor: 'pointer' }}
              >
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={500}>500</option>
                <option value={1000}>1000</option>
                <option value="all">All</option>
              </select>
            </div>
            <button type="button" className="quaternary-btn" onClick={handleApproachFour} disabled={events.length === 0}>
              Download PDF (server)
            </button>
            <button type="button" className="quaternary-btn" onClick={handleApproachClientPdf} disabled={events.length === 0}>
              Generate PDF (client-side)
            </button>
          </div>
        </section>


        <div className="event-preview">
          <div className="preview-header">
            <div>
              <h2>Content preview</h2>
              <p className="preview-subtitle">Search in the current page to narrow results.</p>
            </div>
            <input
              className="search-input"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search title, type, case number, date, or location"
            />
          </div>
          {filteredEvents.length === 0 ? (
            <p>No events match your search.</p>
          ) : (
            <div className="preview-table-wrapper">
              <table className="preview-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Case #</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => {
                    const caseNumber = getCaseField(event, 'case_number')
                    return (
                      <tr key={`${event._id}-${event.startDate ?? event.start_date}`}>
                        <td>{event.title}</td>
                        <td>{event.type}</td>
                        <td>{caseNumber || 'N/A'}</td>
                        <td>{formatDateValue(event.startDate ?? event.start_date)}</td>
                        <td>{formatDateValue(event.endDate ?? event.end_date)}</td>
                        <td>{event.location || getCaseField(event, 'court_name') || 'N/A'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="filter-controls bottom-controls">
          <div className="filter-group">
            <span>Rows per page</span>
            <select
              value={limit}
              onChange={(event) => {
                const next = event.target.value === 'all' ? 'all' : Number(event.target.value)
                handleLimitChange(next)
              }}
            >
              <option value={10}>10</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value="all">All</option>
            </select>
          </div>

          <div className="page-group">
            <button type="button" className="page-button" onClick={() => handlePageChange(page - 1)} disabled={page <= 1 || limit === 'all'}>
              Prev
            </button>
            <span>
              Page {limit === 'all' ? 1 : page} of {totalPages}
            </span>
            <button type="button" className="page-button" onClick={() => handlePageChange(page + 1)} disabled={limit === 'all' || page >= totalPages}>
              Next
            </button>
          </div>

          <div className="summary-group">
            <span>{filteredEvents.length} documents shown</span>
            <span>• Total documents: {total}</span>
          </div>
        </div>


        <p className="status">{status}</p>
      </section>
    </main>
  )
}

export default App
