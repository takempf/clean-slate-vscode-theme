<script lang="ts">
  import { onMount, onDestroy, createEventDispatcher } from "svelte";
  import { fade, fly } from "svelte/transition";
  import { todoStore } from "./stores/todoStore";
  import type { TodoItem } from "./types";

  // --- Props ---
  export let listName: string = "My List";
  export let maxItems: number = 50;

  // --- State ---
  let newTodoText: string = "";
  let filter: "all" | "active" | "completed" = "all";
  let inputElement: HTMLInputElement;

  const dispatch = createEventDispatcher();

  // --- Reactive Declarations ($:) ---
  $: remaining = $todoStore.filter((t) => !t.completed).length;

  $: if (remaining === 0 && $todoStore.length > 0) {
    dispatch("allComplete");
  }

  $: filteredTodos = $todoStore.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });

  // --- Lifecycle ---
  onMount(() => {
    inputElement.focus();
    console.log(`Component mounted for list: ${listName}`);
  });

  // --- Handlers ---
  function handleAdd() {
    if (!newTodoText.trim()) return;

    todoStore.add({
      id: Date.now(),
      text: newTodoText,
      completed: false,
      priority: 1,
    });

    newTodoText = "";
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Enter") handleAdd();
  }

  function clearCompleted() {
    todoStore.update((todos) => todos.filter((t) => !t.completed));
  }
</script>

<div class="container">
  <h1>{listName}</h1>

  <div class="input-group">
    <input
      bind:this={inputElement}
      bind:value={newTodoText}
      on:keydown={handleKeydown}
      placeholder="What needs doing?"
    />
    <button on:click={handleAdd} disabled={!newTodoText}>Add</button>
  </div>

  {#if $todoStore.length === 0}
    <p class="empty-state" in:fade>No tasks yet. Add one above!</p>
  {:else}
    <ul class="todo-list">
      {#each filteredTodos as todo (todo.id)}
        <li transition:fly={{ y: 20, duration: 300 }}>
          <label>
            <input type="checkbox" bind:checked={todo.completed} />
            <span class:done={todo.completed}>
              {todo.text}
            </span>
          </label>
          <button on:click={() => todoStore.remove(todo.id)}>&times;</button>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="stats">
    <span>{remaining} items left</span>

    <div class="filters">
      <button class:active={filter === "all"} on:click={() => (filter = "all")}
        >All</button
      >
      <button
        class:active={filter === "active"}
        on:click={() => (filter = "active")}>Active</button
      >
      <button
        class:active={filter === "completed"}
        on:click={() => (filter = "completed")}>Completed</button
      >
    </div>

    {#if $todoStore.length > remaining}
      <button on:click={clearCompleted}>Clear Completed</button>
    {/if}
  </div>
</div>

<style>
  .container {
    max-width: 600px;
    margin: 0 auto;
  }
  .done {
    text-decoration: line-through;
    color: #888;
  }
  .stats {
    font-size: 0.8em;
    color: #666;
    margin-top: 1rem;
  }
  button.active {
    font-weight: bold;
    border-bottom: 2px solid blue;
  }
</style>
