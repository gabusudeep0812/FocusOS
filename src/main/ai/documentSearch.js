// Attempts to answer a question directly from the document's already-computed
// analysis (title, summary, topics, keyPoints, revisionNotes, definitions)
// without calling Gemini. Returns null when nothing in the stored analysis
// directly answers the question, so the caller can fall back to Gemini.

function matchesAny(question, patterns) {
  return patterns.some((p) => p.test(question))
}

function findDefinitionMatch(question, definitions) {
  if (!Array.isArray(definitions)) return null
  for (const entry of definitions) {
    const term = entry?.term?.trim()
    if (!term) continue
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const termPattern = new RegExp(`\\b${escaped}\\b`, 'i')
    if (termPattern.test(question)) return entry
  }
  return null
}

// Matches the same Direct Answer / Short Explanation / Detailed Explanation
// format used for Gemini-generated answers, so every answer looks consistent
// regardless of which code path produced it. The document is mentioned
// naturally inside "short" rather than as a separate technical footer.
function formatAnswer({ direct, short, detailed }) {
  let out = `**Direct Answer:** ${direct}\n\n**Short Explanation:** ${short}`
  if (detailed) out += `\n\n**Detailed Explanation:** ${detailed}`
  return out
}

export function searchDocumentForAnswer(question, doc) {
  const analysis = doc?.analysis
  if (!analysis) return null

  const q = String(question || '').trim().toLowerCase()
  if (!q) return null

  // "What is X?" / "Define X" / "meaning of X" — direct term lookup
  const looksLikeDefinitionAsk = matchesAny(q, [/\bwhat is\b/, /\bdefine\b/, /\bdefinition of\b/, /\bmeaning of\b/])
  if (looksLikeDefinitionAsk) {
    const match = findDefinitionMatch(q, analysis.definitions)
    if (match) {
      return formatAnswer({
        direct: `${match.term} — ${match.definition}`,
        short: `Your document defines ${match.term} exactly this way, so you can use it as-is for revision.`,
      })
    }
  }

  // Summary / overview requests
  const looksLikeSummaryAsk = matchesAny(q, [/\bsummar/, /\boverview\b/, /what.*(document|file|slides?|chapter).*about/, /what is this (document|file|pdf|ppt|presentation) about/])
  if (looksLikeSummaryAsk && analysis.summary) {
    const topics = Array.isArray(analysis.topics) && analysis.topics.length
      ? `Main topics:\n${analysis.topics.map((t) => `- ${t}`).join('\n')}`
      : ''
    const keyPoints = Array.isArray(analysis.keyPoints) && analysis.keyPoints.length
      ? `Key points:\n${analysis.keyPoints.map((k) => `- ${k}`).join('\n')}`
      : ''
    const detailed = [topics, keyPoints].filter(Boolean).join('\n\n') || null
    return formatAnswer({
      direct: analysis.summary,
      short: 'That\'s the overview your document already gave us when it was analyzed, so no need to re-read the whole thing.',
      detailed,
    })
  }

  // Revision / quick review requests
  const looksLikeRevisionAsk = matchesAny(q, [/\brevis/, /\bquick review\b/, /\bkey points\b/])
  if (looksLikeRevisionAsk && Array.isArray(analysis.revisionNotes) && analysis.revisionNotes.length) {
    return formatAnswer({
      direct: 'Here are the quick revision points for this document.',
      short: 'These are the must-know takeaways your document analysis already pulled out for you.',
      detailed: analysis.revisionNotes.map((n) => `- ${n}`).join('\n'),
    })
  }

  // "What topics does this cover?"
  const looksLikeTopicsAsk = matchesAny(q, [/\bmain topics\b/, /\btopics covered\b/, /what topics/])
  if (looksLikeTopicsAsk && Array.isArray(analysis.topics) && analysis.topics.length) {
    return formatAnswer({
      direct: `This document covers: ${analysis.topics.join(', ')}.`,
      short: 'Your document analysis already flagged these as the main topics, straight from what you loaded.',
    })
  }

  return null
}
