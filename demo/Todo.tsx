/**
 * Todo.tsx
 * React/TypeScript component logic test.
 */
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  ChangeEvent,
} from "react";

// --- Types & Interfaces ---

type Status = "idle" | "loading" | "success" | "error";

interface TodoItem {
  id: string;
  text: string;
  isDone: boolean;
  tags?: string[];
}

interface TodoListProps<T extends object> {
  initialItems: TodoItem[];
  config: T;
  onSave: (items: TodoItem[]) => Promise<void>;
}

// --- Components ---

export const TodoList = <T extends { theme: string }>({
  initialItems,
  config,
  onSave,
}: TodoListProps<T>): JSX.Element => {
  // State Hooks with Generics
  const [todos, setTodos] = useState<TodoItem[]>(initialItems);
  const [status, setStatus] = useState<Status>("idle");
  const [inputValue, setInputValue] = useState<string>("");

  // Computed values (useMemo)
  const activeCount = useMemo(() => {
    return todos.filter((t) => !t.isDone).length;
  }, [todos]);

  // Side Effects (useEffect)
  useEffect(() => {
    if (status === "success") {
      console.log(`Saved ${todos.length} items with theme ${config.theme}`);
    }
  }, [status, todos, config.theme]);

  // Event Handlers
  const handleAdd = useCallback(() => {
    if (!inputValue.trim()) return;

    const newItem: TodoItem = {
      id: crypto.randomUUID(),
      text: inputValue,
      isDone: false,
    };

    setTodos((prev) => [...prev, newItem]);
    setInputValue("");
  }, [inputValue]);

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isDone: !t.isDone } : t))
    );
  };

  // Render
  return (
    <div className="todo-container" role="main">
      <header
        style={{ borderColor: config.theme === "dark" ? "#333" : "#ddd" }}
      >
        <h1>Tasks ({activeCount})</h1>
        {status === "loading" && <span className="spinner">Saving...</span>}
      </header>

      <div className="input-group">
        <input
          type="text"
          value={inputValue}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            setInputValue(e.target.value)
          }
          placeholder="What needs to be done?"
        />
        <button onClick={handleAdd} disabled={status === "loading"}>
          Add Task
        </button>
      </div>

      <ul className="list-disc">
        {todos.map((todo) => (
          <li key={todo.id} className={todo.isDone ? "opacity-50" : ""}>
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={todo.isDone}
                onChange={() => toggleTodo(todo.id)}
              />
              <span className="ml-2">{todo.text}</span>
            </label>
            {/* Conditional Rendering */}
            {todo.tags && (
              <div className="tags">
                {todo.tags.map((tag) => (
                  <span key={tag} className="badge">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
};
