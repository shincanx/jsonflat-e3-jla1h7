# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/shincanx/jsonflat-e3-jla1h7/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/shincanx/jsonflat-e3-jla1h7/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the [make.fun bounty](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce): flatten a JSON array of nested objects into a dotted-column CSV table in Node, least CPU time wins.

`main.ts` is a one-line trampoline into `main.mjs`. The flattener interns every key path in a trie (each distinct dotted path is built and hashed once, however many rows repeat it; a dotted key and the nested path with the same joined name share a column), formats cells once, sorts column names with JavaScript's default string order, and emits sparse tables into a comma-prefilled exact-size buffer while dense tables use a reused dense row array joined into one string.
