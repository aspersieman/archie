package config

import (
	"log"
	"os"
)

var (
	// FrontendURL is the base URL for the frontend application
	FrontendURL string

	// AppEnv is the application environment (development, production, etc.)
	AppEnv string
)

// Init loads configuration from environment variables
func Init() error {
	FrontendURL = getEnv("FRONTEND_URL", "http://localhost:3000")
	if FrontendURL == "" {
		log.Printf("Warning: FRONTEND_URL not set, using default: http://localhost:3000")
		FrontendURL = "http://localhost:3000"
	}
	AppEnv = getEnv("APP_ENV", "development")
	return nil
}

func getEnv(key, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}