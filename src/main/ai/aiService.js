import { askGemini } from './gemini.js'
import { processDocument as engineProcess } from './documentEngine.js'
import { getCurrentDocument } from './documentStore.js'

// Unified document processor — handles PDF, PPTX, DOCX, images
export async function processDocument(filePath) {
  return await engineProcess(filePath)
}

// Backward-compat alias (called by old load-pdf IPC)
export async function loadPDF(pdfPath) {
  return await engineProcess(pdfPath)
}

export async function askCurrentPDF(question, currentSlide) {
  const doc = getCurrentDocument()

  console.log('\n========== ASK AI ==========')
  console.log('Question    :', question)
  console.log('Doc status  :', doc.status)
  console.log('Doc type    :', doc.type)
  console.log('Doc path    :', doc.path || '(none)')
  console.log('Text length :', doc.text?.length ?? 0)

  if (doc.status === 'LOADING') {
    return 'The document is still being prepared. Please wait a moment and try again.'
  }
  if (doc.status === 'EMPTY') {
    return 'No document is loaded. Please open a study document from the sidebar first.'
  }

  return await askGemini(question, doc.text || '', doc.path, doc.type, currentSlide)
}
