package routes

import (
	"net/http"
	"net/url"
	"strings"
	"time"

	"archie/helpers"

	"github.com/pocketbase/pocketbase/core"
)

func CheckLinkNow(e *core.RequestEvent) error {
	user, err := helpers.GetAuthenticatedUser(e)
	if err != nil {
		return err
	}
	id := e.Request.PathValue("id")
	if id == "" {
		return helpers.JSONBadRequest(e, "missing id")
	}
	link, err := e.App.FindRecordById("links", id)
	if err != nil {
		return helpers.JSONBadRequest(e, "link not found")
	}
	if link.GetString("user") != user.Id {
		return helpers.JSONUnauthorized(e, "not allowed")
	}
	url := link.GetString("url")
	if link.GetString("type") == "ssh" || !isHTTPURL(url) {
		return helpers.JSONBadRequest(e, "SSH links cannot be monitored")
	}
	isUp := false
	client := &http.Client{Timeout: 8 * time.Second}
	req, _ := http.NewRequest("HEAD", url, nil)
	if req != nil {
		resp, err := client.Do(req)
		if err != nil {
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
	link.Set("is_up", isUp)
	link.Set("last_checked", time.Now().UTC().Format(time.RFC3339))
	if err := e.App.Save(link); err != nil {
		return helpers.JSONInternalServerError(e, "failed to save")
	}
	return helpers.JSONSuccess(e, map[string]any{
		"is_up":        isUp,
		"last_checked": link.GetString("last_checked"),
	})
}

func isHTTPURL(raw string) bool {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || u.Host == "" {
		return false
	}
	scheme := strings.ToLower(u.Scheme)
	return scheme == "http" || scheme == "https"
}