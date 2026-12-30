# Bromate SDKs

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

| Language                 | Install                      | Documentation                                        |
| ------------------------ | ---------------------------- | ---------------------------------------------------- |
| [TypeScript](typescript) | `npm install bromate`        | [TypeScript SDK](https://bromate.co/docs/typescript) |
| [Python](python)         | `pip install bromate-sdk`    | [Python SDK](https://bromate.co/docs/python)         |
| [Go](go)                 | `go get bromate.co/go`       | [Go SDK](https://bromate.co/docs/go)                 |
| [Rust](rust)             | `cargo add bromate`          | [Rust SDK](https://bromate.co/docs/rust)             |
| [.NET](dotnet)           | `dotnet add package Bromate` | [.NET SDK](https://bromate.co/docs/dotnet)           |

On the [command line](cli) and in shell scripts there is `bromate`, after `npm install --global bromate-cli`. Its
[documentation](https://bromate.co/docs/cli) has the commands.

For any other language there is the API itself: [`openapi.json`](openapi.json) describes it, and so does its
[reference](https://bromate.co/docs/reference).

## Contributing

Much of the code is made from the description of the API, in files that say so at the top. Changes to those are lost with the next release,
so please [open an issue](https://github.com/ducan-ne/bromate-sdks/issues) for what is wrong there. Everything else is written by hand, and pull
requests are welcome. The command line is here as it was built, so for that too, please open an issue.

All SDKs and the command line have the same version. A version that isn't out yet is published once it is on `main` and its tests have passed.
