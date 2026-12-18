import assert from "node:assert/strict"
import test from "node:test"
import { escapeTildes } from "../src/tilde.ts"

const raw = String.raw
const cases = [
  ["ranges and mixed formatting", "1~3 小时，2~4 人，~大约~ **5~6**，~~旧~~", raw`1\~3 小时，2\~4 人，\~大约\~ **5\~6**，~~旧~~`],
  ["home paths", "~/.config 和 ~/code，~", raw`\~/.config 和 \~/code，\~`],
  ["long runs", "a~~~b~~c~d~~~~", raw`a~~~b~~c\~d~~~~`],
  ["odd and even backslashes", raw`\~a\~ \\~b~ \\\~c\~`, raw`\~a\~ \\\~b\~ \\\~c\~`],
  ["code with nested backticks", "`~a~` ``a`~b~`c`` ~ok~", "`~a~` ``a`~b~`c`` \\~ok\\~"],
  ["multiline code", "`a~b\nc~d` 3~4", "`a~b\nc~d` 3\\~4"],
  ["unfinished code", "~p~ `in~progress", "\\~p\\~ `in~progress"],
  ["backtick fence", "````ts\n`~`\n```\na~b\n````\n~end~", "````ts\n`~`\n```\na~b\n````\n\\~end\\~"],
  ["quoted tilde fence", "> ~~~sh\r\n> cd ~/src\r\n> ~~~~\r\n> ~end~", "> ~~~sh\r\n> cd ~/src\r\n> ~~~~\r\n> \\~end\\~"],
  ["indented code", "    a~b\n\tc~d\n\n~ok~", "    a~b\n\tc~d\n\n\\~ok\\~"],
  ["tables and lists", "| 1~3 | `~x~` |\n- 2~4", "| 1\\~3 | `~x~` |\n- 2\\~4"],
  ["links and images", '[~name~](../a(~b) "~)") ![x](~/a) ~ok~', '[\\~name\\~](../a(~b) "~)") ![x](~/a) \\~ok\\~'],
  ["bare URLs, autolinks and reference definitions", "https://x.test/~p <https://y/~u> ~z~\n[id]: /~path", "https://x.test/~p <https://y/~u> \\~z\\~\n[id]: /~path"],
  ["ordinary currency", "$5~7 and $8~10", "$5\\~7 and $8\\~10"],
  ["comparisons and HTML", 'x < 1~2 and y > 3~4 <a href="/~user">~x~</a>', 'x < 1\\~2 and y > 3\\~4 <a href="/~user">\\~x\\~</a>'],
  ["fence inside a list", "- ```sh\n  cd ~/bin\n  ```\n- 1~2", "- ```sh\n  cd ~/bin\n  ```\n- 1\\~2"],
  ["escaped run alongside single tildes", raw`\~~x~~ and ~y~`, raw`\~~x~~ and \~y\~`],
  ["streaming fence without a closing line", "~a~\n~~~sh\ncd ~/src", "\\~a\\~\n~~~sh\ncd ~/src"],
]

for (const [name, input, expected] of cases) {
  test(name, () => {
    assert.equal(escapeTildes(input), expected)
    assert.equal(escapeTildes(expected), expected, "escaping twice must not add a backslash")
  })
}

test("protect TeX when OpenTUI math is enabled", () => {
  const math = "$a~b$ \\(x~y\\)\n$$\nc~d\n$$\n\\[\ne~f\n\\]"
  assert.equal(escapeTildes(math + "\n~ok~", true), math + "\n\\~ok\\~")
})
