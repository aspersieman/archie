package main

import (
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"archie/config"
	"archie/routes"
	"archie/seed"
	"archie/ui"

	"github.com/joho/godotenv"
	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"
	"github.com/spf13/cobra"

	_ "archie/migrations"
)

func init() {
	godotenv.Load()
	if err := config.Init(); err != nil {
		log.Printf("Warning: Failed to initialize config: %v", err)
	}
}

func main() {
	app := pocketbase.New()

	isGoRun := strings.HasPrefix(os.Args[0], os.TempDir())

	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		Automigrate: isGoRun,
	})

	var reset bool
	seedCmd := &cobra.Command{
		Use:   "seed",
		Short: "Seed the database with demo data",
		RunE: func(cmd *cobra.Command, args []string) error {
			if err := app.Bootstrap(); err != nil {
				return err
			}
			if _, err := core.NewMigrationsRunner(app, core.AppMigrations).Up(); err != nil {
				return err
			}
			return seed.Run(app, reset)
		},
	}
	seedCmd.Flags().BoolVar(&reset, "reset", false, "remove existing demo data before seeding")
	app.RootCmd.AddCommand(seedCmd)

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		// Static UI
		se.Router.GET("/{path...}", apis.Static(ui.DistDirFS, true)).
			BindFunc(func(e *core.RequestEvent) error {
				switch e.Request.URL.Path {
				case "/", "/sw.js", "/manifest.webmanifest":
					e.Response.Header().Set("Cache-Control", "no-cache")
				default:
					e.Response.Header().Set("Cache-Control", "max-age=1209600, stale-while-revalidate=86400")
				}
				return e.Next()
			}).
			Bind(apis.Gzip())

		// API routes (optional helpers)
		se.Router.POST("/api/links/{id}/check", routes.CheckLinkNow)

		return se.Next()
	})

	// Periodic link monitoring: every 2 minutes
	app.Cron().Add("check_links", "*/2 * * * *", func() {
		checkAllMonitoredLinks(app)
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}

func checkAllMonitoredLinks(app *pocketbase.PocketBase) {
	links, err := app.FindRecordsByFilter("links", "monitor_enabled = true", "", 200, 0)
	if err != nil {
		log.Printf("monitor: failed to fetch links: %v", err)
		return
	}
	client := &http.Client{Timeout: 8 * time.Second}
	for _, link := range links {
		url := link.GetString("url")
		isUp := false
		if url != "" {
			req, _ := http.NewRequest("HEAD", url, nil)
			if req != nil {
				resp, err := client.Do(req)
				if err != nil {
					// try GET
					resp2, err2 := client.Get(url)
					if err2 == nil {
						isUp = resp2.StatusCode >= 200 && resp2.StatusCode < 400
						resp2.Body.Close()
					}
				} else {
					isUp = resp.StatusCode >= 200 && resp.StatusCode < 400
					resp.Body.Close()
				}
			}
		}
		link.Set("is_up", isUp)
		link.Set("last_checked", time.Now().UTC().Format(time.RFC3339))
		if err := app.Save(link); err != nil {
			log.Printf("monitor: failed to save link %s: %v", link.Id, err)
		}
	}
}
