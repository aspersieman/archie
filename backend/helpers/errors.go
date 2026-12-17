package helpers

import (
	"net/http"

	"github.com/pocketbase/pocketbase/core"
)

type ErrorResponse struct {
	Error   string `json:"error"`
	Message string `json:"message,omitempty"`
}

func JSONError(e *core.RequestEvent, statusCode int, errorMsg string) error {
	return e.JSON(statusCode, ErrorResponse{Error: errorMsg})
}

func JSONSuccess(e *core.RequestEvent, data interface{}) error {
	return e.JSON(http.StatusOK, data)
}

func JSONBadRequest(e *core.RequestEvent, errorMsg string) error {
	return JSONError(e, http.StatusBadRequest, errorMsg)
}

func JSONUnauthorized(e *core.RequestEvent, errorMsg string) error {
	return JSONError(e, http.StatusUnauthorized, errorMsg)
}

func JSONInternalServerError(e *core.RequestEvent, errorMsg string) error {
	return JSONError(e, http.StatusInternalServerError, errorMsg)
}