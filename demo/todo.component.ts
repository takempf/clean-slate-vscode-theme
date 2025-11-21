import { Component, OnInit, OnDestroy, Input, Output, EventEmitter } from '@angular/core';
import { Subject, Subscription, of, throwError } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, map, switchMap } from 'rxjs/operators';
import { TodoService } from './todo.service';
import { ThemeService } from '@core/theme.service';

// --- Enums & Interfaces ---

export enum FilterType {
  All = 'ALL',
  Active = 'ACTIVE',
  Completed = 'COMPLETED'
}

interface Task {
  id: number;
  title: string;
  completed: boolean;
  dueDate?: Date;
}

// --- Component Decorator ---

@Component({
  selector: 'app-todo-list',
  template: `
    <div class="todo-wrapper" [ngClass]="{'dark-mode': isDark$ | async}">
      <input [formControl]="searchControl" placeholder="Search tasks..." />
      
      <div *ngIf="loading">Loading...</div>
      
      <ul *ngFor="let task of filteredTasks">
        <li [class.done]="task.completed" (click)="toggle(task)">
          {{ task.title | uppercase }}
        </li>
      </ul>
    </div>
  `,
  styles: [`
    .todo-wrapper { padding: 20px; }
    .done { text-decoration: line-through; color: #aaa; }
  `]
})
export class TodoListComponent implements OnInit, OnDestroy {
  // Input/Output Decorators
  @Input() category: string = 'General';
  @Input() limit: number = 10;
  @Output() taskUpdated = new EventEmitter<Task>();

  // Properties
  public tasks: Task[] = [];
  public filter: FilterType = FilterType.All;
  public loading: boolean = false;
  
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();
  private subscriptions: Subscription = new Subscription();

  // Dependency Injection
  constructor(
    private todoService: TodoService,
    private themeService: ThemeService
  ) {}

  // Lifecycle Hook
  ngOnInit(): void {
    this.loadTasks();
    
    // RxJS Chain
    this.subscriptions.add(
      this.searchSubject.pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap(term => this.todoService.search(term)),
        catchError(err => {
          console.error('Search failed', err);
          return of([]);
        })
      ).subscribe(results => {
        this.tasks = results;
      })
    );
  }

  // Method definition
  private loadTasks(): void {
    this.loading = true;
    this.todoService.getTasks(this.category).pipe(
      map(data => data.slice(0, this.limit))
    ).subscribe({
      next: (data) => {
        this.tasks = data;
        this.loading = false;
      },
      error: (e) => console.error(e)
    });
  }

  public toggle(task: Task): void {
    task.completed = !task.completed;
    this.taskUpdated.emit(task);
    
    // Optional chaining usage
    if (task.dueDate?.getTime() < Date.now()) {
      console.warn('Task is overdue');
    }
  }

  ngOnDestroy(): void {
    this.destroy_.next();
    this.destroy_.complete();
    this.subscriptions.unsubscribe();
  }
  
  // Getter for template logic
  get filteredTasks(): Task[] {
    if (this.filter === FilterType.All) return this.tasks;
    return this.tasks.filter(t => 
      this.filter === FilterType.Active ? !t.completed : t.completed
    );
  }
}