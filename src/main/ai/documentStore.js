const EMPTY_DOC = {
  path: '',
  text: '',
  type: 'unknown',
  status: 'EMPTY',
  loadedAt: null,
  analysis: null,
}

let currentDocument = { ...EMPTY_DOC }

export function setCurrentDocument(path, text, type = 'unknown') {
  currentDocument = {
    path,
    text,
    type,
    status: 'READY',
    loadedAt: new Date(),
    analysis: currentDocument.analysis,
  }
}

export function setLoading(path) {
  currentDocument = { ...EMPTY_DOC, path, status: 'LOADING' }
}

export function setAnalysis(analysis) {
  currentDocument = { ...currentDocument, analysis }
}

export function getCurrentDocument() {
  return currentDocument
}

export function clearCurrentDocument() {
  currentDocument = { ...EMPTY_DOC }
}
