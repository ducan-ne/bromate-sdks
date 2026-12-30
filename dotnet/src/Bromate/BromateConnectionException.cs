namespace Bromate;

/// <summary>Bromate can't be reached, or the connection was lost before it answered.</summary>
public class BromateConnectionException : BromateException
{
    internal BromateConnectionException(string message, Exception cause) : base(message, cause)
    {
    }
}
