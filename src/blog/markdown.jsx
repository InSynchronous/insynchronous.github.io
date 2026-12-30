// Minimal Markdown renderer. No dependencies, no dangerouslySetInnerHTML —
// everything is built from React elements, so raw HTML in posts is inert.
// Supports: headings, paragraphs, bold, italic, inline code, links, images,
// fenced code blocks, unordered/ordered lists, blockquotes, tables, hr.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getImageMeta } from '../data/imageMeta'
import { isKnownPath } from '../seo/metadata'

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

function stripInlineFormatting(text) {
  return text.replace(/[`*_]/g, '')
}

// eslint-disable-next-line react-refresh/only-export-components
export function extractHeadings(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const headings = []
  const usedIds = new Map()
  let inCode = false
  let n = 0

  for (const line of lines) {
    if (line.startsWith('```')) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const heading = /^(#{1,3})\s+(.*)$/.exec(line)
    if (!heading) continue
    const level = Math.min(Math.max(heading[1].length, 2), 3)
    const raw = stripInlineFormatting(heading[2]).trim()
    const base = slugify(raw) || `section-${n}`
    const count = usedIds.get(base) || 0
    usedIds.set(base, count + 1)
    const id = count === 0 ? base : `${base}-${count + 1}`
    headings.push({ id, text: raw, level })
    n++
  }

  return headings
}

function CodeCopyButton({ code }) {
  const [copied, setCopied] = useState(false)

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard unavailable (insecure context or permission denied)
    }
  }

  return (
    <button
      type="button"
      className="md-copy-btn"
      onClick={onCopy}
      aria-label={copied ? 'Copied code' : 'Copy code'}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function renderInline(text, prefix) {
  const out = []
  // URLs may contain one level of balanced parentheses (Wikimedia file
  // pages like "..._(2017,_color).png"), so a plain [^)]+ would truncate.
  const url = '\\((?:[^()]|\\([^()]*\\))+'
  const re = new RegExp(
    `(!\\[[^\\]]*\\]${url}\\)|\\[[^\\]]+\\]${url}\\)|\`[^\`]+\`|\\*\\*[^*]+\\*\\*|\\*[^*]+\\*)`,
    'g',
  )
  let last = 0
  let m
  let i = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const key = `${prefix}-${i++}`
    if (tok.startsWith('![')) {
      const mt = /!\[([^\]]*)\]\(((?:[^()]|\([^()]*\))+)\)/.exec(tok)
      if (mt) {
        const dims = getImageMeta(mt[2])
        out.push(
          <img
            key={key}
            src={mt[2]}
            alt={mt[1]}
            width={dims.width}
            height={dims.height}
            loading="lazy"
            decoding="async"
          />,
        )
      } else out.push(tok)
    } else if (tok.startsWith('[')) {
      const mt = /\[([^\]]+)\]\(((?:[^()]|\([^()]*\))+)\)/.exec(tok)
      if (mt) {
        const href = mt[2]
        const external = /^(https?:|mailto:)/.test(href)
        out.push(
          external ? (
            <a key={key} href={href} target="_blank" rel="noreferrer">
              {mt[1]}
            </a>
          ) : isKnownPath(href) ? (
            <Link key={key} to={href}>
              {mt[1]}
            </Link>
          ) : (
            <a key={key} href={href}>
              {mt[1]}
            </a>
          ),
        )
      } else out.push(tok)
    } else if (tok.startsWith('`')) {
      out.push(<code key={key}>{tok.slice(1, -1)}</code>)
    } else if (tok.startsWith('**')) {
      out.push(<strong key={key}>{tok.slice(2, -2)}</strong>)
    } else {
      out.push(<em key={key}>{tok.slice(1, -1)}</em>)
    }
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

function isTableDivider(line) {
  return /^\|?[\s:|-]+\|?[\s:|-]*$/.test(line) && line.includes('-')
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())
}

export default function Markdown({ text }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0
  let n = 0
  const key = () => `b${n++}`
  const usedIds = new Map()

  while (i < lines.length) {
    const line = lines[i]

    // Fenced code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const buf = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) {
        buf.push(lines[i])
        i++
      }
      i++ // closing fence
      const code = buf.join('\n')
      blocks.push(
        <figure className="md-code" key={key()}>
          <figcaption className="md-code-head">
            <span className="md-code-lang">{lang || 'code'}</span>
            <CodeCopyButton code={code} />
          </figcaption>
          <pre>
            <code>{code}</code>
          </pre>
        </figure>,
      )
      continue
    }

    // Headings
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      const level = heading[1].length
      // h1 is the post title; post bodies start at ## and map to h2.
      const Tag = `h${Math.min(Math.max(level, 2), 4)}`
      const plain = stripInlineFormatting(heading[2]).trim()
      const base = slugify(plain) || `section-${n}`
      const count = usedIds.get(base) || 0
      usedIds.set(base, count + 1)
      const id = count === 0 ? base : `${base}-${count + 1}`
      blocks.push(
        <Tag key={key()} id={id} className="md-heading">
          {renderInline(heading[2], `h${n}`)}
          <a
            href={`#${id}`}
            className="md-heading-anchor"
            aria-label={`Link to section ${plain}`}
          >
            #
          </a>
        </Tag>,
      )
      i++
      continue
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={key()} className="md-hr" />)
      i++
      continue
    }

    // Scratch project embed: @scratch[123456789]
    const scratch = /^@scratch\[(\d+)\]$/.exec(line.trim())
    if (scratch) {
      blocks.push(
        <figure className="md-embed" key={key()}>
          <iframe
            src={`https://scratch.mit.edu/projects/${scratch[1]}/embed`}
            title={`Scratch project ${scratch[1]}`}
            loading="lazy"
            allowFullScreen
          />
          <figcaption>
            <a
              href={`https://scratch.mit.edu/projects/${scratch[1]}/`}
              target="_blank"
              rel="noreferrer"
            >
              scratch.mit.edu/projects/{scratch[1]}
            </a>
          </figcaption>
        </figure>,
      )
      i++
      continue
    }

    // Table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      isTableDivider(lines[i + 1])
    ) {
      const head = splitRow(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]))
        i++
      }
      blocks.push(
        <div className="md-table-wrap" key={key()}>
          <table className="md-table">
            <thead>
              <tr>
                {head.map((c, ci) => (
                  <th key={ci}>{renderInline(c, `th${n}-${ci}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci}>{renderInline(c, `td${n}-${ri}-${ci}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    // Blockquote / GitHub-style alert
    if (/^>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i++
      }

      const alert = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i.exec(
        buf[0] || '',
      )
      if (alert) {
        const type = alert[1].toLowerCase()
        const titles = {
          note: 'Note',
          tip: 'Tip',
          important: 'Important',
          warning: 'Warning',
          caution: 'Caution',
        }
        const body = [alert[2], ...buf.slice(1)].join(' ').trim()
        blocks.push(
          <div className={`md-alert md-alert-${type}`} key={key()}>
            <p className="md-alert-title">{titles[type]}</p>
            {body && (
              <div className="md-alert-body">
                <p>{renderInline(body, `alert${n}`)}</p>
              </div>
            )}
          </div>,
        )
      } else {
        blocks.push(
          <blockquote key={key()} className="md-quote">
            {renderInline(buf.join(' '), `q${n}`)}
          </blockquote>,
        )
      }
      continue
    }

    // Lists (single level — nested indents are flattened)
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line)
      const items = []
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''))
        i++
      }
      const Tag = ordered ? 'ol' : 'ul'
      blocks.push(
        <Tag key={key()} className="md-list">
          {items.map((item, ii) => (
            <li key={ii}>{renderInline(item, `li${n}-${ii}`)}</li>
          ))}
        </Tag>,
      )
      continue
    }

    // Blank line
    if (line.trim() === '') {
      i++
      continue
    }

    // Paragraph (fold consecutive lines)
    const buf = [line]
    i++
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('```') &&
      !lines[i].startsWith('![') &&
      !lines[i].startsWith('@scratch[') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^\s*([-*]|\d+\.)\s+/.test(lines[i])
    ) {
      if (lines[i].includes('|') && i + 1 < lines.length && isTableDivider(lines[i + 1])) break
      buf.push(lines[i].trim())
      i++
    }
    blocks.push(<p key={key()}>{renderInline(buf.join(' '), `p${n}`)}</p>)
  }

  return <>{blocks}</>
}
