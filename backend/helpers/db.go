package helpers

import (
	"fmt"

	"github.com/pocketbase/pocketbase/core"
)

func FindCollectionByName(app core.App, collectionName string) (*core.Collection, error) {
	collection, err := app.FindCollectionByNameOrId(collectionName)
	if err != nil {
		return nil, fmt.Errorf("failed to find %s collection: %w", collectionName, err)
	}
	return collection, nil
}

func FindRecordByID(app core.App, collectionName string, recordID string) (*core.Record, error) {
	collection, err := FindCollectionByName(app, collectionName)
	if err != nil {
		return nil, err
	}
	record, err := app.FindRecordById(collection, recordID)
	if err != nil {
		return nil, fmt.Errorf("failed to find record %s in %s: %w", recordID, collectionName, err)
	}
	return record, nil
}

func SaveRecord(app core.App, record *core.Record) error {
	if err := app.Save(record); err != nil {
		return fmt.Errorf("failed to save record: %w", err)
	}
	return nil
}

func CreateRecord(app core.App, collectionName string) (*core.Record, error) {
	collection, err := FindCollectionByName(app, collectionName)
	if err != nil {
		return nil, err
	}
	return core.NewRecord(collection), nil
}