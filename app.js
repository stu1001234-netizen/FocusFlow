"use strict";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const formMessage = document.querySelector("#form-message");

let tasks = [];
let nextTaskId = 1;

function renderTasks() {
  taskList.replaceChildren();

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("is-complete");
    }

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const toggleButton = document.createElement("button");
    toggleButton.className = "task-action";
    toggleButton.type = "button";
    toggleButton.textContent = task.completed ? "恢復未完成" : "標記完成";
    toggleButton.setAttribute(
      "aria-label",
      `${task.completed ? "恢復未完成" : "標記完成"}：${task.text}`
    );
    toggleButton.addEventListener("click", () => {
      task.completed = !task.completed;
      renderTasks();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "task-action delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.addEventListener("click", () => {
      tasks = tasks.filter((currentTask) => currentTask.id !== task.id);
      renderTasks();
    });

    item.append(text, toggleButton, deleteButton);
    taskList.append(item);
  });

  const unfinishedTasks = tasks.filter((task) => !task.completed).length;
  totalCount.textContent = String(tasks.length);
  pendingCount.textContent = String(unfinishedTasks);
  emptyState.hidden = tasks.length > 0;
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();

  if (!text) {
    formMessage.textContent = "請輸入待辦事項後再新增。";
    taskInput.focus();
    return;
  }

  tasks.push({
    id: nextTaskId,
    text,
    completed: false
  });
  nextTaskId += 1;
  taskInput.value = "";
  formMessage.textContent = "";
  renderTasks();
  taskInput.focus();
});

taskInput.addEventListener("input", () => {
  if (taskInput.value.trim()) {
    formMessage.textContent = "";
  }
});

renderTasks();
