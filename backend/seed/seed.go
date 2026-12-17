package seed

import (
	"log"

	"github.com/pocketbase/pocketbase/core"
)

const demoEmail = "demo@archie.app"
const demoPassword = "password1234"

func Run(app core.App, reset bool) error {
	existing, _ := app.FindAuthRecordByEmail("users", demoEmail)
	if existing != nil {
		if !reset {
			log.Printf("Seed: demo user %s already exists (use --reset to recreate)", demoEmail)
			return nil
		}
		if err := app.Delete(existing); err != nil {
			return err
		}
	}
	usersCol, err := app.FindCollectionByNameOrId("users")
	if err != nil {
		return err
	}
	user := core.NewRecord(usersCol)
	user.SetEmail(demoEmail)
	user.SetPassword(demoPassword)
	user.Set("name", "Demo User")
	user.Set("verified", true)
	if err := app.Save(user); err != nil {
		return err
	}
	log.Printf("Seed: created demo user %s / %s", demoEmail, demoPassword)
	return nil
}