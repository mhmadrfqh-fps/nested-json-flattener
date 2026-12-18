# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounties/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/mhmadrfqh-fps/nested-json-flattener/rank.svg)](https://make.fun/bounties/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/mhmadrfqh-fps/nested-json-flattener/reward.svg)](https://make.fun/bounties/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun bounty
[Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounties/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce):
flatten a JSON array of objects into one CSV table, least CPU time wins.

`main.ts` (plain JavaScript, Node.js 22 standard library only) reads the
single file in `/input` (`<id>.in`, or `$MAKEFUN_INPUT_DIR` when set) and
writes `/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`). With no input
directory it falls back to stdin → stdout for the listing's sample check.

## Approach

- One `JSON.parse`, then a single recursive flattening pass per row.
  Nested plain objects become dotted column names (`a.b.c`); arrays stay
  compact `JSON.stringify` text; `null` names its column but writes an
  empty cell; an empty object names no column.
- Columns are registered in a null-prototype object (so `__proto__`,
  `constructor`, … are ordinary names) mapping each name to a discovery
  index. Each row is stored as a flat interleaved
  `[columnIndex, cell, …]` array, with cells already in final CSV form:
  strings as decoded, numbers/booleans as `JSON.stringify` writes them,
  quoting applied only when a field holds a comma, quote, LF or CR
  (inner quotes doubled).
- Column names are sorted once with JavaScript's default sort (UTF-16
  code-unit order), mapped to output positions, and each row is emitted
  through one reusable cell buffer — only the slots a row used are reset,
  which keeps wide sparse tables cheap. Lines are joined once, each
  ending with a single LF, no BOM; the header line is always written
  (`[]` yields one LF).

Verified byte-for-byte against all five public examples in the kit
(brief sample, edges, empty array, no-columns, practice).

## License

MIT — see [LICENSE](LICENSE).
