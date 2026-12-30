using System.Net;

namespace Bromate;

/// <summary>Some of a file. It is read while it is sent, and stays open.</summary>
internal sealed class PartContent(Stream file, long start, long length) : HttpContent
{
    private const int ChunkSize = 81_920;

    protected override Task SerializeToStreamAsync(Stream stream, TransportContext? context) =>
        SerializeToStreamAsync(stream, context, CancellationToken.None);

    protected override async Task SerializeToStreamAsync(
        Stream stream, TransportContext? context, CancellationToken cancellationToken)
    {
        file.Position = start;
        var chunk = new byte[ChunkSize];
        for (var left = length; left > 0;)
        {
            var next = chunk.AsMemory(0, (int)Math.Min(ChunkSize, left));
            // It throws where the file is shorter than it was.
            await file.ReadExactlyAsync(next, cancellationToken).ConfigureAwait(false);
            await stream.WriteAsync(next, cancellationToken).ConfigureAwait(false);
            left -= next.Length;
        }
    }

    protected override bool TryComputeLength(out long computed)
    {
        computed = length;
        return true;
    }
}
