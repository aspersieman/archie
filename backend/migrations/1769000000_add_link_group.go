package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("links")
		if err != nil {
			return err
		}

		if collection.Fields.GetByName("group") == nil {
			collection.Fields.Add(&core.TextField{
				Name: "group",
			})
		}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId("links")
		if err != nil {
			return nil
		}

		field := collection.Fields.GetByName("group")
		if field != nil {
			collection.Fields.RemoveById(field.GetId())
			return app.Save(collection)
		}

		return nil
	})
}
