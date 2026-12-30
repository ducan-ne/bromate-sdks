namespace Bromate;

/// <summary>Bromate didn't answer in time.</summary>
public sealed class BromateTimeoutException : BromateConnectionException
{
    internal BromateTimeoutException(string message, Exception cause) : base(message, cause)
    {
    }
}
