using System.Net;
using static Bromate.Tests.Server;

namespace Bromate.Tests;

public sealed class ConnectionTests
{
    [Fact]
    public async Task TakesKeyAndAddressFromTheEnvironment()
    {
        Environment.SetEnvironmentVariable("BROMATE_API_KEY", "");
        Assert.Contains("Make one under “Who has access”", Assert.Throws<BromateException>(() => new BromateClient()).Message);
        try
        {
            Environment.SetEnvironmentVariable("BROMATE_API_KEY", "from-environment");
            Environment.SetEnvironmentVariable("BROMATE_BASE_URL", "https://environment.test/");
            var server = new Server(Answer("""{"data":[]}"""));
            using var http = new HttpClient(server);
            await new BromateClient(new() { HttpClient = http }).Browsers.ListAsync();
            Assert.Equal("https://environment.test/v1/browsers", server.Requests[0].RequestUri!.ToString());
            Assert.Equal("Bearer from-environment", server.Requests[0].Headers.Authorization!.ToString());
        }
        finally
        {
            Environment.SetEnvironmentVariable("BROMATE_API_KEY", null);
            Environment.SetEnvironmentVariable("BROMATE_BASE_URL", null);
        }
    }

    [Fact]
    public async Task LeavesTheHttpClientItWasGivenOpen()
    {
        var server = new Server(Answer("""{"data":[]}"""));
        using var http = new HttpClient(server);
        new BromateClient(new() { ApiKey = "bromate_test", HttpClient = http }).Dispose();
        Assert.Empty(await new BromateClient(new() { ApiKey = "bromate_test", HttpClient = http }).Browsers.ListAsync());
    }

    [Fact]
    public async Task AnIdLeadsNowhereElse()
    {
        var server = new Server(Answer(BrowserJson));
        var bromate = server.Client();
        await bromate.Browsers.GetAsync("a/../b?c");
        foreach (var id in new[] { "", ".", "..", null })
        {
            await Assert.ThrowsAsync<ArgumentException>(() => bromate.Sessions.EndAsync(id!));
        }
        Assert.Equal(["GET /v1/browsers/a%2F..%2Fb%3Fc"], server.Calls);
        Assert.Equal(["prices"], server.Requests[0].Headers.GetValues("x-program"));
    }

    [Fact]
    public async Task ErrorsHaveTheClassTheApiHasForThem()
    {
        const string body = """{"_tag":"NotAllowed","needs":"manage","message":"You may not share it."}""";
        var bromate = new Server(Answer(body, 403)).Client();
        var error = await Assert.ThrowsAsync<NotAllowedException>(
            () => bromate.Browsers.UpdateAsync("browser-1", new() { Shared = BrowserShared.View }));
        Assert.Equal("You may not share it.", error.Message);
        Assert.Equal((HttpStatusCode.Forbidden, body), (error.StatusCode, error.Body));
        Assert.Equal(BrowserAccess.Manage, error.Needs);
    }

    [Theory]
    [InlineData("""{"_tag":"New","message":"Something new"}""", "Something new")]
    [InlineData("""{"_tag":"SessionNotFound"}""", "status 418")]
    [InlineData("<h1>Not here</h1>", "status 418")]
    [InlineData("", "status 418")]
    public async Task ErrorsItDoesNotKnow(string body, string message)
    {
        var bromate = new Server(Answer(body, 418)).Client();
        var error = await Assert.ThrowsAsync<ApiException>(() => bromate.Browsers.ListAsync());
        Assert.Contains(message, error.Message);
        Assert.Equal(((HttpStatusCode)418, body), (error.StatusCode, error.Body));
    }

    [Fact]
    public async Task SomethingElseThanTheApiAnswers()
    {
        var server = new Server(Answer("<h1>Welcome</h1>"), Answer("<h1>Welcome</h1>"));
        var bromate = server.Client();
        var error = await Assert.ThrowsAsync<BromateException>(() => bromate.Browsers.ListAsync());
        Assert.Contains("Is it Bromate's API?", error.Message);
        // This one expects no answer, and would else believe that it worked.
        await Assert.ThrowsAsync<BromateException>(() => bromate.Sessions.EndAsync("session-1"));
        Assert.Equal(2, server.Calls.Count);
    }

    [Fact]
    public async Task SendsAgainWhileThatMayHelp()
    {
        var server = new Server(Down(), Lost(), Answer($$"""{"data":[{{BrowserJson}}]}"""));
        Assert.Equal("Work laptop", Assert.Single(await server.Client().Browsers.ListAsync()).Name);
        Assert.InRange(server.Waited[0], 0.375, 0.5);
        Assert.InRange(server.Waited[1], 0.75, 1);
    }

    [Fact]
    public async Task GivesUp()
    {
        var server = new Server(Lost(), Lost(), Lost());
        var error = await Assert.ThrowsAsync<BromateConnectionException>(() => server.Client().Browsers.ListAsync());
        Assert.Equal("Bromate can't be reached at https://api.test.", error.Message);
        Assert.Equal(3, server.Calls.Count);
        var late = new Server(Never()).Client(maxRetries: 0, timeout: TimeSpan.FromMilliseconds(1));
        await Assert.ThrowsAsync<BromateTimeoutException>(() => late.Browsers.ListAsync());
    }

    [Fact]
    public async Task CancellingIsNoTimeout()
    {
        using var cancelled = new CancellationTokenSource();
        var server = new Server(Never());
        var list = server.Client().Browsers.ListAsync(cancelled.Token);
        cancelled.Cancel();
        var error = await Assert.ThrowsAnyAsync<OperationCanceledException>(() => list);
        Assert.Equal(cancelled.Token, error.CancellationToken);
        Assert.Single(server.Calls);
    }

    [Fact]
    public async Task MakesNothingTwice()
    {
        foreach (var failure in new[] { Down(), Lost() })
        {
            var failing = new Server(failure);
            await Assert.ThrowsAnyAsync<BromateException>(
                () => failing.Client().Sessions.CreateAsync(new() { BrowserId = "browser-1" }));
            Assert.Single(failing.Calls);
        }
        // It wasn't looked at.
        var busy = new Server(Answer("{}", 429, "3"), Answer(SessionJson), Answer("{}", 429, "3600"));
        await busy.Client().Sessions.CreateAsync(new() { BrowserId = "browser-1" });
        Assert.Equal([3], busy.Waited);
        await Assert.ThrowsAsync<ApiException>(() => busy.Client().Browsers.ListAsync());
        Assert.Equal([3], busy.Waited);
    }

    [Fact]
    public async Task HasEndedWhatIsGoneTheNextTime()
    {
        var bromate = new Server(Lost(), SessionNotFound(), SessionNotFound()).Client();
        await bromate.Sessions.EndAsync("session-1");
        await Assert.ThrowsAsync<SessionNotFoundException>(() => bromate.Sessions.EndAsync("session-1"));
    }
}
