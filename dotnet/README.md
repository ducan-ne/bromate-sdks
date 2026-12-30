# Bromate for .NET

Work in the browsers of the people in your [Bromate](https://bromate.co) workspace, from your own programs: with the logins they have
there, while they watch, and with their help where a program gets stuck.

```sh
dotnet add package Bromate
```

```csharp
using Bromate;
using Microsoft.Playwright;

using var bromate = new BromateClient(); // The key is in BROMATE_API_KEY

var online = (await bromate.Browsers.ListAsync()).First(browser => browser.Online);

await using var session = await bromate.Sessions.CreateAsync(new() { BrowserId = online.Id, Title = "Checking prices" });

using var playwright = await Playwright.CreateAsync();
var browser = await playwright.Chromium.ConnectOverCDPAsync(session.CdpUrl);
var page = await browser.Contexts[0].NewPageAsync();
await page.GotoAsync("https://example.com");
```

`await using` ends the session at the end of the block, also when something in it fails. Without it, call `session.EndAsync()`.

You make a key under “Who has access” in Bromate, where you also choose which browsers it is for and what it may do there.

## Reading a page

To know what a page says, you need no session:

```csharp
var read = await bromate.ScrapeAsync(new()
{
    Url = "https://example.com",
    Formats = [ScrapeFormat.Markdown, ScrapeFormat.Links],
});
Console.WriteLine($"{read.Title} {read.Markdown}");
```

It opens in the browser of a person, with their logins, and closes again. Give a `BrowserId` when more than one is online. If
the page can't be read, it throws a `PageNotReadException`, whose `Reason` says why.

## Sites

For sites such as Gmail, Slack and GitHub, there are [functions](https://bromate.co/docs/reference/site-functions). The browser asks the
site as its own pages do, with the login of the person who uses it. What they take and answer with is a `JsonNode`, of
`System.Text.Json.Nodes`:

```csharp
var found = await bromate.Sites.CallAsync("gmail", "search", new()
{
    Args = ["from:ana is:unread", new JsonObject { ["limit"] = 10 }],
});
foreach (var thread in found.Result!["threads"]!.AsArray())
{
    Console.WriteLine($"{thread!["date"]} {thread["subject"]}");
}
```

With a key that has to ask first, sending throws a `NeedsConfirmationException`. Ask a person, and make the same call with
`Confirmed = true`. After a `MaybeSentException`, a `BromateConnectionException` or a `BromateTimeoutException`, look on the site before you
send again: the SDK never does that by itself.

## Sharing files with an agent

A session has files of its own, which the scripts of an agent work on. The agent needs the same key, and the session's id as the name of
its session:

```csharp
await session.Files.WriteAsync("/in/shoes.csv", await File.ReadAllBytesAsync("shoes.csv"));
// The agent works in the session.
byte[] cheapest = await session.Files.ReadAsync("/cheapest.csv");
```

There are also `ListAsync` and `RemoveAsync`. They are there while the session is open, up to 1 GB each. A file that isn't
there is a `BromateFileNotFoundException`, as `FileNotFoundException` is .NET's own.

A large file doesn't have to be in memory. Give a `Stream` that can seek, and it is read while it is sent, all of it from its beginning:

```csharp
await using var film = File.OpenRead("film.mp4");
await session.Files.WriteAsync("/film.mp4", film);
```

What is larger than 25 MB goes in parts, one after another, and a part that fails is sent again. For somebody else to send the file, such as
a person on a page of yours, `CreateUploadAsync` makes the addresses for that, which need no key.

## Asking a person

```csharp
var handoff = await session.Handoffs.CreateAsync(new() { Message = "Sign in to the shop" });
handoff = await handoff.WaitAsync();
if (handoff.Status != HandoffStatus.Done)
{
    throw new InvalidOperationException($"Nobody signed in: {handoff.Reason ?? handoff.Status.ToString()}");
}
```

The members of the workspace are asked in the page the program used last. Stay connected while you wait. Nobody has to answer: after ten
minutes the `Status` is `Expired`.

`HandoffStatus` and the types like it aren't enums, as Bromate may get values that your version of the SDK doesn't know. Those are kept as
they are, in `Value`. To go through the ones you know, use `switch (handoff.Status.Value)` with `case "done":`.

## Changing something

What you leave out stays as it is. Where `null` says something of its own, it is sent when you write it:

```csharp
await browser.UpdateAsync(new() { Name = "Office laptop" }); // Shared as before
await browser.UpdateAsync(new() { Shared = null }); // Only its owner's again
```

## Errors

Whatever goes wrong with a request is a `BromateException`. What the API answers with is an `ApiException`, with its `StatusCode`, and each
error it documents has a class:

```csharp
try
{
    await using var session = await bromate.Sessions.CreateAsync(new() { BrowserId = browserId });
}
catch (BrowserOfflineException)
{
    Console.WriteLine("Try again when the browser is open.");
}
```

`BromateConnectionException` is thrown when Bromate can't be reached, and `BromateTimeoutException`, which is one too, when it doesn't
answer in time. Two are .NET's own: an `OperationCanceledException` when you cancel a call with its `CancellationToken`, and an
`ArgumentException` for an id that can't be one, or a stream that can't seek.

A request that fails is sent again twice, after half a second and a second, when the connection was lost or the API had an error of its own.
One that starts something is only sent again when the API was too busy to look at it, so nothing is started twice.

## Options

| Option       | By default                                           | What                                          |
| ------------ | ---------------------------------------------------- | --------------------------------------------- |
| `ApiKey`     | `BROMATE_API_KEY`                                    | The key                                       |
| `BaseUrl`    | `BROMATE_BASE_URL`, or else `https://api.bromate.co` | Where the API is                              |
| `Timeout`    | A minute, and ten for files and functions of sites   | How long one try of a request may take        |
| `MaxRetries` | `2`                                                  | How often a request that failed is sent again |
| `Headers`    |                                                      | Sent with every request                       |
| `HttpClient` | A new one                                            | What sends the requests                       |

```csharp
using var bromate = new BromateClient(new() { Timeout = TimeSpan.FromSeconds(10), Headers = { ["x-program"] = "prices" } });
```

One client is enough for a whole program. Disposing of it closes its connections, but never an `HttpClient` you gave it: that one stays
yours. So it can come from an `IHttpClientFactory`. An `HttpClient` stops after 100 seconds by itself, which is too short for large files, so
turn that off:

```csharp
services.AddHttpClient("bromate", http => http.Timeout = Timeout.InfiniteTimeSpan)
    .AddTypedClient(http => new BromateClient(new() { HttpClient = http }));
```

It needs .NET 8 or later and no other packages, and works in programs that are trimmed or compiled with native AOT.
