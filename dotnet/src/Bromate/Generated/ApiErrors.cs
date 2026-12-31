// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

internal static class ApiErrors
{
    /// <summary>The exception for what an answer says it is.</summary>
    public static ApiException Of(ErrorAnswer answer) => answer.Text("_tag") switch
    {
        "AlreadyCalled" => new AlreadyCalledException(answer),
        "BrowserIsPrivate" when answer.Text("id") is { } id => new BrowserIsPrivateException(answer, id),
        "BrowserNeeded" => new BrowserNeededException(answer),
        "BrowserNotFound" when answer.Text("id") is { } id => new BrowserNotFoundException(answer, id),
        "BrowserOffline" when answer.Text("id") is { } id => new BrowserOfflineException(answer, id),
        "CallStopped" => new CallStoppedException(answer),
        "DownloadNotFound" when answer.Text("id") is { } id => new DownloadNotFoundException(answer, id),
        "FileNotFound" when answer.Text("path") is { } path => new BromateFileNotFoundException(answer, path),
        "FileRefused" when answer.Text("path") is { } path && answer.Text("reason") is { } reason => new FileRefusedException(answer, path, new FileRefusedReason(reason)),
        "HandoffNotFound" when answer.Text("id") is { } id => new HandoffNotFoundException(answer, id),
        "InvalidRequest" => new InvalidRequestException(answer),
        "MaybeSent" => new MaybeSentException(answer),
        "NeedsConfirmation" => new NeedsConfirmationException(answer),
        "NoPage" when answer.Text("id") is { } id => new NoPageException(answer, id),
        "NotAllowed" when answer.Text("needs") is { } needs => new NotAllowedException(answer, new BrowserAccess(needs)),
        "NotSignedIn" when answer.Text("site") is { } site && answer.Text("url") is { } url => new NotSignedInException(answer, site, url),
        "PageNotRead" when answer.Text("reason") is { } reason => new PageNotReadException(answer, new PageNotReadReason(reason)),
        "PagesNotAllowed" => new PagesNotAllowedException(answer),
        "SessionInUse" => new SessionInUseException(answer),
        "SessionNotFound" when answer.Text("id") is { } id => new SessionNotFoundException(answer, id),
        "SiteFailed" => new SiteFailedException(answer),
        "SiteFunctionNotFound" => new SiteFunctionNotFoundException(answer),
        "SiteNotAllowed" when answer.Text("site") is { } site && answer.Text("needs") is { } needs => new SiteNotAllowedException(answer, site, new SiteLevel(needs)),
        "TooManySessions" when answer.Integer("limit") is { } limit => new TooManySessionsException(answer, limit),
        "Unauthorized" => new UnauthorizedException(answer),
        "WrongArguments" => new WrongArgumentsException(answer),
        _ => new ApiException(answer),
    };
}
