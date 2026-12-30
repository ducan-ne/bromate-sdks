using System.Text.Json.Nodes;
using static Bromate.Tests.Server;

namespace Bromate.Tests;

public sealed class ResourcesTests
{
    [Fact]
    public async Task ObjectsDoWhatCanBeDoneWithThem()
    {
        var server = new Server(Answer($$"""{"data":[{{BrowserJson}}]}"""), Answer(BrowserJson), Answer(BrowserJson), Nothing());
        var browser = Assert.Single(await server.Client().Browsers.ListAsync());
        Assert.Equal(new DateTimeOffset(2026, 12, 24, 9, 0, 0, TimeSpan.Zero), browser.CreatedAt);
        Assert.StartsWith("Browser { Id = browser-1, OwnerId = user-1, ", browser.ToString());
        browser = await browser.UpdateAsync(new() { Name = "Laptop" });
        // Nobody else has it any more, which isn't the same as saying nothing about it.
        browser = await browser.UpdateAsync(new() { Shared = null });
        await browser.RemoveAsync();
        Assert.Equal(
            [
                "GET /v1/browsers",
                "PATCH /v1/browsers/browser-1",
                "PATCH /v1/browsers/browser-1",
                "DELETE /v1/browsers/browser-1",
            ],
            server.Calls);
        Assert.Equal([null, """{"name":"Laptop"}""", """{"shared":null}""", null], server.Bodies);
    }

    [Fact]
    public async Task ReadsWhatItDoesNotKnowYet()
    {
        var later = BrowserJson.Replace("\"shared\":null", "\"shared\":\"annotate\",\"color\":{\"name\":\"red\"}");
        var server = new Server(Answer(later), Answer(later));
        var browser = await server.Client().Browsers.GetAsync("browser-1");
        Assert.Equal("annotate", browser.Shared?.Value);
        await browser.UpdateAsync(new() { Shared = browser.Shared });
        Assert.Equal("""{"shared":"annotate"}""", server.Bodies[1]);
    }

    [Fact]
    public async Task ASessionEndsWithItsBlock()
    {
        var server = new Server(Answer(SessionJson), Nothing(), Answer(SessionJson), SessionNotFound());
        var bromate = server.Client();
        await using (var session = await bromate.Sessions.CreateAsync(
            new() { BrowserId = "browser-1", Title = "Checking prices" }))
        {
            Assert.EndsWith("/cdp?token=1", session.CdpUrl);
            // Its token would be in every log.
            Assert.Contains("CdpUrl = ..., ViewerUrl = https://test/", session.ToString());
        }
        // It was over already, which hides nothing.
        await Assert.ThrowsAsync<InvalidOperationException>(async () =>
        {
            await using var session = await bromate.Sessions.CreateAsync(new() { BrowserId = "browser-1" });
            throw new InvalidOperationException("The shop is closed");
        });
        Assert.Equal(
            ["POST /v1/sessions", "DELETE /v1/sessions/session-1", "POST /v1/sessions", "DELETE /v1/sessions/session-1"],
            server.Calls);
        Assert.Equal("""{"browserId":"browser-1","title":"Checking prices"}""", server.Bodies[0]);
        Assert.Equal("""{"browserId":"browser-1"}""", server.Bodies[2]);
    }

    [Fact]
    public async Task WaitsForAHandoff()
    {
        var server = new Server(
            Answer(SessionJson), Handoff("waiting"), Handoff("waiting"), Handoff("done", "\"Signed in\""));
        var session = await server.Client().Sessions.GetAsync("session-1");
        var handoff = await session.Handoffs.CreateAsync(new() { Message = "Sign in" });
        var done = await handoff.WaitAsync();
        Assert.Equal((HandoffStatus.Done, "Signed in"), (done.Status, done.Reason));
        Assert.Equal([2], server.Waited);
        Assert.Equal("GET /v1/sessions/session-1/handoffs/handoff-1", server.Calls[^1]);
        // It has nothing left to wait for.
        Assert.Same(done, await done.WaitAsync());
    }

    [Fact]
    public async Task TheClientItselfReadsAPage()
    {
        var server = new Server(
            Answer("""
                {"browserId":"browser-1","url":"https://example.com/","statusCode":404,"title":"Not here","description":null,
                 "language":"en","links":[{"url":"https://example.com/home","text":"Home"}]}
                """),
            Answer("""{"_tag":"PageNotRead","reason":"not_a_page","message":"It is a file."}""", 422));
        var bromate = server.Client();
        var page = await bromate.ScrapeAsync(new()
        {
            Url = "https://example.com",
            Formats = [ScrapeFormat.Links, ScrapeFormat.RawHtml],
            OnlyMainContent = false,
            Timeout = 5000,
        });
        Assert.Equal((404, null, null), (page.StatusCode, page.Description, page.Markdown));
        Assert.Equal("Home", Assert.Single(page.Links!).Text);
        Assert.Contains("Links = [ScrapedLink { Url = https://example.com/home, Text = Home }]", page.ToString());
        var notRead = await Assert.ThrowsAsync<PageNotReadException>(
            () => bromate.ScrapeAsync(new() { Url = "https://example.com/a.pdf" }));
        Assert.Equal((PageNotReadReason.NotAPage, "It is a file."), (notRead.Reason, notRead.Message));
        Assert.Equal(["POST /v1/scrape", "POST /v1/scrape"], server.Calls);
        Assert.Equal(
            [
                """{"url":"https://example.com","formats":["links","rawHtml"],"onlyMainContent":false,"timeout":5000}""",
                """{"url":"https://example.com/a.pdf"}""",
            ],
            server.Bodies);
    }

    private const string Called =
        """{"browserId":"browser-1","sessionId":"session-1","result":{"threads":[{"subject":"Lunch"}],"next":null}}""";

    [Fact]
    public async Task CallsFunctionsOfSites()
    {
        var server = new Server(
            Answer(Called), Answer("""{"browserId":"browser-1","sessionId":"session-1","result":null}"""));
        var bromate = server.Client();
        var listed = await bromate.Sites.CallAsync("gmail", "list", new() { Args = [new JsonObject { ["limit"] = 10 }] });
        Assert.Equal("Lunch", (string?)listed.Result!["threads"]![0]!["subject"]);
        Assert.Equal("session-1", listed.SessionId);
        var sent = await bromate.Sites.CallAsync("gmail", "sendReply", new()
        {
            Args = ["18c2f0", new JsonObject { ["text"] = "Hi" }],
            BrowserId = "browser-1",
            Confirmed = true,
        });
        Assert.Null(sent.Result);
        Assert.Equal(["POST /v1/sites/gmail/list", "POST /v1/sites/gmail/sendReply"], server.Calls);
        Assert.Equal(
            [
                """{"args":[{"limit":10}]}""",
                """{"args":["18c2f0",{"text":"Hi"}],"browserId":"browser-1","confirmed":true}""",
            ],
            server.Bodies);
    }

    [Fact]
    public async Task SendsNothingTwice()
    {
        static Task Send(BromateClient bromate) => bromate.Sites.CallAsync(
            "gmail", "send", new() { Args = [new JsonObject { ["to"] = "ada@example.com" }] });
        var maybeSent = Answer("""{"_tag":"MaybeSent","message":"Nobody knows whether it was sent."}""", 422);
        foreach (var failure in new[] { maybeSent, Down(), Lost(), Never() })
        {
            var failing = new Server(failure);
            await Assert.ThrowsAnyAsync<BromateException>(
                () => Send(failing.Client(timeout: TimeSpan.FromMilliseconds(100))));
            Assert.Single(failing.Calls);
        }
        await Assert.ThrowsAsync<MaybeSentException>(() => Send(new Server(maybeSent).Client()));
        // There was no room for it, so nothing was begun.
        var busy = new Server(Answer("{}", 429, "3"), Answer(Called));
        await Send(busy.Client());
        Assert.Equal([3], busy.Waited);
    }

    [Fact]
    public async Task FilesGoToASessionAndComeBackAsTheyAre()
    {
        // It isn't UTF-8.
        byte[] png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x00, 0xFF];
        // One that nobody would name so, with all that means something in an address.
        const string oddPath = "/Größe & #1?/50%+.csv";
        var server = new Server(
            Answer(SessionJson),
            Down(),
            Nothing(),
            Nothing(),
            Bytes(png),
            Bytes([]),
            Answer("""{"data":[{"path":"/a.csv","size":8,"changedAt":"2026-12-24T09:00:00.000Z"}]}"""),
            Nothing());
        var files = (await server.Client().Sessions.GetAsync("session-1")).Files;
        await files.WriteAsync(oddPath, png);
        await files.WriteAsync(".", Array.Empty<byte>());
        Assert.Equal(png, await files.ReadAsync(oddPath));
        Assert.Empty(await files.ReadAsync("/empty"));
        Assert.Equal("/a.csv", Assert.Single(await files.ListAsync()).Path);
        await files.RemoveAsync(oddPath);

        const string content = "/v1/sessions/session-1/files/content?path=";
        const string odd = $"{content}%2FGr%C3%B6%C3%9Fe%20%26%20%231%3F%2F50%25%2B.csv";
        Assert.Equal(
            [
                $"PUT {odd}",
                $"PUT {odd}",
                $"PUT {content}.",
                $"GET {odd}",
                $"GET {content}%2Fempty",
                "GET /v1/sessions/session-1/files",
                $"DELETE {odd}",
            ],
            server.Calls[1..]);
        Assert.Equal([png, png, []], server.Sent[1..4]);
        Assert.All(server.Requests[1..4], request =>
            Assert.Equal("application/octet-stream", request.Content!.Headers.ContentType!.MediaType));
    }

    [Fact]
    public async Task AFileThatCannotBeReadOrWrittenIsAnErrorOfItsOwn()
    {
        var files = new Server(
            Answer("""{"_tag":"FileNotFound","path":"/no.csv","message":"There is no /no.csv."}""", 404),
            Answer("""{"_tag":"FileRefused","path":"/downloads/a","reason":"read_only","message":"It stays."}""", 422))
            .Client().Sessions.Files;
        var missing = await Assert.ThrowsAsync<BromateFileNotFoundException>(
            () => files.ReadAsync("session-1", "/no.csv"));
        Assert.Equal(("/no.csv", "There is no /no.csv."), (missing.Path, missing.Message));
        var refused = await Assert.ThrowsAsync<FileRefusedException>(
            () => files.WriteAsync("session-1", "/downloads/a", new byte[1]));
        Assert.Equal(FileRefusedReason.ReadOnly, refused.Reason);
    }

    [Fact]
    public async Task RowsGoToATableAndComeBackAsTexts()
    {
        var server = new Server(
            Answer(SessionJson),
            Answer("""{"added":1,"updated":0}"""),
            Answer("""{"added":0,"updated":1}"""),
            Answer("""{"rows":[{"shop":"Clogs","price":"12"}],"more":true}"""));
        var tables = (await server.Client().Sessions.GetAsync("session-1")).Tables;
        const string path = "/workspace/prices.csv";
        static JsonObject Row() => new() { ["shop"] = "Clogs", ["price"] = 12, ["note"] = null };
        Assert.Equal(1, (await tables.AppendAsync(new() { Path = path, Rows = [Row()] })).Added);
        var changed = await tables.UpsertAsync(new() { Path = path, Key = ["shop"], Rows = [Row()] });
        Assert.Equal((0, 1), (changed.Added, changed.Updated));
        var found = await tables.RowsAsync(new() { Path = path, Where = new() { ["price"] = 12 } });
        Assert.Equal(("12", true), (Assert.Single(found.Rows)["price"], found.More));
        Assert.Equal(
            [
                "POST /v1/sessions/session-1/tables/rows",
                "PUT /v1/sessions/session-1/tables/rows",
                "POST /v1/sessions/session-1/tables/query",
            ],
            server.Calls[1..]);
        Assert.Equal(
            [
                """{"path":"/workspace/prices.csv","rows":[{"shop":"Clogs","price":12,"note":null}]}""",
                """{"path":"/workspace/prices.csv","key":["shop"],"rows":[{"shop":"Clogs","price":12,"note":null}]}""",
                """{"path":"/workspace/prices.csv","where":{"price":12}}""",
            ],
            server.Bodies[1..]);
    }

    [Fact]
    public async Task WaitingCanBeCancelled()
    {
        using var cancelled = new CancellationTokenSource();
        var server = new Server(Answer(SessionJson), Handoff("waiting"), _ =>
        {
            cancelled.Cancel();
            return Handoff("waiting")(default);
        });
        var session = await server.Client().Sessions.GetAsync("session-1");
        var handoff = await session.Handoffs.CreateAsync(new() { Message = "Sign in" });
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => handoff.WaitAsync(cancelled.Token));
        Assert.Equal(3, server.Calls.Count);
    }
}
