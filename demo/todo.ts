/**
 * @file todo.ts
 * @description A complex TypeScript demo for a Todo list application.
 * Checks highlighting for decorators, generics, enums, and async operations.
 */

// A mock decorator for logging method calls
function LogMethod(
  target: any,
  propertyKey: string,
  descriptor: PropertyDescriptor
) {
  const originalMethod = descriptor.value;
  descriptor.value = function (...args: any[]) {
    console.log(
      `[LOG] Calling ${propertyKey} with args: ${JSON.stringify(args)}`
    );
    const result = originalMethod.apply(this, args);
    console.log(`[LOG] ${propertyKey} returned: ${JSON.stringify(result)}`);
    return result;
  };
  return descriptor;
}

// Enum for task priorities
export enum TaskPriority {
  Low = "LOW",
  Medium = "MEDIUM",
  High = "HIGH",
  Critical = "CRITICAL",
}

// Interface for the shape of a Todo item
export interface ITodoItem {
  id: string;
  title: string;
  description?: string;
  isCompleted: boolean;
  priority: TaskPriority;
  createdAt: Date;
  completedAt?: Date | null;
  tags: string[];
}

// A generic result type for service operations
export type ServiceResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
};

/**
 * The main class representing a single Todo item.
 */
export class TodoItem implements ITodoItem {
  public readonly id: string;
  public createdAt: Date;
  public completedAt?: Date | null = null;

  constructor(
    public title: string,
    public priority: TaskPriority = TaskPriority.Medium,
    public isCompleted: boolean = false,
    public description: string = "",
    public tags: string[] = []
  ) {
    this.id = this.generateId();
    this.createdAt = new Date();
  }

  // Private helper method to generate a pseudo-random ID
  private generateId(): string {
    return "_" + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Marks the item as completed.
   */
  @LogMethod
  public complete(): void {
    this.isCompleted = true;
    this.completedAt = new Date();
  }

  /**
   * Returns a formatted string representation of the item.
   * @returns {string} The formatted item string.
   */
  public toString(): string {
    const status = this.isCompleted ? "[x]" : "[ ]";
    return `${status} ${this.title} (${this.priority}) - ${this.tags.join(
      ", "
    )}`;
  }
}

/**
 * Service class to manage a list of Todo items.
 */
export class TodoService {
  private todos: Map<string, TodoItem> = new Map();

  // Simulates an asynchronous API call to fetch initial data
  @LogMethod
  public async fetchTodos(): Promise<ServiceResult<TodoItem[]>> {
    return new Promise((resolve) => {
      setTimeout(() => {
        // Mock data
        const mockData = [
          new TodoItem(
            "Buy groceries",
            TaskPriority.High,
            false,
            "Milk, eggs, bread",
            ["shopping"]
          ),
          new TodoItem(
            "Finish TypeScript demo",
            TaskPriority.Critical,
            true,
            "Make it complex",
            ["dev", "vscode"]
          ),
        ];
        mockData.forEach((todo) => this.todos.set(todo.id, todo));
        resolve({
          success: true,
          data: Array.from(this.todos.values()),
          timestamp: Date.now(),
        });
      }, 1500);
    });
  }

  /**
   * Adds a new item to the list.
   * @param title The title of the new item.
   * @param priority The priority of the new item.
   */
  public addTodo(title: string, priority?: TaskPriority): TodoItem {
    const newItem = new TodoItem(title, priority);
    this.todos.set(newItem.id, newItem);
    return newItem;
  }

  // Uses a generic parameter to filter items
  public filterTodos<K extends keyof TodoItem>(
    prop: K,
    value: TodoItem[K]
  ): TodoItem[] {
    const result: TodoItem[] = [];
    for (const item of this.todos.values()) {
      if (item[prop] === value) {
        result.push(item);
      }
    }
    return result;
  }

  get activeCount(): number {
    let count = 0;
    this.todos.forEach((todo) => {
      if (!todo.isCompleted) count++;
    });
    return count;
  }
}

// --- Demo Usage ---
(async () => {
  const service = new TodoService();
  console.log("Fetching todos...");
  const result = await service.fetchTodos();

  if (result.success && result.data) {
    console.log(`Fetched ${result.data.length} items.`);
    const newItem = service.addTodo("Review PRs", TaskPriority.Medium);
    newItem.complete();

    const highPriorityItems = service.filterTodos(
      "priority",
      TaskPriority.High
    );
    console.log(
      "High priority items:",
      highPriorityItems.map((i) => i.title)
    );

    console.log(`Active items count: ${service.activeCount}`);
  } else {
    console.error("Failed to fetch todos:", result.error);
  }
})();
