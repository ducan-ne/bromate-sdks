# Bromate on the command line

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace from a shell or a script: see which are there, start a
session in one, and ask its people for help.

```sh
npm install --global bromate-cli
bromate login
bromate browsers list
bromate sessions create --browser-id 0b7a3c1e-52d4-4f0a-9c3e-6d1f8e2b7a90 --title 'Checking prices'
```

It needs Node.js from version 22, and no other packages. `npx bromate-cli` runs it without installing it: `npx bromate-cli browsers list`.
All of it is in the [documentation](https://bromate.co/docs/cli).

The session has a `cdpUrl` to connect Playwright or Puppeteer to. End it with `bromate sessions end <id>`. Every command says with
`--help` what it takes, and `bromate --completions zsh` prints what completes them in a shell.

## Reading a page

```sh
bromate scrape --url https://example.com --formats markdown --formats links
bromate scrape --url https://example.com --json | jq -r .markdown
```

The page opens in the browser of a person, with their logins, and closes again. The second command prints nothing but the Markdown.

## Sites

For sites such as Gmail, Slack and GitHub, there are [functions](https://bromate.co/docs/reference/site-functions), which work with your login
in the browser. Each is a command:

```sh
bromate gmail search 'from:ana is:unread' --limit 10
bromate gmail send --to ana@example.com --subject Lunch --text 'At one?'
bromate docs export "$document" --output report.pdf
```

`bromate gmail --help` lists those of Gmail, and `bromate gmail send --help` says what one takes. Lists and objects are JSON. `bromate gmail schema search` prints what that
function takes and answers with, as JSON Schemas.

If the key has to ask before it sends, you see what it is about to send, and answer `y/N`. Without a terminal it fails instead, and `--yes`
says that a person agreed. Nothing is ever sent twice: after the error `MaybeSent`, look on the site first.

`bromate sites call` calls a function by its name, for those that are newer than your version.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. `write` takes what is piped in, and `read` prints a file as it is:

```sh
bromate sessions files write "$session" /in/shoes.csv < shoes.csv
bromate sessions files read "$session" /cheapest.csv > cheapest.csv
```

A file can have up to 1 GB. With `<` it is read from the disk while it is sent, and what comes through a `|` is in memory before. There are also
`list` and `remove`, and `create-upload`, which prints addresses that somebody without a key can send a file to with `curl -T`.

## Private browsers

What is in a [private browser](https://bromate.co/docs/private-browsers) can only be seen on devices that were let in at the browser. This computer can be
one of them, for the agents and programs on it:

```sh
bromate private add        # asks for the link that the Bromate extension shows
bromate private list
bromate private forget 0b7a3c1e-52d4-4f0a-9c3e-6d1f8e2b7a90
```

`bromate mcp` is an MCP server for agents, with the tools that they have at `mcp.bromate.co`. An agent starts it by itself:

```sh
claude mcp add --scope user bromate-private -- bromate mcp
```

Its scripts reach the browser and the files of their session, and nothing else on this computer. The files are in a folder of their own, in
`~/.local/share/bromate/sessions`, or where `XDG_DATA_HOME` or Windows (`%LOCALAPPDATA%`) has such data.

The commands of sites work in it too, and run on this computer then. They take its files by their paths.

`bromate cdp` prints an address for Playwright and Puppeteer, and serves it until Ctrl-C. Only programs on this computer that have the address get in. With a
command, a program has the address in `BROMATE_CDP_URL` for as long as it runs:

```sh
bromate cdp --name 'Price tests' -- node check.ts
```

Connect with `connectOverCDP(address, { isLocal: true })`. Playwright uploads files of any size then, up to 1 GB.

## The key

`bromate login` opens Bromate in your browser, where you allow it. That makes a key with full access, which you can change or disconnect under “Who has
access” in Bromate. It is saved in `~/.config/bromate`, or where `XDG_CONFIG_HOME` or Windows (`%APPDATA%`) has such files. Only you can read it there.
`bromate logout` removes it, with the keys of private browsers.

`bromate login --key` asks for a key that you made instead: one that may do less, or on a computer that you work on over SSH, which your browser can't
reach. Where nobody can type, pipe it in with `bromate login < key.txt`, or set `BROMATE_API_KEY`, which wins over what was saved.
`BROMATE_BASE_URL` is where the API is, if not at `https://api.bromate.co`. A login remembers it.

## In scripts

`--json` prints what the API sends, with everything a table has no room for:

```sh
session=$(bromate sessions create --browser-id "$browser" --json | jq -r .id)
bromate sessions handoffs create "$session" --message 'Sign in to the shop' --wait --json | jq -r .status
```

`--wait` waits until someone answered, or nobody did within ten minutes. Look at the `status`: `declined` and `expired` are answers too,
and no errors.

Only what was asked for is on stdout. Errors are on stderr, one line each, and the exit code is 1. With `--json` they are JSON as well, with a
`_tag` that says which error it is, and a `message`.

## Something is wrong

Please [open an issue](https://github.com/ducan-ne/bromate-sdks/issues). The command line is MIT licensed. The licenses of the code of others in it are in
`THIRD-PARTY-NOTICES.md`.
