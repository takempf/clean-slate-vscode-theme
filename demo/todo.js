/**
 * @file todo.js
 * @description A modern JavaScript demo for a Todo list app.
 * Demonstrates ES6+ features, JSDoc, and asynchronous patterns.
 */

// Constants for application settings
const APP_SETTINGS = Object.freeze({
  MAX_ITEMS: 100,
  DEFAULT_FILTER: "all",
  STORAGE_KEY: "js-todo-app-v1",
  API_ENDPOINT: "https://api.example.com/todos",
});

/**
 * Represents a single task in the todo list.
 * @class
 */
class Task {
  /**
   * @param {string} text - The task description.
   * @param {boolean} [completed=false] - The completion status.
   */
  constructor(text, completed = false) {
    this.id = `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    this.text = text;
    this._completed = completed;
    this.createdAt = new Date();
    /** @type {string[]} */
    this.labels = [];
  }

  /**
   * Get the completed status.
   * @returns {boolean}
   */
  get completed() {
    return this._completed;
  }

  /**
   * Set the completed status and log the change.
   * @param {boolean} status
   */
  set completed(status) {
    console.log(
      `[Task ${this.id}] Status changing from ${this._completed} to ${status}`
    );
    this._completed = status;
  }

  toggle() {
    this.completed = !this.completed;
  }

  /**
   * Adds a label to the task.
   * @param {string} label
   * @returns {this} for chaining.
   */
  addLabel(label) {
    if (typeof label === "string" && !this.labels.includes(label)) {
      this.labels.push(label.toLowerCase());
    }
    return this;
  }
}

// Utility function using arrow syntax and destructuring
const formatTaskForDisplay = ({ text, completed, labels }) => {
  const statusMark = completed ? "✅" : "⬜";
  const labelStr = labels.length > 0 ? ` [${labels.join(", ")}]` : "";
  // Using template literals for string interpolation
  return `${statusMark} ${text}${labelStr}`;
};

/**
 * Simulates saving the list to a remote server.
 * @param {Task[]} tasks
 * @returns {Promise<object>}
 */
async function saveToServer(tasks) {
  const payload = JSON.stringify(tasks);
  const headers = new Headers({
    "Content-Type": "application/json",
    "X-App-Version": "1.0.0",
  });

  try {
    console.log(`Attempting to save ${tasks.length} tasks...`);
    // Simulating network request with a timeout Promise
    const response = await new Promise((resolve, reject) => {
      const isSuccess = Math.random() > 0.1; // 90% success rate
      setTimeout(() => {
        if (isSuccess) {
          resolve({ status: 200, message: "Data saved successfully!" });
        } else {
          reject(new Error("503 Service Unavailable"));
        }
      }, 800);
    });

    console.info("Server response:", response.message);
    return response;
  } catch (error) {
    console.error("Save failed:", error);
    throw error; // Re-throw for caller to handle
  }
}

// Main application logic wrapped in an IIFE
(async function initApp() {
  console.log("Initializing Todo App with settings:", APP_SETTINGS);

  // Using let for mutable variables
  let currentFilter = APP_SETTINGS.DEFAULT_FILTER;
  const taskList = [];

  // Creating some initial tasks
  const task1 = new Task("Write JavaScript demo file")
    .addLabel("code")
    .addLabel("urgent");
  const task2 = new Task("Test theme highlighting", true).addLabel("qa");
  const task3 = new Task("Grab a coffee");

  taskList.push(task1, task2, task3);

  // Using array higher-order functions like filter and map
  const openTasks = taskList.filter((t) => !t.completed);
  console.log("--- Open Tasks ---");
  openTasks.map(formatTaskForDisplay).forEach((t) => console.log(t));

  // Using a for...of loop with destructuring
  console.log("\n--- Task Entries ---");
  for (const [index, { id, text }] of taskList.entries()) {
    console.log(`${index + 1}. ${text} (ID: ${id})`);
  }

  // Perform an async operation
  try {
    await saveToServer(taskList);
  } catch (e) {
    console.warn("Could not persist data to server. Continuing locally.");
  }

  console.log("\nApp initialization complete.");
})();
