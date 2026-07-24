import { useState, useCallback, useEffect, useRef } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'

import 'react-pdf/dist/Page/TextLayer.css'
import 'react-pdf/dist/Page/AnnotationLayer.css'

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

const SCALE_STEP = 0.15
const SCALE_MIN = 0.4
const SCALE_MAX = 3.0

function ToolBtn({ onClick, disabled, children, title, style = {} }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      style={{
        width: 30, height: 30, border: 'none', borderRadius: 7,
        background: disabled ? 'rgba(255,255,255,0.03)' : 'rgba(59,130,246,0.12)',
        color: disabled ? '#334155' : '#93c5fd',
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 16, fontWeight: 700,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.12s', flexShrink: 0,
        ...style,
      }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = 'rgba(59,130,246,0.2)' }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = 'rgba(59,130,246,0.12)' }}
    >
      {children}
    </button>
  )
}

function PDFViewer({ file }) {
  const [fileData, setFileData]         = useState(null)
  const [numPages, setNumPages]         = useState(null)
  const [pageNumber, setPageNumber]     = useState(1)
  const [scale, setScale]               = useState(1.2)
  const [bufferLoading, setBufferLoading] = useState(false)
  const [bufferError, setBufferError]   = useState(null)
  const [docError, setDocError]         = useState(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!file) { setFileData(null); setNumPages(null); setPageNumber(1); setDocError(null); setBufferError(null); return }
    setBufferLoading(true); setBufferError(null); setDocError(null); setFileData(null); setNumPages(null); setPageNumber(1)
    window.api.readFileBuffer(file)
      .then((uint8arr) => { setFileData({ data: uint8arr }); setBufferLoading(false) })
      .catch((err) => { setBufferError('Could not read file: ' + (err?.message ?? String(err))); setBufferLoading(false) })
  }, [file])

  const onDocumentLoadSuccess = useCallback(({ numPages }) => { setNumPages(numPages); setPageNumber(1); setDocError(null) }, [])
  const onDocumentLoadError   = useCallback((err) => { setDocError('PDF rendering failed: ' + (err?.message ?? String(err))) }, [])

  const prevPage  = () => setPageNumber((p) => Math.max(1, p - 1))
  const nextPage  = () => setPageNumber((p) => Math.min(numPages ?? p, p + 1))
  const zoomIn    = () => setScale((s) => Math.min(SCALE_MAX, +(s + SCALE_STEP).toFixed(2)))
  const zoomOut   = () => setScale((s) => Math.max(SCALE_MIN, +(s - SCALE_STEP).toFixed(2)))
  const resetZoom = () => setScale(1.2)

  if (!file) return (
    <div style={styles.center}>
      <div style={{ fontSize: 52, filter: 'grayscale(0.3)' }}>📄</div>
      <p style={{ fontSize: 14, margin: '8px 0 0', color: '#475569' }}>Select a PDF to begin</p>
    </div>
  )

  if (bufferLoading) return (
    <div style={styles.center}>
      <div style={styles.spinner} />
      <p style={{ color: '#475569', marginTop: 14, fontSize: 13 }}>Reading file…</p>
    </div>
  )

  if (bufferError) return (
    <div style={styles.center}>
      <p style={{ fontSize: 32 }}>⚠️</p>
      <p style={{ color: '#f87171', fontSize: 13, maxWidth: 380, textAlign: 'center', lineHeight: 1.6 }}>{bufferError}</p>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.toolGroup}>
          <ToolBtn onClick={prevPage} disabled={pageNumber <= 1} title="Previous page">‹</ToolBtn>
          <div style={styles.pageLabel}>
            <span style={{ color: '#F8FAFC', fontWeight: '600' }}>{numPages ? pageNumber : '…'}</span>
            <span style={{ color: '#334155', margin: '0 3px' }}>/</span>
            <span style={{ color: '#64748b' }}>{numPages ?? '…'}</span>
          </div>
          <ToolBtn onClick={nextPage} disabled={!numPages || pageNumber >= numPages} title="Next page">›</ToolBtn>
        </div>

        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.07)' }} />

        <div style={styles.toolGroup}>
          <ToolBtn onClick={zoomOut} disabled={scale <= SCALE_MIN} title="Zoom out">−</ToolBtn>
          <button onClick={resetZoom} style={styles.zoomBtn} title="Reset zoom">
            {Math.round(scale * 100)}%
          </button>
          <ToolBtn onClick={zoomIn} disabled={scale >= SCALE_MAX} title="Zoom in">+</ToolBtn>
        </div>
      </div>

      {/* Canvas */}
      <div ref={containerRef} style={styles.canvas}>
        {docError ? (
          <div style={styles.center}>
            <p style={{ fontSize: 32 }}>⚠️</p>
            <p style={{ color: '#f87171', fontSize: 13, maxWidth: 380, textAlign: 'center' }}>{docError}</p>
          </div>
        ) : (
          <Document
            file={fileData}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={<div style={styles.center}><div style={styles.spinner} /><p style={{ color: '#475569', marginTop: 14, fontSize: 13 }}>Rendering PDF…</p></div>}
            error={null}
          >
            <Page
              pageNumber={pageNumber} scale={scale}
              renderTextLayer renderAnnotationLayer
              loading={<div style={{ padding: 20, color: '#475569', fontSize: 13 }}>Rendering page…</div>}
              error={<div style={{ padding: 20, color: '#f87171', fontSize: 13 }}>Failed to render page {pageNumber}.</div>}
            />
          </Document>
        )}
      </div>
    </div>
  )
}

const styles = {
  center: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', height: '100%', gap: 10, color: '#94A3B8',
  },
  spinner: {
    width: 32, height: 32,
    border: '2.5px solid rgba(255,255,255,0.06)',
    borderTop: '2.5px solid #3B82F6',
    borderRadius: '50%', animation: 'spin 0.8s linear infinite',
  },
  toolbar: {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
    padding: '8px 16px',
    background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)',
    flexShrink: 0,
  },
  toolGroup: { display: 'flex', alignItems: 'center', gap: 6 },
  pageLabel: {
    display: 'flex', alignItems: 'center',
    minWidth: 64, justifyContent: 'center',
    fontSize: 13, fontVariantNumeric: 'tabular-nums',
  },
  zoomBtn: {
    minWidth: 52, padding: '0 8px', height: 28,
    border: '1px solid rgba(255,255,255,0.08)', borderRadius: 7,
    background: 'rgba(255,255,255,0.04)', color: '#94A3B8',
    fontSize: 12, cursor: 'pointer', fontVariantNumeric: 'tabular-nums',
    transition: 'all 0.12s',
  },
  canvas: {
    flex: 1, overflowY: 'auto', overflowX: 'auto',
    display: 'flex', justifyContent: 'center',
    padding: '24px 16px', background: '#0d1424',
  },
}

export default PDFViewer
