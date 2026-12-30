namespace Bromate;

/// <summary>What is to be in a file, of which some is sent at a time.</summary>
internal sealed class Source(long size, Func<long, long, HttpContent> part)
{
    public long Size => size;

    /// <summary>Some of it, for one try of a request.</summary>
    public HttpContent Part(long start, long length) => part(start, length);

    public static Source Of(ReadOnlyMemory<byte> data) =>
        new(data.Length, (start, length) => new ReadOnlyMemoryContent(data.Slice((int)start, (int)length)));

    public static Source Of(Stream file)
    {
        ArgumentNullException.ThrowIfNull(file);
        if (!file.CanSeek)
        {
            throw new ArgumentException("This stream doesn't say how long it is. Save it to a file first.", nameof(file));
        }
        return new(file.Length, (start, length) => new PartContent(file, start, length));
    }
}
