import { Plugin } from "@opencode/plugin/tui"
import { MarkdownRenderable } from "@opentui/core"
import { extend, getComponentCatalogue } from "@opentui/solid"
import { escapeTildes } from "./tilde.ts"

export default Plugin.define({
  id: "oc-fix-tilde.tui",
  setup(context) {
    const Base = getComponentCatalogue().markdown
    if (Base !== MarkdownRenderable) {
      context.ui.toast.show({ variant: "warning", message: "oc-fix-tilde: incompatible Markdown component; skipped" })
      return
    }

    const mounted = new Set<TildeMarkdown>()
    let enabled = true

    class TildeMarkdown extends MarkdownRenderable {
      #raw: string

      constructor(...args: ConstructorParameters<typeof MarkdownRenderable>) {
        super(...args)
        this.#raw = super.content
        this.refreshContent()
        mounted.add(this)
      }

      // Solid can assign content before conceal. Always keep the unmodified
      // value for source mode, streaming appends and callers reading content.
      override get content() { return this.#raw }
      override set content(raw: string) {
        this.#raw = raw
        this.refreshContent()
      }

      override get conceal() { return super.conceal }
      override set conceal(value: boolean) {
        if (value === super.conceal) return
        if (!value) super.content = this.#raw
        super.conceal = value
        if (value) this.refreshContent()
      }

      override get extensions(): readonly "math"[] { return super.extensions }
      override set extensions(value: readonly "math"[] | null | undefined) {
        super.extensions = value
        this.refreshContent()
      }

      refreshContent() {
        super.content = enabled && super.conceal
          ? escapeTildes(this.#raw, super.extensions.includes("math"))
          : this.#raw
      }

      protected override destroySelf() {
        mounted.delete(this)
        super.destroySelf()
      }
    }

    extend({ markdown: TildeMarkdown })
    return () => {
      enabled = false
      if (getComponentCatalogue().markdown === TildeMarkdown) extend({ markdown: Base })
      for (const node of mounted) node.refreshContent()
      mounted.clear()
    }
  },
})
