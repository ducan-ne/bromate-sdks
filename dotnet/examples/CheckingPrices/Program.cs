// Opens a page in a browser of your workspace, and prints its title. The key is in BROMATE_API_KEY:
// dotnet run --project examples/CheckingPrices <the browser's id>
using Bromate;
using Microsoft.Playwright;

using var bromate = new BromateClient();

foreach (var each in await bromate.Browsers.ListAsync())
{
    Console.WriteLine($"{each.Id}  {each.Name}{(each.Online ? "" : " (offline)")}");
}

if (args is not [var browserId])
{
    Console.Error.WriteLine("Say which browser to work in, by its id.");
    return 1;
}

await using var session = await bromate.Sessions.CreateAsync(new() { BrowserId = browserId, Title = "Checking prices" });
Console.WriteLine($"Watch it at {session.ViewerUrl}");

using var playwright = await Playwright.CreateAsync();
var browser = await playwright.Chromium.ConnectOverCDPAsync(session.CdpUrl);
var page = await browser.Contexts[0].NewPageAsync();
await page.GotoAsync("https://example.com");
Console.WriteLine(await page.TitleAsync());
return 0;
