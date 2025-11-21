// todo.rs
// Rust Syntax Highlighting Stress Test
use std::collections::HashMap;
use std::fmt::{self, Display, Formatter};
use std::io::{self, Error, ErrorKind};
use std::time::{SystemTime, UNIX_EPOCH};

// --- Type Definitions & Enums ---

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Priority {
    Low,
    Medium,
    High,
    Critical, // Ensure enum variants are colored correctly
}

impl Display for Priority {
    fn fmt(&self, f: &mut Formatter<'_>) -> fmt::Result {
        let s = match self {
            Priority::Low => "LOW",
            Priority::Medium => "MED",
            Priority::High => "HIGH",
            Priority::Critical => "CRT",
        };
        write!(f, "[{}]", s)
    }
}

// --- Structs with Lifetimes ---

#[derive(Debug)]
pub struct Task<'a> {
    pub id: u64,
    pub title: &'a str,
    pub completed: bool,
    pub priority: Priority,
    pub tags: Vec<&'a str>,
    created_at: u64,
}

impl<'a> Task<'a> {
    // Constructor with lifetime annotation
    pub fn new(id: u64, title: &'a str, priority: Priority) -> Self {
        let start = SystemTime::now();
        let timestamp = start
            .duration_since(UNIX_EPOCH)
            .expect("Time went backwards")
            .as_secs();

        Self {
            id,
            title,
            completed: false,
            priority,
            tags: vec!["new", "pending"], // Macro highlighting
            created_at: timestamp,
        }
    }

    pub fn toggle(&mut self) {
        self.completed = !self.completed;
    }
}

// --- Traits & Generics ---

pub trait TaskManager {
    fn add_task(&mut self, task: Task);
    fn list_tasks(&self) -> Result<Vec<&Task>, Error>;
}

pub struct TodoList<'a> {
    pub tasks: HashMap<u64, Task<'a>>,
}

impl<'a> TodoList<'a> {
    pub fn new() -> Self {
        Self {
            tasks: HashMap::new(),
        }
    }

    // Complex return type with Options and References
    pub fn get_by_priority(&self, p: Priority) -> Option<&Task<'a>> {
        self.tasks.values().find(|t| t.priority == p)
    }
}

// --- Main Execution Block ---

#[allow(dead_code)]
fn main() -> io::Result<()> {
    let mut list = TodoList::new();
    let title = "Fix VS Code Theme";
    
    // Match expression
    let priority = match std::env::args().nth(1) {
        Some(val) if val == "urgent" => Priority::Critical,
        Some(_) => Priority::Medium,
        None => Priority::Low,
    };

    let task = Task::new(1, title, priority);
    
    println!("Creating task: {:?}", task); // Format string highlighting
    list.tasks.insert(task.id, task);

    // Closure with block
    let _completed_count = list.tasks.values()
        .filter(|t| {
            if t.completed {
                return true;
            }
            false
        })
        .count();

    // Error handling flow
    if list.tasks.is_empty() {
        return Err(Error::new(ErrorKind::NotFound, "No tasks found"));
    }

    Ok(())
}