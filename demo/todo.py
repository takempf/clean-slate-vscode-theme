"""
todo.py
A demonstration of a Todo list manager written in Python.
Testing syntax highlighting for classes, decorators, type hints, and control flow.
"""

import json
import time
from dataclasses import dataclass, field, asdict
from datetime import datetime
from enum import Enum
from typing import List, Optional, Dict, Any, Generator
from pathlib import Path

# Constants
DB_FILE = Path("todos.json")
DATE_FORMAT = "%Y-%m-%d %H:%M:%S"

class TaskStatus(Enum):
    """Enum representing the status of a task."""
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"

class TodoError(Exception):
    """Base class for exceptions in this module."""
    pass

class TaskNotFound(TodoError):
    """Raised when a specific task cannot be found."""
    def __init__(self, task_id: int):
        self.task_id = task_id
        super().__init__(f"Task with ID {task_id} not found.")

# A decorator to measure the execution time of a function
def timer_decorator(func):
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        print(f"[INFO] Function '{func.__name__}' took {end_time - start_time:.4f}s to execute.")
        return result
    return wrapper

@dataclass
class Task:
    """
    A data class representing a single task.
    """
    id: int
    title: string
    description: str = ""
    status: TaskStatus = TaskStatus.TODO
    created_at: str = field(default_factory=lambda: datetime.now().strftime(DATE_FORMAT))
    tags: List[str] = field(default_factory=list)

    @property
    def is_complete(self) -> bool:
        """Returns True if the task status is DONE."""
        return self.status == TaskStatus.DONE

    def mark_done(self) -> None:
        self.status = TaskStatus.DONE
        print(f"Task '{self.title}' marked as done.")

    def to_dict(self) -> Dict[str, Any]:
        """Serializes the task to a dictionary, converting Enum to string."""
        data = asdict(self)
        data["status"] = self.status.value
        return data

class TodoManager:
    """
    Manages a collection of Tasks, handling storage and retrieval.
    """
    def __init__(self):
        self._tasks: Dict[int, Task] = {}
        self._next_id = 1
        self.load_from_db()

    def __len__(self):
        return len(self._tasks)

    def _get_next_id(self) -> int:
        """Helper to generate a new unique ID."""
        current_id = self._next_id
        self._next_id += 1
        return current_id

    @timer_decorator
    def add_task(self, title: str, description: str = "", tags: Optional[List[str]] = None) -> Task:
        """Creates and adds a new task."""
        new_id = self._get_next_id()
        new_task = Task(
            id=new_id,
            title=title,
            description=description,
            tags=tags if tags else []
        )
        self._tasks[new_id] = new_task
        return new_task

    def get_task(self, task_id: int) -> Task:
        """Retrieves a task by its ID."""
        try:
            return self._tasks[task_id]
        except KeyError as e:
            raise TaskNotFound(task_id) from e

    def search_tasks(self, keyword: str) -> List[Task]:
        """Finds tasks containing the keyword in their title using a list comprehension."""
        return [
            task for task in self._tasks.values()
            if keyword.lower() in task.title.lower()
        ]

    def get_incomplete_tasks(self) -> Generator[Task, None, None]:
        """A generator that yields incomplete tasks one by one."""
        for task in self._tasks.values():
            if not task.is_complete:
                yield task

    def save_to_db(self) -> None:
        """Persists the current state to a JSON file using a context manager."""
        data_to_save = [task.to_dict() for task in self._tasks.values()]
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(data_to_save, f, indent=2)
            print(f"Successfully saved {len(self)} tasks to {DB_FILE}.")
        except IOError as e:
            print(f"[ERROR] Could not save to database: {e}")

    def load_from_db(self) -> None:
        """Loads tasks from the JSON database if it exists."""
        if not DB_FILE.exists():
            return

        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                for item in data:
                    # Convert status string back to Enum
                    item["status"] = TaskStatus(item["status"])
                    task = Task(**item)
                    self._tasks[task.id] = task
                    # Ensure next_id is correct after loading
                    if task.id >= self._next_id:
                        self._next_id = task.id + 1
        except (IOError, json.JSONDecodeError) as e:
            print(f"[WARNING] Could not load existing database: {e}")

# --- Demo Execution ---
if __name__ == "__main__":
    print("--- Starting Todo Manager Demo ---")
    manager = TodoManager()

    # Add some sample tasks
    t1 = manager.add_task("Create Python demo file", "Ensure it has good syntax coverage.", ["dev", "python"])
    t2 = manager.add_task("Test VS Code theme", "Check all the colors.", ["qa"])
    manager.add_task("Buy milk", tags=["personal"])

    print(f"\nTotal tasks: {len(manager)}")

    # Modify a task
    try:
        task_to_complete = manager.get_task(t1.id)
        task_to_complete.mark_done()
    except TaskNotFound as err:
        print(f"Error: {err}")

    # Use the generator
    print("\nRemaining tasks:")
    for task in manager.get_incomplete_tasks():
        print(f" - [ ] {task.title} (ID: {task.id})")

    # Using f-string with complex expression
    completed_count = len([t for t in manager._tasks.values() if t.is_complete])
    print(f"\nProgress: {completed_count}/{len(manager)} tasks completed ({completed_count/len(manager)*100:.1f}%)")

    # Save state
    manager.save_to_db()
    print("\n--- Demo finished ---")