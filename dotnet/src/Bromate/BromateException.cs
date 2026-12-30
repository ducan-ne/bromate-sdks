namespace Bromate;

/// <summary>What the SDK throws when something went wrong with a request, whatever it was.</summary>
public class BromateException : Exception
{
    internal BromateException(string message, Exception? cause = null) : base(message, cause)
    {
    }
}
