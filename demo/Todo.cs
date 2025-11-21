using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.ComponentModel.DataAnnotations;

namespace TodoApp.Core
{
    // --- Records & Enums ---

    public enum TaskPriority
    {
        Low = 0,
        Normal = 1,
        High = 2,
        [Obsolete("Use Critical instead")]
        Urgent = 3
    }

    // C# Record type (immutable data)
    public record TodoItem(
        int Id, 
        [Required] string Title, 
        bool IsCompleted
    )
    {
        public TaskPriority Priority { get; init; } = TaskPriority.Normal;
        public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
        public List<string>? Tags { get; init; }
    }

    // --- Interfaces ---

    public interface IRepository<T> where T : class
    {
        Task<IEnumerable<T>> GetAllAsync();
        Task AddAsync(T entity);
        IQueryable<T> Query();
    }

    // --- Main Logic Class ---

    public class TodoManager
    {
        private readonly IRepository<TodoItem> _repository;
        
        // Event using Action delegate
        public event Action<TodoItem>? OnTaskCompleted;

        public TodoManager(IRepository<TodoItem> repository)
        {
            _repository = repository ?? throw new ArgumentNullException(nameof(repository));
        }

        /// <summary>
        /// Retrieves high priority tasks that are not yet done.
        /// </summary>
        public async Task<List<TodoItem>> GetCriticalTasksAsync()
        {
            // Async/Await pattern
            var allTasks = await _repository.GetAllAsync();

            // LINQ Query syntax
            var criticalTasks = from t in allTasks
                                where t.Priority == TaskPriority.High 
                                      && !t.IsCompleted
                                select t;

            // Lambda syntax alternative
            return criticalTasks.OrderByDescending(t => t.CreatedAt).ToList();
        }

        public async Task CompleteTaskAsync(int id)
        {
            var tasks = await _repository.GetAllAsync();
            var task = tasks.FirstOrDefault(t => t.Id == id);

            if (task is null) 
            {
                Console.WriteLine($"Task {id} not found."); // Console highlighting
                return;
            }

            // With expression (C# 9.0)
            var completedTask = task with { IsCompleted = true };
            
            // Null conditional invocation
            OnTaskCompleted?.Invoke(completedTask);
        }

        // Pattern Matching (Switch Expression)
        public string GetStatusLabel(TodoItem item) => item switch
        {
            { IsCompleted: true } => "Done",
            { Priority: TaskPriority.High } => "Critical",
            { Tags: { Count: > 0 } } => "Tagged",
            _ => "Pending"
        };

        // Generic Method
        public IEnumerable<TResult> ProjectTasks<TResult>(
            Func<TodoItem, TResult> selector)
        {
            return _repository.Query()
                              .Where(x => !x.IsCompleted)
                              .Select(selector)
                              .ToList();
        }
    }

    // --- Execution Example ---
    public static class Program
    {
        public static async Task Main(string[] args)
        {
            var manager = new TodoManager(new MockRepository());
            
            await manager.CompleteTaskAsync(42);
            
            var status = manager.GetStatusLabel(new TodoItem(1, "Test", false));
            Console.WriteLine($"Status: {status}");
        }
    }
}