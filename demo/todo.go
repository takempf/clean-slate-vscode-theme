/*
Package main implements a simple terminal-based todo list manager.
It demonstrates Go syntax including structs, interfaces, concurrency with goroutines,
and error handling.
*/
package main

import (
	"encoding/json"
	"fmt"
	"io/ioutil"
	"log"
	"os"
	"strings"
	"sync"
	"time"
)

// Constants define global configuration variables
const (
	dbFileName     = "todo_db.json"
	maxTimeout     = 5 * time.Second
	defaultPriority = 3
)

// Status represents the state of a todo item.
type Status string

const (
	StatusPending Status = "pending"
	StatusDone    Status = "done"
)

// Storer is an interface for any type that can persist todo items.
type Storer interface {
	Save(items []TodoItem) error
	Load() ([]TodoItem, error)
}

// TodoItem is the main struct representing a task.
// It uses struct tags for JSON serialization control.
type TodoItem struct {
	ID          int       `json:"id"`
	Title       string    `json:"title"`
	Description string    `json:"description,omitempty"`
	IsCompleted bool      `json:"is_completed"`
	Priority    int       `json:"priority"`
	CreatedAt   time.Time `json:"created_at"`
	Tags        []string  `json:"tags,omitempty"`
}

// MarkComplete sets the IsCompleted flag to true for the receiver pointer.
func (t *TodoItem) MarkComplete() {
	t.IsCompleted = true
	fmt.Printf("[Task %d] marked as complete.\n", t.ID)
}

// String provides a formatted string representation of the item.
func (t TodoItem) String() string {
	marker := "[ ]"
	if t.IsCompleted {
		marker = "[x]"
	}
	// Using Sprintf for formatted output
	return fmt.Sprintf("%s %s (Pri: %d) - Created: %s", marker, t.Title, t.Priority, t.CreatedAt.Format("2006-01-02"))
}

// FileStore implements the Storer interface using a local JSON file.
type FileStore struct {
	filename string
}

// Save writes the slice of TodoItems to the file.
func (fs *FileStore) Save(items []TodoItem) error {
	// Defer a message to indicate the end of the save operation
	defer fmt.Println("Finished attempting to save to file.")

	data, err := json.MarshalIndent(items, "", "  ")
	if err != nil {
		return fmt.Errorf("failed to marshal data: %w", err)
	}

	// WriteFile handles creating or truncating the file
	err = ioutil.WriteFile(fs.filename, data, 0644)
	if err != nil {
		return fmt.Errorf("failed to write to %s: %w", fs.filename, err)
	}
	return nil
}

// Load reads the items from the file.
func (fs *FileStore) Load() ([]TodoItem, error) {
	if _, err := os.Stat(fs.filename); os.IsNotExist(err) {
		// Return an empty slice if file doesn't exist yet
		return []TodoItem{}, nil
	}

	data, err := ioutil.ReadFile(fs.filename)
	if err != nil {
		return nil, err
	}

	var items []TodoItem
	if err := json.Unmarshal(data, &items); err != nil {
		return nil, err
	}
	return items, nil
}

// TodoList manages a collection of TodoItems in memory.
type TodoList struct {
	items  []TodoItem
	nextID int
	storer Storer
	// Mutex to protect concurrent access to the items slice
	mu sync.Mutex
}

// NewTodoList creates a new manager with a given Storer.
func NewTodoList(storer Storer) *TodoList {
	tl := &TodoList{
		storer: storer,
		nextID: 1,
	}
	// Ignore error on load for simplicity in this demo
	_ = tl.loadItems()
	return tl
}

func (tl *TodoList) loadItems() error {
	items, err := tl.storer.Load()
	if err != nil {
		return err
	}
	tl.items = items
	// Find the highest ID to set nextID
	maxID := 0
	for _, item := range tl.items {
		if item.ID > maxID {
			maxID = item.ID
		}
	}
	tl.nextID = maxID + 1
	return nil
}

// Add adds a new item in a thread-safe way.
func (tl *TodoList) Add(title string, tags ...string) *TodoItem {
	// Lock mutex before modifying shared state
	tl.mu.Lock()
	defer tl.mu.Unlock()

	newItem := TodoItem{
		ID:          tl.nextID,
		Title:       title,
		IsCompleted: false,
		Priority:    defaultPriority,
		CreatedAt:   time.Now(),
		Tags:        tags,
	}
	tl.items = append(tl.items, newItem)
	tl.nextID++
	return &newItem
}

// BackgroundSync simulates a long-running background process using a goroutine and a channel.
func (tl *TodoList) BackgroundSync(done chan<- bool) {
	fmt.Println("Starting background sync process...")
	// Simulate work
	time.Sleep(2 * time.Second)

	tl.mu.Lock()
	itemsToSave := make([]TodoItem, len(tl.items))
	copy(itemsToSave, tl.items)
	tl.mu.Unlock()

	err := tl.storer.Save(itemsToSave)
	if err != nil {
		log.Printf("Background sync failed: %v", err)
	} else {
		fmt.Println("Background sync completed successfully.")
	}
	// Signal completion on the channel
	done <- true
}

func main() {
	fmt.Println("--- Go Todo Demo Initializing ---")

	store := &FileStore{filename: dbFileName}
	listManager := NewTodoList(store)

	// Add some items
	t1 := listManager.Add("Write Go demo code", "go", "dev")
	listManager.Add("Check theme colors", "qa")
	t3 := listManager.Add("Walk the dog", "personal")

	fmt.Printf("Current list contains %d items.\n", len(listManager.items))

	// Modify items using pointers
	t1.Priority = 1
	t3.MarkComplete()

	fmt.Println("\n--- Active Tasks ---")
	// Range loop over slice
	for _, item := range listManager.items {
		if !item.IsCompleted {
			// Use string manipulation from standard library
			title := strings.ToUpper(item.Title)
			fmt.Printf("- [%d] %s (Tags: %v)\n", item.ID, title, item.Tags)
		}
	}

	// Start background sync
	syncDone := make(chan bool)
	go listManager.BackgroundSync(syncDone)

	fmt.Println("\nMain thread continues doing work...")
	// Wait for background sync to finish with a timeout
	select {
	case <-syncDone:
		fmt.Println("Received sync completion signal.")
	case <-time.After(maxTimeout):
		fmt.Println("Warning: Sync timed out.")
	}

	fmt.Println("--- Demo Finished ---")
}