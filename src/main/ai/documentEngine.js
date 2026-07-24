import path from 'path'
import fs from 'fs'
import { extractPDFText } from './pdfService.js'
import { extractPPTXSlides, slidesToText } from './extractors/pptxExtractor.js'
import { extractDOCXContent } from './extractors/docxExtractor.js'
import { analyzeDocument, analyzeImageDocument } from './gemini.js'
import { setCurrentDocument, setLoading, setAnalysis } from './documentStore.js'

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

export async function processDocument(filePath) {
  const type = getDocumentType(filePath)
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
      analysis = await analyzeDocument(text, filePath, type)
    } else if (type === 'pptx') {
      slides = await extractPPTXSlides(filePath)
      text = slidesToText(slides)
      console.log('PPTX slides:', slides.length, '| text chars:', text.length)
      setCurrentDocument(filePath, text, type)
      analysis = await analyzeDocument(text, filePath, type)
    } else if (type === 'docx') {
      const result = await extractDOCXContent(filePath)
      html = result.html
      text = result.text
      console.log('DOCX html chars:', html?.length ?? 0, '| text chars:', text?.length ?? 0)
      setCurrentDocument(filePath, text, type)
      analysis = await analyzeDocument(text, filePath, type)
    } else if (type === 'image') {
      const ext = path.extname(filePath).toLowerCase()
      const mimeType = IMAGE_MIME[ext] || 'image/jpeg'
      const buffer = fs.readFileSync(filePath)
      const base64 = buffer.toString('base64')
      console.log('Image:', mimeType, '| size:', buffer.length, 'bytes')
      analysis = await analyzeImageDocument(base64, mimeType, filePath)
      text = analysis?.extractedText || analysis?.summary || ''
      setCurrentDocument(filePath, text, type)
    } else {
      console.log('Unsupported type:', type)
      return { type, text: '', analysis: null, slides: null, html: null }
    }

    if (analysis) setAnalysis(analysis)
    console.log('Analysis title:', analysis?.title)
    console.log('========================================\n')

    return { type, text, analysis, slides, html }
  } catch (err) {
    console.error('processDocument error:', err)
    setCurrentDocument(filePath, '')
    throw err
  }
}
