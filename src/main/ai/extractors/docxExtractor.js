import fs from 'fs'
import mammoth from 'mammoth'

export async function extractDOCXContent(filePath) {
  const buffer = fs.readFileSync(filePath)

  const [htmlResult, textResult] = await Promise.all([
    mammoth.convertToHtml({ buffer }),
    mammoth.extractRawText({ buffer }),
  ])

  return {
    html: htmlResult.value,
    text: textResult.value,
  }
}
