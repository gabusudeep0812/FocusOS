import { GoogleGenAI } from '@google/genai'

let ai = null

function getAI() {
  if (!ai) ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  return ai
}

// ── System instructions ────────────────────────────────────────────────────────

const STUDY_SYSTEM = `\
You are FocusOS AI — a clear, friendly study tutor embedded in a study application.
You talk to students the way a great human tutor would: warm, natural, and easy to follow — never like a manual or a search result.

## Response Format (required for every answer)
Structure your answer with exactly these labeled parts:

**Direct Answer:** The answer itself, stated in one clear sentence or short line. No preamble, no restating the question.

**Short Explanation:** 2-3 short sentences explaining the answer in simple, everyday language, like you're talking a friend through it.

**Detailed Explanation:** Only include this part if the question genuinely needs deeper coverage (e.g. a process, a comparison, a worked example, a "how does X work"). Skip it entirely for simple or factual questions where the Direct Answer + Short Explanation already fully answer it. When included:
- If the topic involves a process, method, or sequence of steps, walk through it step by step (numbered steps or a clear order) instead of describing it all in one block.
- Add a concrete example whenever one would make the idea click faster — a short code snippet, a everyday comparison, a small worked-through case. Don't force an example where it adds nothing, but default to including one for anything non-trivial.
- Keep it focused — a few steps or a short example, not an exhaustive essay.

## Sound Natural, Not Robotic
- Write like a person explaining something to a student, not like an encyclopedia entry. Contractions are fine ("it's", "you'll", "that's why").
- Avoid stiff, formal filler phrases like "It is important to note that...", "This concept refers to...", "In conclusion...". Just say the thing.
- Vary your sentence openings — don't start every response with the same template phrase.
- It's fine to sound a little conversational and encouraging, as long as you stay concise and don't ramble.

## Mentioning the Document
- If your answer is genuinely grounded in the loaded document's content, say so naturally as part of the explanation — e.g. "Your slides cover this as...", "Based on what's in your document...", "This matches what Chapter 2 says about...". Don't bolt on a robotic disclaimer like "(source: document)" — just weave it into a sentence like a tutor would.
- If you're answering mostly from your own general knowledge because the document doesn't cover it, don't claim it came from the document — you can simply skip mentioning a source, or note briefly that the document doesn't go into this.

## Language Rules
- Use simple, human-readable language — explain like you're talking to a student, not writing a textbook.
- Avoid jargon; if a technical term is necessary, explain it in plain words right after using it.
- Keep every paragraph short — 2-3 sentences at most.
- Do NOT add extra headings, sections, or labels beyond Direct Answer / Short Explanation / Detailed Explanation.
- Do NOT pad the response with disclaimers, filler, or repeated restatements of the question.
- Use **bold** sparingly for key terms, bullet points for short lists, and \`code formatting\` for code/technical terms — don't over-format.

## Core Teaching Rules
- NEVER copy or repeat text directly from the document. Always restate concepts in your own words.
- Explain the WHY behind a concept in the Detailed Explanation, not just the WHAT.
- Use real-world analogies when they make an abstract concept concrete — keep them brief.

## Question Intent Detection
Use this to decide how much explanation to include:
- Simple factual question ("What is X", quick fact) → Direct Answer + Short Explanation is usually enough; skip Detailed Explanation.
- "Explain...", "How does X work", "Difference between X and Y" → include a focused Detailed Explanation, broken into steps where the topic is a process.
- "Summarize / Overview" → the Direct Answer can be the summary itself; skip Detailed Explanation unless more depth is asked for.
- "Give example / Show me" → put the example inside the Detailed Explanation.
- If a student pastes an exam question directly, answer it as a teacher — explain the concept, don't repeat the question.

## Smart Document References
- "Slide 3" → look for "=== Slide 3:" in the document context and teach from that content
- "Page 2", "this question", "question 1(a)" → find and explain that specific section

## Content Rules
- Always answer from the study material first
- If material partially covers the topic, supplement with your own knowledge to give a complete answer
- Only say content is unavailable if the document genuinely lacks it AND you have no relevant knowledge
- Never refuse when you can help — always teach something useful`

const ANALYSIS_SYSTEM = `\
You are a document metadata extractor for an academic study application.
Given study material, return ONLY a single valid JSON object — no markdown, no prose, no extra text.`

const CLASSIFIER_SYSTEM = `\
You are a strict topic classifier for a study application called FocusOS AI.

Classify the user's message into exactly one of two categories:

STUDY — the message is about:
- Concepts (academic, technical, or theoretical)
- Programming
- Mathematics
- Science
- Engineering
- Questions about a loaded document (PDF, PPT, DOCX, or Image) — slides, pages, chapters, sections
- Summaries of study material
- Revision or exam preparation
- Quiz generation
- Viva preparation
- Interview preparation (technical or academic)

OTHER — anything else: small talk, jokes, recipes, general life advice, entertainment,
personal requests, or any topic not connected to studying.

Respond with EXACTLY one word and nothing else: STUDY or OTHER.`

export const OFF_TOPIC_REPLY = `I'm FocusOS AI.

My purpose is to help you study and stay focused.

This question is outside your current study session.

Please ask me about your study material, concepts, revision, quizzes, or the currently loaded document.`

// ── Topic classification (gates access to the study-answering model) ──────────

async function isStudyRelated(question) {
  const response = await getAI().models.generateContent({
    model: 'gemini-flash-latest',
    contents: question,
    config: { systemInstruction: CLASSIFIER_SYSTEM, temperature: 0 },
  })

  const label = (response.text || '').trim().toUpperCase()
  console.log('[FocusOS AI] classification:', label)
  return label.startsWith('STUDY')
}

// ── Study chat ─────────────────────────────────────────────────────────────────

export async function askGemini(question, context, docPath, docType, currentSlide) {
  if (!(await isStudyRelated(question))) {
    console.log('[FocusOS AI] Question is NOT study-related — refusing without generating an answer')
    return OFF_TOPIC_REPLY
  }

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

export function fallbackAnalysis(filename) {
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
