const EMPTY_DOC = {
  path: '',
  text: '',
  type: 'unknown',
  status: 'EMPTY',
  loadedAt: null,
  analysis: null,
}

let currentDocument = { ...EMPTY_DOC }

// Per-document question → answer cache for the currently active document.
// Swapped out (not wiped) when switching to a document that already has its
// own cache below, so revisiting a document keeps its previously answered
// questions instant.
let currentQuestionCache = new Map()

// path -> { text, type, analysis, slides, html, questionCache }
// Holds every document analyzed this session so re-opening one never
// re-extracts text or re-runs AI analysis. Capped with LRU eviction so a
// long session opening many large presentations (embedded images, etc.)
// doesn't grow memory usage without bound.
const documentCache = new Map()
const MAX_CACHED_DOCUMENTS = 8

function normalizeQuestion(question) {
  return String(question || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

export function getCachedAnswer(question) {
  return currentQuestionCache.get(normalizeQuestion(question))
}

export function setCachedAnswer(question, answer) {
  currentQuestionCache.set(normalizeQuestion(question), answer)
}

// Returns the cached { text, type, analysis, slides, html } for a path that
// has already been analyzed this session, or undefined if it hasn't.
export function getCachedDocument(path) {
  const entry = documentCache.get(path)
  if (entry) {
    // Refresh recency for LRU eviction (Map preserves insertion order).
    documentCache.delete(path)
    documentCache.set(path, entry)
  }
  return entry
}

// Stores a freshly-analyzed document's text/analysis for reuse on future
// opens of the same file. Evicts the least-recently-used document once the
// cache grows past MAX_CACHED_DOCUMENTS.
export function cacheDocumentResult(path, { text, type, analysis, slides = null, html = null }) {
  const existing = documentCache.get(path)
  const questionCache = existing?.questionCache || currentQuestionCache
  documentCache.delete(path)
  documentCache.set(path, { text, type, analysis, slides, html, questionCache })

  while (documentCache.size > MAX_CACHED_DOCUMENTS) {
    const oldestKey = documentCache.keys().next().value
    documentCache.delete(oldestKey)
  }
}

export function setCurrentDocument(path, text, type = 'unknown') {
  const cached = documentCache.get(path)
  currentQuestionCache = cached?.questionCache || new Map()

  currentDocument = {
    path,
    text,
    type,
    status: 'READY',
    loadedAt: new Date(),
    analysis: cached?.analysis ?? currentDocument.analysis,
  }
}

export function setLoading(path) {
  currentDocument = { ...EMPTY_DOC, path, status: 'LOADING' }
  currentQuestionCache = new Map()
}

export function setAnalysis(analysis) {
  currentDocument = { ...currentDocument, analysis }
}

export function getCurrentDocument() {
  return currentDocument
}

export function clearCurrentDocument() {
  currentDocument = { ...EMPTY_DOC }
  currentQuestionCache = new Map()
}
