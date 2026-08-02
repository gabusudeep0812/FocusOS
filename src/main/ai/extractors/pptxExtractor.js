import fs from 'fs'
import path from 'path'
import JSZip from 'jszip'

// ── Color helpers ──────────────────────────────────────────────────────────────

function hexToRgb(hex) {
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return [r, g, b]
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  )
}

function applyColorMods(hexColor, modsXml) {
  if (!modsXml) return '#' + hexColor
  let [r, g, b] = hexToRgb(hexColor)

  const lumMod = modsXml.match(/<a:lumMod val="(\d+)"/)
  const lumOff = modsXml.match(/<a:lumOff val="(\d+)"/)
  const shade = modsXml.match(/<a:shade val="(\d+)"/)
  const tint = modsXml.match(/<a:tint val="(\d+)"/)

  if (lumMod) { const f = parseInt(lumMod[1]) / 100000; r *= f; g *= f; b *= f }
  if (lumOff) { const f = parseInt(lumOff[1]) / 100000 * 255; r += f; g += f; b += f }
  if (shade)  { const f = parseInt(shade[1]) / 100000; r *= f; g *= f; b *= f }
  if (tint)   { const f = parseInt(tint[1]) / 100000; r += (255-r)*(1-f); g += (255-g)*(1-f); b += (255-b)*(1-f) }

  return rgbToHex(r, g, b)
}

// ── Theme ──────────────────────────────────────────────────────────────────────

async function parseTheme(zip) {
  const themeFiles = Object.keys(zip.files).filter((f) => /^ppt\/theme\/theme\d+\.xml$/.test(f))
  if (!themeFiles.length) return {}
  try {
    const xml = await zip.files[themeFiles[0]].async('text')
    const colors = {}
    const clrScheme = xml.match(/<a:clrScheme[^>]*>([\s\S]*?)<\/a:clrScheme>/)
    if (!clrScheme) return {}
    const cs = clrScheme[1]
    for (const role of ['dk1','lt1','dk2','lt2','accent1','accent2','accent3','accent4','accent5','accent6','hlink','folHlink']) {
      const rXml = cs.match(new RegExp(`<a:${role}[^>]*>([\\s\\S]*?)</a:${role}>`))
      if (!rXml) continue
      const srgb = rXml[1].match(/<a:srgbClr val="([0-9a-fA-F]{6})"/)
      const sys  = rXml[1].match(/<a:sysClr[^>]+lastClr="([0-9a-fA-F]{6})"/)
      if (srgb) colors[role] = '#' + srgb[1]
      else if (sys) colors[role] = '#' + sys[1]
    }
    return colors
  } catch { return {} }
}

function resolveSchemeColor(val, tc) {
  const map = {
    dk1:'#000000', lt1:'#ffffff', dk2:'#1f3864', lt2:'#eeece1',
    accent1:'#4472c4', accent2:'#ed7d31', accent3:'#a9d18e', accent4:'#ffc000',
    accent5:'#5b9bd5', accent6:'#70ad47', hlink:'#0563c1', folHlink:'#954f72',
    bg1:tc.lt1||'#ffffff', bg2:tc.lt2||'#eeece1',
    tx1:tc.dk1||'#000000', tx2:tc.dk2||'#1f3864', phClr:'#000000',
  }
  return (tc[val] || map[val]) || '#000000'
}

function parseColor(xml, tc) {
  if (!xml) return null
  // srgbClr with optional child mods
  const srgb1 = xml.match(/<a:srgbClr val="([0-9a-fA-F]{6})"[^>]*>([\s\S]*?)<\/a:srgbClr>/)
  const srgb2 = xml.match(/<a:srgbClr val="([0-9a-fA-F]{6})"[^/]*\/>/)
  if (srgb1) return applyColorMods(srgb1[1], srgb1[2])
  if (srgb2) return '#' + srgb2[1]
  // schemeClr
  const sc1 = xml.match(/<a:schemeClr val="([^"]+)"[^>]*>([\s\S]*?)<\/a:schemeClr>/)
  const sc2 = xml.match(/<a:schemeClr val="([^"]+)"[^/]*\/>/)
  if (sc1) { const base = resolveSchemeColor(sc1[1], tc); return applyColorMods(base.slice(1), sc1[2]) }
  if (sc2) return resolveSchemeColor(sc2[1], tc)
  // sysClr
  const sys = xml.match(/<a:sysClr[^>]+lastClr="([0-9a-fA-F]{6})"/)
  if (sys) return '#' + sys[1]
  // prstClr
  const pst = xml.match(/<a:prstClr val="([^"]+)"/)
  if (pst) {
    const PM = { black:'#000000', white:'#ffffff', red:'#ff0000', green:'#008000', blue:'#0000ff', yellow:'#ffff00', cyan:'#00ffff', magenta:'#ff00ff', gray:'#808080', orange:'#ffa500', purple:'#800080', darkBlue:'#00008b', darkRed:'#8b0000', lime:'#00ff00' }
    return PM[pst[1]] || '#000000'
  }
  return null
}

function parseFill(xml, tc) {
  if (!xml) return null
  if (/<a:noFill\b/.test(xml)) return null
  const solid = xml.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)
  if (solid) { const c = parseColor(solid[1], tc); return c ? { type: 'solid', color: c } : null }
  const grad = xml.match(/<a:gradFill[^>]*>([\s\S]*?)<\/a:gradFill>/)
  if (grad) {
    const stops = []
    const sr = /<a:gs pos="(\d+)">([\s\S]*?)<\/a:gs>/g
    let m
    while ((m = sr.exec(grad[1])) !== null) {
      const c = parseColor(m[2], tc)
      if (c) stops.push({ pos: parseInt(m[1]) / 100000, color: c })
    }
    const lin = grad[1].match(/<a:lin ang="(\d+)"/)
    const angle = lin ? parseInt(lin[1]) / 60000 : 90
    return stops.length ? { type: 'gradient', stops, angle } : null
  }
  return null
}

// ── Transform ─────────────────────────────────────────────────────────────────

function parseXfrm(xml) {
  const x = xml.match(/<[ap]:xfrm[^>]*>([\s\S]*?)<\/[ap]:xfrm>/)
  if (!x) return null
  const off = x[1].match(/<a:off x="(-?\d+)" y="(-?\d+)"/)
  const ext = x[1].match(/<a:ext cx="(\d+)" cy="(\d+)"/)
  if (!off || !ext) return null
  const rotAttr = x[0].match(/rot="(-?\d+)"/)
  return {
    x:   parseInt(off[1]),
    y:   parseInt(off[2]),
    cx:  parseInt(ext[1]),
    cy:  parseInt(ext[2]),
    rot: rotAttr ? parseInt(rotAttr[1]) / 60000 : 0,
  }
}

// ── Text body ─────────────────────────────────────────────────────────────────

function parseTxBody(txBodyXml, tc, defColor) {
  if (!txBodyXml) return { paragraphs: [], anchor: 'ctr', wrap: true }
  const bodyPr = txBodyXml.match(/<a:bodyPr([^>]*)/)
  const anchor = bodyPr ? ((bodyPr[1].match(/anchor="([^"]+)"/) || [])[1] || 'ctr') : 'ctr'
  const noWrap = bodyPr && /wrap="none"/.test(bodyPr[1])

  const paragraphs = []
  const pRe = /<a:p[\s>]([\s\S]*?)<\/a:p>/g
  let pMatch
  while ((pMatch = pRe.exec(txBodyXml)) !== null) {
    const pXml = pMatch[1]
    const pPrM = pXml.match(/<a:pPr([^>]*)[^/]*>/)
    const pPrA = pPrM ? pPrM[1] : ''
    const algnM = pPrA.match(/algn="([^"]+)"/)
    const alignMap = { l:'left', r:'right', ctr:'center', just:'justify', dist:'justify' }
    const align = algnM ? (alignMap[algnM[1]] || 'left') : 'left'

    // Default run props from paragraph props
    const defRPr = pXml.match(/<a:defRPr([^>]*)([\s\S]*?)<\/a:defRPr>/)
    let defSz = null, defBold = false, defColor2 = defColor
    if (defRPr) {
      const szM = defRPr[1].match(/\bsz="(\d+)"/)
      defSz = szM ? parseInt(szM[1]) / 100 : null
      defBold = /\bb="1"/.test(defRPr[1])
      const sf = (defRPr[2] || '').match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)
      if (sf) defColor2 = parseColor(sf[1], tc) || defColor
    }

    const runs = []
    // Parse <a:r> runs
    const rRe = /<a:r>([\s\S]*?)<\/a:r>/g
    let rM
    while ((rM = rRe.exec(pXml)) !== null) {
      const rXml = rM[1]
      const rPrM = rXml.match(/<a:rPr([^>]*)([\s\S]*?)<\/a:rPr>|<a:rPr([^/]*)?\/>/)
      const rPrA = rPrM ? (rPrM[1] || rPrM[3] || '') : ''
      const rPrBody = rPrM ? (rPrM[2] || '') : ''
      const szM2 = rPrA.match(/\bsz="(\d+)"/)
      const sf = rPrBody.match(/<a:solidFill>([\s\S]*?)<\/a:solidFill>/)
      const lat = rPrBody.match(/<a:latin typeface="([^"]+)"/)
      const tM = rXml.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/)
      if (!tM) continue
      const text = tM[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'")
      if (text === undefined) continue
      runs.push({
        text,
        fontSize:   szM2 ? parseInt(szM2[1]) / 100 : defSz,
        bold:       /\bb="1"/.test(rPrA) || defBold,
        italic:     /\bi="1"/.test(rPrA),
        underline:  /\bu="[^n][^"]*"/.test(rPrA),
        color:      sf ? (parseColor(sf[1], tc) || defColor2) : defColor2,
        fontFace:   lat ? lat[1] : null,
      })
    }

    // Line break
    const hasLineBreak = /<a:br[\s/>]/.test(pXml)
    if (runs.length > 0) {
      paragraphs.push({ runs, align, lineBreak: false })
    } else if (hasLineBreak) {
      paragraphs.push({ runs: [], align, lineBreak: true })
    }
  }
  return { paragraphs, anchor, wrap: !noWrap }
}

// ── Shapes ────────────────────────────────────────────────────────────────────

async function parseShapes(slideXml, rels, zip, tc) {
  const shapes = []

  // Text shapes
  const spRe = /<p:sp[\s>]([\s\S]*?)<\/p:sp>/g
  let spM
  while ((spM = spRe.exec(slideXml)) !== null) {
    const spXml = spM[1]
    const spPrM = spXml.match(/<p:spPr[^>]*>([\s\S]*?)<\/p:spPr>/)
    const xfrm = spPrM ? parseXfrm(spPrM[1]) : null

    // Also try to find xfrm directly if not in spPr
    const xfrmFinal = xfrm || parseXfrm(spXml)
    if (!xfrmFinal) continue

    const phM = spXml.match(/<p:ph[^>]*type="([^"]+)"/)
    const isTitle = phM ? /^(title|ctrTitle)$/.test(phM[1]) : false
    const isBody  = phM ? /^(body|subTitle|obj)$/.test(phM[1]) : false

    const fill = spPrM ? parseFill(spPrM[1], tc) : null

    const txBodyM = spXml.match(/<p:txBody>([\s\S]*?)<\/p:txBody>/)
    if (!txBodyM) {
      if (fill) shapes.push({ type: 'rect', ...xfrmFinal, fill })
      continue
    }

    // Default text color from slide theme
    const defFontColor = tc.dk1 || '#000000'
    const { paragraphs, anchor, wrap } = parseTxBody(txBodyM[1], tc, defFontColor)

    shapes.push({
      type: 'text',
      ...xfrmFinal,
      paragraphs,
      fill,
      anchor,
      wrap,
      isTitle,
      isBody,
    })
  }

  // Image shapes (p:pic)
  const picRe = /<p:pic[\s>]([\s\S]*?)<\/p:pic>/g
  let picM
  while ((picM = picRe.exec(slideXml)) !== null) {
    const picXml = picM[1]
    const spPrM = picXml.match(/<p:spPr[^>]*>([\s\S]*?)<\/p:spPr>/)
    const xfrm = spPrM ? parseXfrm(spPrM[1]) : parseXfrm(picXml)
    if (!xfrm) continue

    const blipM = picXml.match(/<a:blip\s+r:embed="([^"]+)"/)
    if (!blipM) continue

    const rId = blipM[1]
    const rel = rels[rId]
    if (!rel) continue

    // Resolve path: "../media/image1.png" relative to ppt/slides/ → ppt/media/image1.png
    let target = rel.target
    if (target.startsWith('../')) target = 'ppt/' + target.slice(3)
    else target = 'ppt/slides/' + target
    target = target.replace(/\/[^/]+\/\.\.\//g, '/') // normalize ..

    const mediaPath = Object.keys(zip.files).find((f) => f === target || f.replace(/\\/g, '/') === target)
    if (!mediaPath) continue

    try {
      const buf = await zip.files[mediaPath].async('uint8array')
      const ext = path.extname(mediaPath).toLowerCase()
      const mime = { '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.gif':'image/gif', '.svg':'image/svg+xml', '.webp':'image/webp' }[ext] || 'image/png'
      const b64 = Buffer.from(buf).toString('base64')
      shapes.push({ type: 'image', ...xfrm, src: `data:${mime};base64,${b64}` })
    } catch { /* skip unreadable */ }
  }

  // Graphic frames (tables + charts)
  const frameRe = /<p:graphicFrame[\s>]([\s\S]*?)<\/p:graphicFrame>/g
  let fM
  while ((fM = frameRe.exec(slideXml)) !== null) {
    const fXml = fM[1]
    const xfrm = parseXfrm(fXml)
    if (!xfrm) continue

    const tbl = fXml.match(/<a:tbl[\s>]([\s\S]*?)<\/a:tbl>/)
    if (tbl) {
      const rows = []
      const trRe = /<a:tr[^>]*>([\s\S]*?)<\/a:tr>/g
      let trM
      while ((trM = trRe.exec(tbl[1])) !== null) {
        const cells = []
        const tcRe = /<a:tc[\s>]([\s\S]*?)<\/a:tc>/g
        let tcM
        while ((tcM = tcRe.exec(trM[1])) !== null) {
          const cellXml = tcM[1]
          const hMerge = /hMerge="1"/.test(cellXml)
          const vMerge = /vMerge="1"/.test(cellXml)
          const gridSpanM = cellXml.match(/gridSpan="(\d+)"/)
          const txBodyM2 = cellXml.match(/<a:txBody>([\s\S]*?)<\/a:txBody>/)
          const { paragraphs: pars } = txBodyM2 ? parseTxBody(txBodyM2[1], tc, tc.dk1 || '#000000') : { paragraphs: [] }
          const tcPrM = cellXml.match(/<a:tcPr[^>]*>([\s\S]*?)<\/a:tcPr>/)
          const cellFill = tcPrM ? parseFill(tcPrM[1], tc) : null
          cells.push({ paragraphs: pars, fill: cellFill, gridSpan: gridSpanM ? parseInt(gridSpanM[1]) : 1, hMerge, vMerge })
        }
        rows.push(cells)
      }

      // Table header style
      const tblPrM = tbl[1].match(/<a:tblPr([^>]*)/)
      const firstRowBold = tblPrM && /firstRow="1"/.test(tblPrM[1])

      shapes.push({ type: 'table', ...xfrm, rows, firstRowBold: !!firstRowBold })
    } else {
      // Chart, SmartArt, or other embedded graphic we don't fully parse.
      // Show a labeled placeholder in its place instead of silently
      // dropping it, so its position on the slide is still visible.
      const isChart = /<c:chart\b/.test(fXml)
      shapes.push({ type: 'placeholder', ...xfrm, label: isChart ? '📊 Chart' : '🗂 Embedded Object' })
    }
  }

  return shapes
}

// ── Background ────────────────────────────────────────────────────────────────

async function parseBackground(slideXml, rels, zip, tc) {
  const bgPrM = slideXml.match(/<p:bgPr[^>]*>([\s\S]*?)<\/p:bgPr>/)
  if (!bgPrM) return null

  // Image background
  const blipM = bgPrM[1].match(/<a:blip\s+r:embed="([^"]+)"/)
  if (blipM) {
    const rel = rels[blipM[1]]
    if (rel) {
      let target = rel.target.startsWith('../') ? 'ppt/' + rel.target.slice(3) : 'ppt/slides/' + rel.target
      const mPath = Object.keys(zip.files).find((f) => f === target || f.endsWith('/' + path.basename(target)))
      if (mPath) {
        try {
          const buf = await zip.files[mPath].async('uint8array')
          const ext = path.extname(mPath).toLowerCase()
          const mime = { '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg' }[ext] || 'image/jpeg'
          return { type: 'image', data: `data:${mime};base64,${Buffer.from(buf).toString('base64')}` }
        } catch { /* fallthrough */ }
      }
    }
  }

  return parseFill(bgPrM[1], tc)
}

async function parseMasterBackground(zip, tc) {
  const masterFiles = Object.keys(zip.files).filter((f) => /^ppt\/slideMasters\/slideMaster\d+\.xml$/.test(f))
  if (!masterFiles.length) return null
  try {
    const xml = await zip.files[masterFiles[0]].async('text')
    const bgPrM = xml.match(/<p:bgPr[^>]*>([\s\S]*?)<\/p:bgPr>/)
    return bgPrM ? parseFill(bgPrM[1], tc) : null
  } catch { return null }
}

// ── Fallback for legacy .ppt (binary) or corrupted files ─────────────────────
// Legacy .ppt files use the old OLE Compound File binary format, not a zip —
// we don't have a full binary parser for that format. Rather than failing to
// open the file at all, we recover whatever readable text we can find and
// present it as slides, so the user still sees the closest possible
// representation of their content instead of an error.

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

  // Legacy binary Office formats store text primarily as UTF-16LE.
  const utf16 = buffer.toString('utf16le')
  for (const run of utf16.match(/[\x20-\x7E]{4,}/g) || []) addRun(run)

  // Fallback: some runs may be plain ASCII/Latin1 encoded.
  const latin1 = buffer.toString('latin1')
  for (const run of latin1.match(/[\x20-\x7E]{6,}/g) || []) addRun(run)

  return texts
}

function buildFallbackSlides(recoveredTexts, widthEMU, heightEMU, reason) {
  const LINES_PER_SLIDE = 12
  const chunks = []
  for (let i = 0; i < recoveredTexts.length; i += LINES_PER_SLIDE) {
    chunks.push(recoveredTexts.slice(i, i + LINES_PER_SLIDE))
  }
  if (chunks.length === 0) chunks.push([])

  return chunks.map((lines, i) => {
    const titleText = i === 0 ? 'Recovered Content' : `Recovered Content (continued)`
    const titlePara = {
      runs: [{ text: titleText, fontSize: 28, bold: true, italic: false, underline: false, color: '#111111', fontFace: null }],
      align: 'left',
      lineBreak: false,
    }
    const bodyParagraphs = lines.length
      ? lines.map((line) => ({
          runs: [{ text: line, fontSize: 18, bold: false, italic: false, underline: false, color: '#222222', fontFace: null }],
          align: 'left',
          lineBreak: false,
        }))
      : [{
          runs: [{ text: 'No readable text could be recovered from this slide.', fontSize: 16, bold: false, italic: true, underline: false, color: '#888888', fontFace: null }],
          align: 'left',
          lineBreak: false,
        }]

    return {
      slideNumber: i + 1,
      title: titleText,
      content: lines,
      background: { type: 'solid', color: '#ffffff' },
      shapes: [
        { type: 'text', x: 457200, y: 274638, cx: widthEMU - 914400, cy: 700000, rot: 0, paragraphs: [titlePara], fill: null, anchor: 't', wrap: true, isTitle: true, isBody: false },
        { type: 'text', x: 457200, y: 1150000, cx: widthEMU - 914400, cy: heightEMU - 1500000, rot: 0, paragraphs: bodyParagraphs, fill: null, anchor: 't', wrap: true, isTitle: false, isBody: true },
      ],
      notes: '',
      widthEMU,
      heightEMU,
      themeColors: {},
      parseError: reason,
    }
  })
}

async function parseNotes(zip, slideIndex) {
  const notesPath = `ppt/notesSlides/notesSlide${slideIndex}.xml`
  if (!zip.files[notesPath]) return ''
  try {
    const xml = await zip.files[notesPath].async('text')
    const texts = []
    const tRe = /<a:t[^>]*>([\s\S]*?)<\/a:t>/g
    let m
    while ((m = tRe.exec(xml)) !== null) texts.push(m[1])
    return texts.join(' ').replace(/\s+/g, ' ').trim()
  } catch { return '' }
}

// ── Main export ───────────────────────────────────────────────────────────────

export async function extractPPTXSlides(filePath) {
  const buffer = fs.readFileSync(filePath)

  // Slide dimensions (also used as the fallback canvas size below)
  let widthEMU = 9144000, heightEMU = 6858000

  // Modern .pptx is a zip archive (starts with the "PK" signature). A legacy
  // .ppt file uses the old OLE binary format and isn't a zip at all — rather
  // than throwing and failing to open, recover what text we can.
  const isZip = buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b
  if (!isZip) {
    console.warn('[PPTX] Not a modern .pptx container (legacy binary .ppt?) — falling back to best-effort text recovery for', filePath)
    return buildFallbackSlides(
      scrapeReadableText(buffer),
      widthEMU,
      heightEMU,
      'This is a legacy .ppt file. Full slide layout isn’t supported for this format, so the recovered text is shown instead.'
    )
  }

  let zip
  try {
    zip = await JSZip.loadAsync(buffer)
  } catch (err) {
    console.warn('[PPTX] Failed to parse as a valid PowerPoint archive:', err.message, '— falling back to best-effort text recovery for', filePath)
    return buildFallbackSlides(
      scrapeReadableText(buffer),
      widthEMU,
      heightEMU,
      'This file could not be parsed as a valid PowerPoint document, so the recovered text is shown instead.'
    )
  }
  if (zip.files['ppt/presentation.xml']) {
    const presXml = await zip.files['ppt/presentation.xml'].async('text')
    const szM = presXml.match(/<p:sldSz\s+cx="(\d+)"\s+cy="(\d+)"/)
    if (szM) { widthEMU = parseInt(szM[1]); heightEMU = parseInt(szM[2]) }
  }

  const themeColors = await parseTheme(zip)
  const masterBg = await parseMasterBackground(zip, themeColors)
  const defaultBg = masterBg || { type: 'solid', color: themeColors.lt1 || '#ffffff' }

  const slideFiles = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => parseInt(a.match(/slide(\d+)/)[1]) - parseInt(b.match(/slide(\d+)/)[1]))

  const slides = []

  for (let i = 0; i < slideFiles.length; i++) {
    const slideFile = slideFiles[i]
    const idx = parseInt(slideFile.match(/slide(\d+)/)[1])

    try {
      const slideXml = await zip.files[slideFile].async('text')

      // Relationships
      const rels = {}
      const relsPath = `ppt/slides/_rels/slide${idx}.xml.rels`
      if (zip.files[relsPath]) {
        const relsXml = await zip.files[relsPath].async('text')
        const relRe = /<Relationship\s+Id="([^"]+)"\s+Type="([^"]+)"\s+Target="([^"]+)"/g
        let m
        while ((m = relRe.exec(relsXml)) !== null) rels[m[1]] = { type: m[2], target: m[3] }
      }

      const bg = await parseBackground(slideXml, rels, zip, themeColors)
      const background = bg || defaultBg
      const shapes = await parseShapes(slideXml, rels, zip, themeColors)
      const notes = await parseNotes(zip, idx)

      // Extract text for AI (backward-compat)
      const titleShape = shapes.find((s) => s.type === 'text' && s.isTitle)
      const title = titleShape
        ? titleShape.paragraphs.flatMap((p) => p.runs.map((r) => r.text)).join(' ').trim()
        : `Slide ${i + 1}`

      const content = shapes
        .filter((s) => s.type === 'text' && !s.isTitle)
        .flatMap((s) =>
          s.paragraphs
            .map((p) => p.runs.map((r) => r.text).join(''))
            .filter((t) => t.trim())
        )

      slides.push({
        slideNumber: i + 1,
        title: title || `Slide ${i + 1}`,
        content,
        background,
        shapes,
        notes,
        widthEMU,
        heightEMU,
        themeColors,
      })
    } catch (err) {
      slides.push({
        slideNumber: i + 1,
        title: `Slide ${i + 1}`,
        content: [],
        background: defaultBg,
        shapes: [],
        notes: '',
        widthEMU,
        heightEMU,
        themeColors,
        parseError: err.message,
      })
    }
  }

  return slides
}

export function slidesToText(slides) {
  return slides
    .map((s) => {
      let t = `=== Slide ${s.slideNumber}: ${s.title} ===\n${s.content.join('\n')}`
      if (s.notes) t += `\n[Speaker Notes: ${s.notes}]`
      return t
    })
    .join('\n\n')
}
