import fs from 'fs'
import { PDFParse } from 'pdf-parse'

export async function extractPDFText(pdfPath) {
  const buffer = fs.readFileSync(pdfPath)
  const parser = new PDFParse({ data: buffer })
  const result = await parser.getText()
  return result.text
}
