// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>How the types are read and written, without reflection.</summary>
[JsonSourceGenerationOptions(
    PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(AskedRows))]
[JsonSerializable(typeof(Browser))]
[JsonSerializable(typeof(BrowserShared?))]
[JsonSerializable(typeof(BrowserUpdate))]
[JsonSerializable(typeof(ChangedRows))]
[JsonSerializable(typeof(Download))]
[JsonSerializable(typeof(FoundRows))]
[JsonSerializable(typeof(Handoff))]
[JsonSerializable(typeof(Listed<Browser>))]
[JsonSerializable(typeof(Listed<Download>))]
[JsonSerializable(typeof(Listed<Session>))]
[JsonSerializable(typeof(Listed<SessionFile>))]
[JsonSerializable(typeof(Listed<Site>))]
[JsonSerializable(typeof(NewHandoff))]
[JsonSerializable(typeof(NewRows))]
[JsonSerializable(typeof(NewScrape))]
[JsonSerializable(typeof(NewSession))]
[JsonSerializable(typeof(NewSiteCall))]
[JsonSerializable(typeof(NewUpload))]
[JsonSerializable(typeof(ScrapedLink))]
[JsonSerializable(typeof(ScrapedPage))]
[JsonSerializable(typeof(Session))]
[JsonSerializable(typeof(SessionFile))]
[JsonSerializable(typeof(Site))]
[JsonSerializable(typeof(SiteAnswer))]
[JsonSerializable(typeof(SiteDescription))]
[JsonSerializable(typeof(SiteFunction))]
[JsonSerializable(typeof(SiteParameter))]
[JsonSerializable(typeof(Upload))]
[JsonSerializable(typeof(UpsertedRows))]
internal sealed partial class ApiJson : JsonSerializerContext;
