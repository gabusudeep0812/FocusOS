import fs from 'fs'
import { PDFParse } from 'pdf-parse'

export async function extractPDFText(pdfPath) {
  try {
    const buffer = fs.readFileSync(pdfPath)
    const parser = new PDFParse({ data: buffer })
    const result = await parser.getText()
    return result.text || ''
  } catch (err) {
    // Corrupted, encrypted, or otherwise unparseable PDF — don't fail the
    // whole document open over it. The PDF viewer renders the raw file
    // independently of this text extraction, so the document can still be
    // studied even without AI-extracted text.
    console.warn('[PDF] Failed to extract text:', err.message, '— continuing with empty text so the document can still open.')
    return ''
  }
}
