// A link destination may contain balanced parentheses or an escaped closing one.
function linkEnd(line: string, start: number): number {
  let depth = 1
  let quote = ""
  for (let i = start; i < line.length; i++) {
    const ch = line[i]
    if (ch === "\\") i++
    else if (quote) {
      if (ch === quote) quote = ""
    } else if (ch === "<") quote = ">"
    else if ((ch === '"' || ch === "'") && /\s/.test(line[i - 1])) quote = ch
    else if (ch === "(") depth++
    else if (ch === ")" && --depth === 0) return i + 1
  }
  return line.length
}

// Only change the copy handed to the native parser. Reconsider the whole input
// on each update: a trailing `~` can become the first half of `~~` on append.
export function escapeTildes(source: string, math = false): string {
  if (!/(?<!~)~(?!~)/.test(source)) return source

  // Consume escape pairs left-to-right, including escaped backslashes. Skip
  // destinations but keep link *labels* in the normal prose path.
  const token = /~+|`+|\\~+|\\[\\`$()[\]<>]|\]\(|<(?:[a-z][\w+.-]*:[^<>\s]+|\/?[a-z][\w-]*(?:\s[^<>]*)?\/?|[^<>\s]+@[^<>\s]+)>|\b(?:https?:\/\/|ftp:\/\/|mailto:|www\.)[^\s<>`]+|\$\$?/gi
  const ticks = /`+/g
  let code = ""
  let fence = ""
  let quoteDepth = 0

  // A CRLF is one line break. Matching /^.*$/gm would insert an empty line
  // between its two characters and prematurely end a quoted fence or span.
  const lines = source.split(/(\r\n?|\n)/)
  for (let i = 0; i < lines.length; i += 2) {
    const line = lines[i]
    const prefix = /^(?: {0,3}>[ \t]?)+/.exec(line)?.[0] ?? ""
    const depth = prefix ? prefix.split(">").length - 1 : 0
    const body = line.slice(prefix.length)
    if (depth < quoteDepth) fence = ""
    if (fence) {
      const close = body.trim()
      const longer = close.startsWith(fence) && /^(?:`+|~+)$/.test(close)
      if (depth === quoteDepth && (close === fence || longer)) fence = ""
      continue
    }
    if (!body.trim()) {
      code = ""
      continue
    }

    const opener = /^ {0,3}(?:(?:[-+*]|\d{1,9}[.)])[ \t]+)?(`{3,}|~{3,})(.*)$/.exec(body)
    if (opener && !(opener[1][0] === "`" && opener[2].includes("`"))) {
      fence = opener[1]
    } else if (math && (body.trim() === "$$" || body.trim() === "\\[")) {
      fence = body.trim() === "$$" ? "$$" : "\\]"
    }
    if (fence) {
      quoteDepth = depth
      code = ""
      continue
    }
    if (/^(?: {4}| {0,3}\t| {0,3}\[[^\]]+\]:)/.test(body)) continue

    let output = ""
    let from = 0
    token.lastIndex = 0
    while (token.lastIndex < line.length) {
      // A code span can cross a line and only a run of the same length closes it.
      if (code) {
        ticks.lastIndex = token.lastIndex
        let next
        while ((next = ticks.exec(line)) && next[0] !== code) {}
        if (!next) break
        code = ""
        token.lastIndex = ticks.lastIndex
      }
      const match = token.exec(line)
      if (!match) break
      const mark = match[0]
      if (mark === "~") {
        output += line.slice(from, match.index) + "\\~"
        from = token.lastIndex
      } else if (mark[0] === "`") {
        code = mark
      } else if (mark === "](") {
        token.lastIndex = linkEnd(line, token.lastIndex)
      } else if (math && (mark[0] === "$" || mark === "\\(" || mark === "\\[")) {
        const close = mark === "\\(" ? "\\)" : mark === "\\[" ? "\\]" : mark
        const end = line.indexOf(close, token.lastIndex)
        if (end !== -1) token.lastIndex = end + close.length
      }
    }
    if (from) lines[i] = output + line.slice(from)
  }
  return lines.join("")
}
