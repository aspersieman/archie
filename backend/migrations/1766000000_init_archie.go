package migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
	"github.com/pocketbase/pocketbase/tools/types"
)

func init() {
	m.Register(func(app core.App) error {
		users, err := app.FindCollectionByNameOrId("users")
		if err != nil {
			return err
		}
		// Keep users authenticated for a longer time (30 days)
		users.AuthToken.Duration = 2592000

		if err := app.Save(users); err != nil {
			return err
		}

		links := core.NewBaseCollection("links")
		links.ListRule = types.Pointer("user = @request.auth.id && @request.auth.verified = true")
		links.ViewRule = types.Pointer("user = @request.auth.id && @request.auth.verified = true")
		links.CreateRule = types.Pointer("@request.auth.id != '' && @request.auth.verified = true && @request.body.user = @request.auth.id")
		links.UpdateRule = types.Pointer("user = @request.auth.id && @request.auth.verified = true")
		links.DeleteRule = types.Pointer("user = @request.auth.id && @request.auth.verified = true")

		links.Fields.Add(
			&core.TextField{
				Name:     "title",
				Required: true,
			},
			&core.URLField{
				Name:     "url",
				Required: true,
			},
			&core.TextField{
				Name: "icon",
			},
			&core.BoolField{
				Name: "monitor_enabled",
			},
			&core.BoolField{
				Name: "is_up",
			},
			&core.DateField{
				Name: "last_checked",
			},
			&core.NumberField{
				Name: "order",
			},
			&core.RelationField{
				Name:          "user",
				CollectionId:  users.Id,
				CascadeDelete: true,
				MaxSelect:     1,
				Required:      true,
			},
			&core.AutodateField{
				Name:     "created",
				OnCreate: true,
			},
			&core.AutodateField{
				Name:     "updated",
				OnCreate: true,
				OnUpdate: true,
			},
		)

		if err := app.Save(links); err != nil {
			return err
		}

		return nil
	}, func(app core.App) error {
		// revert users token duration
		if users, err := app.FindCollectionByNameOrId("users"); err == nil {
			users.AuthToken.Duration = 604800
			_ = app.Save(users)
		}
		col, err := app.FindCollectionByNameOrId("links")
		if err != nil {
			return nil
		}
		return app.Delete(col)
	})
}