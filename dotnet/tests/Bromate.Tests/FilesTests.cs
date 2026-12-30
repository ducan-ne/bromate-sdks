using System.Net;
using static Bromate.Tests.Server;

namespace Bromate.Tests;

public sealed class FilesTests
{
    /// <summary>What one request takes.</summary>
    private const int Most = 25_000_000;

    private const string Uploads = "POST /v1/sessions/session-1/files/uploads";
    private const string Content = "PUT /v1/sessions/session-1/files/content?path=%2Ffilm.mp4";

    /// <summary>More than that. No two parts of it are the same.</summary>
    private static readonly byte[] Film = [.. Enumerable.Range(0, Most + 1).Select(index => (byte)(index % 251))];

    [Fact]
    public async Task WhatIsTooLargeForARequestGoesInPartsWhichNeedNoKey()
    {
        var server = new Server(
            Down(), UploadIn(3, 10_000_000), Nothing(), Down(), Nothing(), Nothing());
        await server.Client().Sessions.Files.WriteAsync("session-1", "/film.mp4", Film);
        // Making the upload twice does no harm.
        Assert.Equal([Uploads, Uploads, .. new[] { 1, 2, 2, 3 }.Select(part => $"PUT /film/{part}?token=signed")], server.Calls);
        Assert.Equal("""{"path":"/film.mp4","size":25000001}""", server.Bodies[1]);
        foreach (var part in server.Requests.Skip(2))
        {
            Assert.Equal("files.test", part.RequestUri!.Host);
            Assert.Null(part.Headers.Authorization);
            Assert.Equal(["prices"], part.Headers.GetValues("x-program"));
        }
        Assert.Equal(10_000_000, server.Sent[2].Length);
        Assert.True(server.Sent[3].AsSpan().SequenceEqual(server.Sent[4]));
        Assert.True(Film.AsSpan().SequenceEqual([.. server.Sent[2], .. server.Sent[4], .. server.Sent[5]]));
    }

    [Fact]
    public async Task AFileFromTheDiskGoesAsAWhole()
    {
        var path = Path.GetTempFileName();
        try
        {
            await File.WriteAllBytesAsync(path, Film);
            var server = new Server(
                Answer(SessionJson), UploadIn(2, 20_000_000), Nothing(), Down(), Nothing(), Nothing());
            var files = (await server.Client().Sessions.GetAsync("session-1")).Files;
            await using (var film = File.OpenRead(path))
            {
                // Whoever looked at how it begins doesn't lose that.
                film.Position = 12;
                await files.WriteAsync("/film.mp4", film);
                Assert.True(film.CanRead);
            }
            Assert.Equal([20_000_000, 5_000_001, 5_000_001], server.Sent.Skip(2).Select(part => part.Length));
            Assert.True(server.Sent[3].AsSpan().SequenceEqual(server.Sent[4]));
            Assert.True(Film.AsSpan().SequenceEqual([.. server.Sent[2], .. server.Sent[4]]));

            using var small = new MemoryStream("short"u8.ToArray());
            await files.WriteAsync("/film.mp4", small);
            Assert.Equal((Content, "short"), (server.Calls[5], server.Bodies[5]));
        }
        finally
        {
            File.Delete(path);
        }
    }

    [Fact]
    public async Task AStreamHasToSayHowLongItIs()
    {
        using var endless = new System.IO.Pipes.AnonymousPipeServerStream();
        var server = new Server();
        await Assert.ThrowsAsync<ArgumentException>(
            () => server.Client().Sessions.Files.WriteAsync("session-1", "/film.mp4", endless));
        Assert.Empty(server.Calls);
    }

    [Fact]
    public async Task WhatOneRequestTakesGoesInOne()
    {
        var server = new Server(Nothing());
        await server.Client().Sessions.Files.WriteAsync("session-1", "/film.mp4", Film.AsMemory(0, Most));
        Assert.Equal([Content], server.Calls);
        Assert.Equal(Most, server.Sent[0].Length);
        Assert.Equal("Bearer bromate_test", server.Requests[0].Headers.Authorization!.ToString());
    }

    [Fact]
    public async Task APartOrAnUploadThatIsRefusedSaysWhy()
    {
        var server = new Server(
            UploadIn(3, 10_000_000), Nothing(), Text("This link is not valid any more.", 403),
            Answer("""{"_tag":"FileRefused","path":"/film.mp4","reason":"no_room","message":"It is full."}""", 422));
        var files = server.Client().Sessions.Files;
        var late = await Assert.ThrowsAsync<ApiException>(() => files.WriteAsync("session-1", "/film.mp4", Film));
        Assert.Equal((HttpStatusCode.Forbidden, "This link is not valid any more."), (late.StatusCode, late.Message));
        Assert.Equal(3, server.Calls.Count);
        await Assert.ThrowsAsync<FileRefusedException>(() => files.WriteAsync("session-1", "/film.mp4", Film));
        Assert.Equal(4, server.Calls.Count);
    }

    [Fact]
    public async Task AnUploadCanBeGivenToSomebodyElseAndIsNotInLogs()
    {
        var upload = await new Server(UploadIn(1, 100_000_000)).Client()
            .Sessions.Files.CreateUploadAsync("session-1", new() { Path = "/film.mp4", Size = 3 });
        Assert.Equal(["https://files.test/film/1?token=signed"], upload.Urls);
        Assert.DoesNotContain("signed", upload.ToString());
    }

    [Fact]
    public async Task FilesAndFunctionsOfSitesHaveTenMinutesUnlessOneSaysAnotherTime()
    {
        static async Task<IEnumerable<double>> MinutesAsync(TimeSpan? timeout)
        {
            var server = new Server(
                Answer("""{"data":[]}"""), Bytes([1]), Nothing(),
                Answer("""{"browserId":"browser-1","sessionId":"session-1","result":[]}"""));
            var bromate = server.Client(timeout: timeout);
            await bromate.Sessions.Files.ListAsync("session-1");
            await bromate.Sessions.Files.ReadAsync("session-1", "/a");
            await bromate.Sessions.Files.WriteAsync("session-1", "/a", "a"u8.ToArray());
            await bromate.Sites.CallAsync("gmail", "accounts", new());
            return server.Limits.Select(limit => limit.TotalMinutes);
        }
        Assert.Equal([1, 10, 10, 10], await MinutesAsync(null));
        Assert.Equal([5, 5, 5, 5], await MinutesAsync(TimeSpan.FromMinutes(5)));
    }

    private static Func<CancellationToken, Task<HttpResponseMessage>> UploadIn(int parts, int partSize)
    {
        var urls = Enumerable.Range(1, parts).Select(part => $"\"https://files.test/film/{part}?token=signed\"");
        return Answer($$"""{"partSize":{{partSize}},"urls":[{{string.Join(',', urls)}}]}""");
    }
}
