package seed

import (
	"fmt"
	"log"
	"strings"

	"github.com/pocketbase/pocketbase/core"
)

const demoEmail = "demo@archie.app"
const demoPassword = "password1234"

type seedLink struct {
	title   string
	url     string
	group   string
	monitor bool
}

// seedLinks is the demo bookmark set: a few dozen well-known links spread
// across groups so the home screen and the search launcher have plenty to
// chew on. A handful are monitored (including one that is down) to exercise
// the status indicators.
var seedLinks = []seedLink{
	// Development
	{"GitHub", "https://github.com", "Development", true},
	{"GitLab", "https://gitlab.com", "Development", false},
	{"Stack Overflow", "https://stackoverflow.com", "Development", false},
	{"MDN Web Docs", "https://developer.mozilla.org", "Development", false},
	{"npm", "https://www.npmjs.com", "Development", false},
	{"Nuxt", "https://nuxt.com", "Development", false},
	{"Vue.js", "https://vuejs.org", "Development", false},
	{"Tailwind CSS", "https://tailwindcss.com", "Development", false},
	{"PocketBase", "https://pocketbase.io", "Development", false},
	{"Go", "https://go.dev", "Development", false},
	{"Rust", "https://www.rust-lang.org", "Development", false},
	{"Docker", "https://www.docker.com", "Development", false},

	// Work
	{"Gmail", "https://mail.google.com", "Work", false},
	{"Google Calendar", "https://calendar.google.com", "Work", false},
	{"Google Drive", "https://drive.google.com", "Work", false},
	{"Notion", "https://www.notion.so", "Work", false},
	{"Slack", "https://slack.com", "Work", false},
	{"Figma", "https://www.figma.com", "Work", false},
	{"Linear", "https://linear.app", "Work", false},
	{"Zoom", "https://zoom.us", "Work", false},

	// Reading
	{"Wikipedia", "https://www.wikipedia.org", "Reading", false},
	{"BBC News", "https://www.bbc.com", "Reading", false},
	{"The Guardian", "https://www.theguardian.com", "Reading", false},
	{"Ars Technica", "https://arstechnica.com", "Reading", false},
	{"Medium", "https://medium.com", "Reading", false},
	{"Substack", "https://substack.com", "Reading", false},

	// Watch & Listen
	{"YouTube", "https://www.youtube.com", "Watch & Listen", true},
	{"Twitch", "https://www.twitch.tv", "Watch & Listen", false},
	{"Spotify", "https://open.spotify.com", "Watch & Listen", false},
	{"Netflix", "https://www.netflix.com", "Watch & Listen", false},
	{"Internet Archive", "https://archive.org", "Watch & Listen", false},
	{"Letterboxd", "https://letterboxd.com", "Watch & Listen", false},

	// Tools
	{"Google Maps", "https://maps.google.com", "Tools", false},
	{"Google Translate", "https://translate.google.com", "Tools", false},
	{"ChatGPT", "https://chatgpt.com", "Tools", false},
	{"Claude", "https://claude.ai", "Tools", false},
	{"Reddit", "https://www.reddit.com", "Tools", false},
	{"Amazon", "https://www.amazon.com", "Tools", false},
	{"Down Test Site", "https://offline.example.com", "Tools", true},
	{"Localhost", "http://localhost:3000", "Tools", false},
	{"Example SSH Server", "ssh://user@server.example.com", "Tools", false},

	// No group
	{"Example Domain", "https://example.com", "", true},
	{"OpenStreetMap", "https://www.openstreetmap.org", "", false},
}

func Run(app core.App, reset bool) error {
	existing, _ := app.FindAuthRecordByEmail("users", demoEmail)
	if existing != nil && existingHasLinks(app, existing) && !reset {
		log.Printf("Seed: demo user %s and its links already exist (use --reset to recreate)", demoEmail)
		return nil
	}
	if existing != nil && reset {
		if err := app.Delete(existing); err != nil {
			return err
		}
	}

	user := existing
	if user == nil || reset {
		usersCol, err := app.FindCollectionByNameOrId("users")
		if err != nil {
			return err
		}
		user = core.NewRecord(usersCol)
		user.SetEmail(demoEmail)
		user.SetPassword(demoPassword)
		user.Set("name", "Demo User")
		user.Set("verified", true)
		if err := app.Save(user); err != nil {
			return err
		}
		log.Printf("Seed: created demo user %s / %s", demoEmail, demoPassword)
	}

	if err := seedDemoLinks(app, user); err != nil {
		return err
	}
	log.Printf("Seed: created %d demo links for %s", len(seedLinks), demoEmail)
	return nil
}

func existingHasLinks(app core.App, user *core.Record) bool {
	links, err := app.FindRecordsByFilter("links", fmt.Sprintf(`user = "%s"`, user.Id), "", 1, 0)
	return err == nil && len(links) > 0
}

func seedDemoLinks(app core.App, user *core.Record) error {
	linksCol, err := app.FindCollectionByNameOrId("links")
	if err != nil {
		return err
	}
	for i, link := range seedLinks {
		record := core.NewRecord(linksCol)
		record.Set("title", link.title)
		record.Set("url", link.url)
		if strings.HasPrefix(strings.ToLower(link.url), "ssh://") {
			record.Set("type", "ssh")
		} else {
			record.Set("type", "web")
		}
		record.Set("group", link.group)
		record.Set("monitor_enabled", link.monitor)
		record.Set("order", i+1)
		record.Set("user", user.Id)
		if err := app.Save(record); err != nil {
			return fmt.Errorf("seed link %q: %w", link.title, err)
		}
	}
	return nil
}
