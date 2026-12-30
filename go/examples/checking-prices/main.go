// Opens a page in one of your browsers, and prints its title:
//
//	go run . <browser id>
//
// The key is in BROMATE_API_KEY. Without an id it prints the browsers you can choose from.
package main

import (
	"context"
	"fmt"
	"log"
	"os"
	"os/signal"

	bromate "bromate.co/go"
	"github.com/chromedp/chromedp"
	"github.com/chromedp/chromedp/remote"
)

func main() {
	// Ctrl+C ends ctx and not the program, so that what is deferred below still happens.
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	if err := checkPrices(ctx, os.Args[1:]); err != nil {
		log.Fatal(err)
	}
}

func checkPrices(ctx context.Context, args []string) error {
	client, err := bromate.NewClient()
	if err != nil {
		return err
	}
	browsers, err := client.Browsers.List(ctx)
	if err != nil {
		return err
	}
	for _, browser := range browsers.Data {
		state := "offline"
		if browser.Online {
			state = "online"
		}
		fmt.Printf("%s  %s (%s)\n", browser.ID, browser.Name, state)
	}
	if len(args) == 0 {
		return nil
	}

	session, err := client.Sessions.Create(ctx, bromate.NewSession{BrowserID: args[0], Title: "Checking prices"})
	if err != nil {
		return err
	}
	defer session.End(ctx)
	fmt.Println("Watch it at", session.ViewerURL)

	browser, disconnect := remote.NewAllocator(ctx, session.CDPURL)
	defer disconnect()
	page, closePage := chromedp.NewContext(browser)
	defer closePage()
	if err := chromedp.Do(page, chromedp.Navigate("https://example.com")); err != nil {
		return err
	}
	title, err := chromedp.Run(page, chromedp.Title())
	if err != nil {
		return err
	}
	fmt.Println(title)
	return nil
}
