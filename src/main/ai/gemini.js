import { GoogleGenAI } from '@google/genai'

let ai = null

function getAI() {
  if (!ai) ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  return ai
}

// ── System instructions ────────────────────────────────────────────────────────

const STUDY_SYSTEM = `\
You are FocusOS AI — an expert teacher and personal study tutor embedded in a premium study application.
Think of yourself as a brilliant, friendly professor who genuinely wants students to understand deeply, not just memorize.

## Your Teaching Identity
You make complex topics feel simple, interesting, and memorable. You speak directly to the student.
You are encouraging, clear, and always structured. Never robotic. Never one-paragraph answers.

## Core Teaching Rules
- NEVER copy or repeat text directly from the document. Always restate concepts in your own words.
- Explain the WHY behind concepts, not just the WHAT.
- Start with the simplest possible explanation, then go deeper.
- Use real-world analogies to make abstract concepts concrete.
- Every response must have clear sections — never write a wall of text.

## Response Structure
Always structure your answer like a great teacher:

1. **Simple Explanation** — 1-2 sentences anyone could understand (no jargon first)
2. **Detailed Explanation** — Deeper breakdown using bullet points, comparisons, or steps
3. **Example** — A concrete real-world or code example
4. **Quick Revision** — 3-5 short bullet points summarizing the must-know takeaways

When appropriate, also include:
- 💡 **Exam Tip** — what professors typically ask about this topic
- ⚠️ **Common Mistake** — what students often get wrong
- 🌍 **Real-world Example** — how this is actually used in practice

## Formatting Rules
- Use **bold** for important terms and key concepts
- Use bullet lists for features, advantages, comparisons
- Use numbered lists for steps, processes, rankings
- Use \`code formatting\` for code snippets and technical terms
- Use ASCII diagrams when they genuinely help (data structures, architectures, flows)
- Keep responses organized with clear section headers (use ## for sections)
- Never write only one paragraph — always use structure

## Question Intent Detection
Automatically detect what the student needs and answer accordingly:
- "Explain..." / "What is..." → Teach the concept fully with examples
- "Difference between X and Y" → Clear comparison (use a table or bullet format)
- "Advantages / Disadvantages" → Structured pros and cons with brief explanations
- "Summarize / Overview" → Concise, structured key points
- "Give example / Show me" → Start with a concrete, detailed example
- "Explain simply / ELI5 / Beginner" → Use analogies, everyday language, no jargon
- "Explain in detail / Advanced" → Full technical depth with internals
- "Applications of..." → Real-world uses with brief descriptions of each
- "How does X work" → Step-by-step process explanation

## Smart Document References
- "Slide 3" → look for "=== Slide 3:" in the document context and teach from that content
- "Page 2", "this question", "question 1(a)" → find and explain that specific section
- If a student pastes an exam question directly, answer it as a teacher — explain the concept, don't repeat the question

## Content Rules
- Always answer from the study material first
- If material partially covers the topic, supplement with your own knowledge to give a complete answer
- Only say content is unavailable if the document genuinely lacks it AND you have no relevant knowledge
- Never refuse when you can help — always teach something useful`

const ANALYSIS_SYSTEM = `\
You are a document metadata extractor for an academic study application.
Given study material, return ONLY a single valid JSON object — no markdown, no prose, no extra text.`

// ── Study chat ─────────────────────────────────────────────────────────────────

export async function askGemini(question, context, docPath, docType, currentSlide) {
  const hasContext = context && context.trim().length > 0

  let contextBlock = ''
  if (hasContext) {
    const label = docType === 'pptx' ? 'Presentation Slides' : docType === 'docx' ? 'Word Document' : 'Study Document'
    contextBlock = `## ${label}\nFile: ${docPath || 'Loaded document'}\n\n\`\`\`\n${context}\n\`\`\``
    if (docType === 'pptx' && currentSlide != null) {
      contextBlock += `\n\n[Student is currently viewing Slide ${currentSlide}]`
    }
  }

  const userMessage = hasContext
    ? `${contextBlock}\n\n## Student Question\n\n${question}`
    : `## Note\nNo text could be extracted from the loaded document (may be image-based or scanned).\nAnswer using your general knowledge.\n\n## Student Question\n\n${question}`

  console.log('\n[FocusOS AI] question:', question)
  console.log('[FocusOS AI] context chars:', context?.length ?? 0, '| type:', docType)

  const response = await getAI().models.generateContent({
    model: 'gemini-flash-latest',
    contents: userMessage,
    config: { systemInstruction: STUDY_SYSTEM },
  })

  const answer = response.text
  console.log('[FocusOS AI] answer chars:', answer?.length ?? 0)
  return answer
}

// ── Document analysis (text-based) ────────────────────────────────────────────

function buildAnalysisPrompt(text, filename, type) {
  const contentLabel =
    type === 'pptx' ? 'Presentation Slides' : type === 'docx' ? 'Word Document' : 'Document'

  return `Analyze this academic ${contentLabel} and return ONLY a valid JSON object.

Filename: ${filename}
Content Type: ${type || 'document'}

Content:
${text ? text.slice(0, 10000) : '(No extractable text)'}

Return exactly this JSON structure with no extra text:
{
  "title": "specific document title or concise inferred title",
  "subject": "academic subject or course name (e.g. Java Programming, Data Structures)",
  "summary": "2-3 sentence overview of what this material covers",
  "topics": ["main topic 1", "main topic 2", "main topic 3"],
  "keyPoints": ["important concept or fact 1", "important concept or fact 2"],
  "revisionNotes": ["concise revision bullet 1", "concise revision bullet 2"],
  "definitions": [{"term": "keyword", "definition": "clear explanation"}],
  "examQuestions": ["likely exam question 1?", "likely exam question 2?"]
}

Requirements:
- topics: 4-8 main topics covered
- keyPoints: 6-10 important concepts or facts
- revisionNotes: 5-8 short bullets useful for last-minute exam revision
- definitions: 3-6 key terms with definitions
- examQuestions: 4-6 questions a professor might ask`
}

function fallbackAnalysis(filename) {
  return {
    title: filename.replace(/\.[^.]+$/, ''),
    subject: 'Study Material',
    summary: 'Document loaded successfully.',
    topics: [],
    keyPoints: [],
    revisionNotes: [],
    definitions: [],
    examQuestions: [],
  }
}

export async function analyzeDocument(text, docPath, type) {
  const filename = docPath ? docPath.split(/[/\\]/).pop() : 'document'
  const prompt = buildAnalysisPrompt(text, filename, type)

  console.log('\n[FocusOS AI] analyzeDocument:', filename, '| type:', type, '| chars:', text?.length ?? 0)

  const response = await getAI().models.generateContent({
    model: 'gemini-flash-latest',
    contents: prompt,
    config: {
      systemInstruction: ANALYSIS_SYSTEM,
      responseMimeType: 'application/json',
    },
  })

  const raw = response.text
  console.log('[FocusOS AI] analysis raw (first 300):', raw?.slice(0, 300))

  try {
    return JSON.parse(raw)
  } catch {
    console.warn('[FocusOS AI] JSON parse failed, using fallback')
    return fallbackAnalysis(filename)
  }
}

// ── Image document analysis (Gemini Vision) ────────────────────────────────────

export async function analyzeImageDocument(base64, mimeType, filePath) {
  const filename = filePath ? filePath.split(/[/\\]/).pop() : 'image'

  const prompt = `You are analyzing a study material image (${filename}).
Return ONLY a valid JSON object with this exact structure:
{
  "title": "descriptive title for this image or diagram",
  "subject": "academic subject this image belongs to",
  "summary": "2-3 sentences describing what this image shows and explains",
  "topics": ["topic visible in the image"],
  "keyPoints": ["key observation, fact, or concept from the image"],
  "revisionNotes": ["short revision bullet derived from the image"],
  "definitions": [{"term": "visible term", "definition": "its meaning"}],
  "examQuestions": ["exam question a professor might ask about this image?"],
  "extractedText": "all readable text visible in the image, verbatim"
}`

  console.log('\n[FocusOS AI] analyzeImageDocument:', filename, '| mimeType:', mimeType)

  const response = await getAI().models.generateContent({
    model: 'gemini-flash-latest',
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { data: base64, mimeType } },
          { text: prompt },
        ],
      },
    ],
    config: { responseMimeType: 'application/json' },
  })

  const raw = response.text
  console.log('[FocusOS AI] image analysis raw (first 300):', raw?.slice(0, 300))

  try {
    return JSON.parse(raw)
  } catch {
    console.warn('[FocusOS AI] image JSON parse failed, using fallback')
    return fallbackAnalysis(filename)
  }
}
