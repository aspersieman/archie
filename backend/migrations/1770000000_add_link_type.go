package migrations

import (
	"strings"

	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("links")
		if err != nil {
			return err
		}

		if collection.Fields.GetByName("type") == nil {
			collection.Fields.Add(&core.SelectField{
				Name:      "type",
				Values:    []string{"web", "ssh"},
				MaxSelect: 1,
			})
		}

		if err := app.Save(collection); err != nil {
			return err
		}

		// Backfill any pre-existing ssh:// links: mark them as ssh and
		// turn off monitoring, which cannot apply to them.
		records, err := app.FindAllRecords("links")
		if err != nil {
			return err
		}
		for _, record := range records {
			if !strings.HasPrefix(strings.ToLower(strings.TrimSpace(record.GetString("url"))), "ssh://") {
				continue
			}
			record.Set("type", "ssh")
			record.Set("monitor_enabled", false)
			if err := app.Save(record); err != nil {
				return err
			}
		}

		return nil
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("links")
		if err != nil {
			return err
		}

		field := collection.Fields.GetByName("type")
		if field != nil {
			collection.Fields.RemoveById(field.GetId())
			return app.Save(collection)
		}

		return nil
	})
}
