# oc-fix-tilde

A Plugin designed to solve issue that text between 2 single tilde (such as `from ~10% to ~20%`) would be rendered as strikethrough. While this is allowed by GFM it's still quite annoying. `~~del me~~` would still be rendered as strikethrough correctly.

为了解决OpenCode V2 TUI 渲染多个单波浪线会变删除线样式而做的插件。渲染 Markdown 时，`1~3 小时，2~4 人` 和 `~name~` 会保留单波浪线；`~~旧内容~~` 仍显示删除线。

## 本地加载

把项目目录追加到 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组中。使用 `XDG_CONFIG_HOME` 时配置文件位于 `$XDG_CONFIG_HOME/opencode/opencode.jsonc`。保留已有设置和插件，将下例中的路径换成本机路径。

```json
{
  "plugins": ["file:///path/to/oc-fix-tilde"]
}
```

OpenCode 从 `package.json` 的 `.` 和 `./tui` 入口加载 TypeScript，并提供运行时依赖。`.` 入口是空的服务端插件，不执行任何逻辑；没有它，宿主会跳过整个插件条目。无需编译。移除该路径即可停用。若当前界面仍保留旧组件，重新打开会话即可。

## 显示范围

- 插件通过 `@opentui/solid` 注册表替换 `<markdown>`，在解析前转义普通文本中的单波浪线。仅处理显示副本，会话原文和导出内容保持不变。
- `session.markdown` 设为 `source` 时，正文与压缩摘要使用 OpenTUI 原生显示，包括原生高亮。切换回 `rendered` 时从原文重新处理。
- 共享此组件的思考内容、`/btw` 回答和第三方界面也会受影响。直接实例化 `MarkdownRenderable` 的路径（例如 Mini 的部分流式输出）不在覆盖范围内。
- 扫描器会跳过常见的代码、链接目标、已转义字符和启用数学扩展后的公式。复杂嵌套、跨行链接或未闭合的 Markdown 语法可能无法准确区分。
- 已验证 OpenCode v2.6.3 / OpenTUI 0.9.18。组件注册表属于宿主实现细节。若其他插件已替换 `markdown`，本插件会提示并跳过注册。

## 开发验证

文本测试使用 Node.js 24，原生渲染测试使用 Bun（已验证 1.4.5）。在项目目录运行：

```sh
npm ci
npm test
npm run typecheck
npm run test:render
```

原生测试使用 OpenTUI 的测试渲染器检查终端文本和删除线属性，覆盖分段到达的 `~~`、正文和压缩摘要的属性赋值顺序、源码模式往返切换和卸载恢复。测试无需调用模型。
