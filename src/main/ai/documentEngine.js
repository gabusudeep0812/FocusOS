import path from 'path'
import fs from 'fs'
import { extractPDFText } from './pdfService.js'
import { extractPPTXSlides, slidesToText } from './extractors/pptxExtractor.js'
import { extractDOCXContent } from './extractors/docxExtractor.js'
import { analyzeDocument, analyzeImageDocument, fallbackAnalysis } from './gemini.js'
import { setCurrentDocument, setLoading, setAnalysis, getCachedDocument, cacheDocumentResult } from './documentStore.js'

export function getDocumentType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const map = {
    '.pdf': 'pdf',
    '.ppt': 'pptx',
    '.pptx': 'pptx',
    '.doc': 'docx',
    '.docx': 'docx',
    '.png': 'image',
    '.jpg': 'image',
    '.jpeg': 'image',
    '.webp': 'image',
  }
  return map[ext] || 'unknown'
}

const IMAGE_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

// AI analysis (network/quota/API issues) must never block a document from
// opening — text/slide/image extraction already succeeded by the time this
// runs, so the document is still fully viewable even without AI insights.
async function safeAnalyzeDocument(text, filePath, type) {
  try {
    return await analyzeDocument(text, filePath, type)
  } catch (err) {
    console.warn('[AI] Document analysis failed, opening without AI insights:', err.message)
    return fallbackAnalysis(path.basename(filePath))
  }
}

async function safeAnalyzeImage(base64, mimeType, filePath) {
  try {
    return await analyzeImageDocument(base64, mimeType, filePath)
  } catch (err) {
    console.warn('[AI] Image analysis failed, opening without AI insights:', err.message)
    return fallbackAnalysis(path.basename(filePath))
  }
}

export async function processDocument(filePath) {
  const type = getDocumentType(filePath)

  const cached = getCachedDocument(filePath)
  if (cached) {
    console.log('\n========== PROCESS DOCUMENT (cached) ==========')
    console.log('Path:', filePath)
    console.log('Already analyzed this session — reusing cached text and analysis, skipping re-analysis')
    console.log('========================================\n')
    setCurrentDocument(filePath, cached.text, cached.type)
    return { type: cached.type, text: cached.text, analysis: cached.analysis, slides: cached.slides, html: cached.html }
  }

  setLoading(filePath)

  let text = ''
  let slides = null
  let html = null
  let analysis = null

  console.log('\n========== PROCESS DOCUMENT ==========')
  console.log('Path:', filePath)
  console.log('Type:', type)

  try {
    if (type === 'pdf') {
      text = await extractPDFText(filePath)
      console.log('PDF text chars:', text?.length ?? 0)
      setCurrentDocument(filePath, text, type)
      analysis = await safeAnalyzeDocument(text, filePath, type)
    } else if (type === 'pptx') {
      slides = await extractPPTXSlides(filePath)
      text = slidesToText(slides)
      console.log('PPTX slides:', slides.length, '| text chars:', text.length)
      setCurrentDocument(filePath, text, type)
      analysis = await safeAnalyzeDocument(text, filePath, type)
    } else if (type === 'docx') {
      const result = await extractDOCXContent(filePath)
      html = result.html
      text = result.text
      console.log('DOCX html chars:', html?.length ?? 0, '| text chars:', text?.length ?? 0)
      setCurrentDocument(filePath, text, type)
      analysis = await safeAnalyzeDocument(text, filePath, type)
    } else if (type === 'image') {
      const ext = path.extname(filePath).toLowerCase()
      const mimeType = IMAGE_MIME[ext] || 'image/jpeg'
      const buffer = fs.readFileSync(filePath)
      const base64 = buffer.toString('base64')
      console.log('Image:', mimeType, '| size:', buffer.length, 'bytes')
      analysis = await safeAnalyzeImage(base64, mimeType, filePath)
      text = analysis?.extractedText || analysis?.summary || ''
      setCurrentDocument(filePath, text, type)
    } else {
      console.log('Unsupported type:', type)
      return { type, text: '', analysis: null, slides: null, html: null }
    }

    if (analysis) setAnalysis(analysis)
    console.log('Analysis title:', analysis?.title)
    console.log('========================================\n')

    cacheDocumentResult(filePath, { text, type, analysis, slides, html })
    return { type, text, analysis, slides, html }
  } catch (err) {
    console.error(`[DocumentEngine] processDocument failed for "${filePath}" (type: ${type}):`, err)
    setCurrentDocument(filePath, '')
    throw err
  }
}
