import assert from "node:assert/strict"
import { MarkdownRenderable, RGBA, SyntaxStyle, TextAttributes } from "@opentui/core"
import { createTestRenderer } from "@opentui/core/testing"
import { getComponentCatalogue } from "@opentui/solid"
import plugin from "../src/tui.ts"

const output = await createTestRenderer({ width: 100, height: 6 })
const { renderer } = output
const syntaxStyle = SyntaxStyle.fromStyles({
  default: { fg: RGBA.fromHex("#ffffff") },
  "markup.strikethrough": { strikethrough: true },
}, renderer.nativeScene)

// Compare actual terminal cells, including the native styles in source mode.
async function capture() {
  await output.renderOnce()
  const spans = output.captureSpans().lines.flatMap(line => line.spans)
  return {
    text: output.captureCharFrame().trim(),
    struck: spans.filter(span => span.attributes & TextAttributes.STRIKETHROUGH)
      .map(span => span.text).join(""),
  }
}

const chunks = ["1~", "3, 2~4, ~name~ and ~", "~old~", "~, `a~b~c`"]
const raw = chunks.join("")
const expected = { text: "1~3, 2~4, ~name~ and old, a~b~c", struck: "old" }
try {
  const original = new MarkdownRenderable(renderer, { syntaxStyle, content: raw })
  renderer.root.add(original)
  const native = await capture()
  original.conceal = false
  const source = await capture()
  assert.equal(source.text, raw)
  original.destroyRecursively()

  const cleanup = await plugin.setup({ renderer } as Parameters<typeof plugin.setup>[0])
  assert.ok(cleanup)
  const Markdown = getComponentCatalogue().markdown as typeof MarkdownRenderable
  assert.notEqual(Markdown, MarkdownRenderable)

  // TextPart sets content before streaming; CompactionBody does the reverse.
  // Both can assign conceal last on the first frame of a source-mode session.
  for (const order of ["text", "summary"]) {
    const node = new Markdown(renderer, { syntaxStyle })
    renderer.root.add(node)
    if (order === "summary") node.streaming = true
    node.content = chunks[0]
    if (order === "text") node.streaming = true
    node.conceal = false
    assert.equal((await capture()).text, chunks[0])
    node.conceal = true
    for (const chunk of chunks.slice(1)) {
      node.content += chunk
      assert.ok((await capture()).text.startsWith("1~3, 2~4, ~name~"))
    }
    node.streaming = false
    assert.equal(node.content, raw)
    assert.deepEqual(await capture(), expected)
    node.conceal = false
    assert.deepEqual(await capture(), source)
    node.conceal = true
    assert.deepEqual(await capture(), expected)
    node.destroyRecursively()
  }

  const mounted = new Markdown(renderer, { syntaxStyle, content: raw, conceal: false })
  renderer.root.add(mounted)
  assert.deepEqual(await capture(), source)
  mounted.conceal = true
  assert.deepEqual(await capture(), expected)
  await cleanup()
  assert.equal(getComponentCatalogue().markdown, MarkdownRenderable)
  assert.deepEqual(await capture(), native)
  console.log("OpenTUI: streaming, strike attributes, source mode and cleanup passed")
} finally {
  renderer.destroy()
  syntaxStyle.destroy()
}
