import fs from 'fs'
import mammoth from 'mammoth'

// Legacy .doc files use the old OLE binary format, which mammoth (built for
// modern .docx/zip files) can't parse. Rather than throwing and failing to
// open the file, recover whatever readable text we can find.

function scrapeReadableText(buffer) {
  const seen = new Set()
  const texts = []

  const addRun = (run) => {
    const cleaned = run.replace(/\s+/g, ' ').trim()
    if (cleaned.length >= 4 && /[a-zA-Z0-9]/.test(cleaned) && !seen.has(cleaned)) {
      seen.add(cleaned)
      texts.push(cleaned)
    }
  }

  const utf16 = buffer.toString('utf16le')
  for (const run of utf16.match(/[\x20-\x7E]{4,}/g) || []) addRun(run)

  const latin1 = buffer.toString('latin1')
  for (const run of latin1.match(/[\x20-\x7E]{6,}/g) || []) addRun(run)

  return texts
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function buildFallbackContent(recoveredTexts, note) {
  const notice = `<p><em>${escapeHtml(note)}</em></p>`
  const body = recoveredTexts.length
    ? recoveredTexts.map((line) => `<p>${escapeHtml(line)}</p>`).join('')
    : '<p><em>No readable text could be recovered from this file.</em></p>'

  return { html: notice + body, text: recoveredTexts.join('\n') }
}

export async function extractDOCXContent(filePath) {
  const buffer = fs.readFileSync(filePath)

  // Modern .docx is a zip archive (starts with the "PK" signature).
  const isZip = buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b
  if (!isZip) {
    console.warn('[DOCX] Not a modern .docx container (legacy binary .doc?) — falling back to best-effort text recovery for', filePath)
    return buildFallbackContent(
      scrapeReadableText(buffer),
      'This is a legacy .doc file. Full formatting isn’t supported for this format, so the recovered text is shown instead.'
    )
  }

  try {
    const [htmlResult, textResult] = await Promise.all([
      mammoth.convertToHtml({ buffer }),
      mammoth.extractRawText({ buffer }),
    ])

    return {
      html: htmlResult.value,
      text: textResult.value,
    }
  } catch (err) {
    console.warn('[DOCX] Failed to parse as a valid Word document:', err.message, '— falling back to best-effort text recovery for', filePath)
    return buildFallbackContent(
      scrapeReadableText(buffer),
      'This file could not be parsed as a valid Word document, so the recovered text is shown instead.'
    )
  }
}
