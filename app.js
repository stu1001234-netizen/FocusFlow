"use strict";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const formMessage = document.querySelector("#form-message");
const focusTaskSelect = document.querySelector("#focus-task");
const testModeInput = document.querySelector("#test-mode");
const timerCountdown = document.querySelector("#timer-countdown");
const timerStatus = document.querySelector("#timer-status");
const timerStartButton = document.querySelector("#timer-start");
const timerPauseButton = document.querySelector("#timer-pause");
const timerResetButton = document.querySelector("#timer-reset");

let tasks = [];
let nextTaskId = 1;
const DEFAULT_DURATION_MS = 25 * 60 * 1000;
const TEST_DURATION_MS = 10 * 1000;
let timerState = "idle";
let remainingMs = DEFAULT_DURATION_MS;
let endTime = 0;
let timerInterval = null;
let lockedTaskId = null;

function isTimerLocked() {
  return timerState === "running" || timerState === "paused";
}

function getSelectedTask() {
  return tasks.find(
    (task) => String(task.id) === focusTaskSelect.value && !task.completed
  );
}

function getTimerDuration() {
  return testModeInput.checked ? TEST_DURATION_MS : DEFAULT_DURATION_MS;
}

function formatTime(milliseconds) {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderFocusOptions() {
  const selectedId = isTimerLocked()
    ? String(lockedTaskId)
    : focusTaskSelect.value;
  const availableTasks = tasks.filter((task) => !task.completed);
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = availableTasks.length
    ? "請選擇一項未完成任務"
    : "沒有未完成任務";

  focusTaskSelect.replaceChildren(placeholder);
  availableTasks.forEach((task) => {
    const option = document.createElement("option");
    option.value = String(task.id);
    option.textContent = task.text;
    focusTaskSelect.append(option);
  });

  focusTaskSelect.value = availableTasks.some(
    (task) => String(task.id) === selectedId
  )
    ? selectedId
    : "";
  focusTaskSelect.disabled = isTimerLocked();
}

function renderTimer() {
  timerCountdown.textContent = formatTime(remainingMs);

  const selectedTask = tasks.find((task) => task.id === lockedTaskId);
  if (timerState === "running") {
    timerStatus.textContent = `專注中：${selectedTask ? selectedTask.text : "目標任務"}`;
  } else if (timerState === "paused") {
    timerStatus.textContent = `已暫停：${selectedTask ? selectedTask.text : "目標任務"}`;
  } else if (timerState === "completed") {
    timerStatus.textContent = "專注完成！休息一下再繼續。";
  } else {
    timerStatus.textContent = "尚未開始";
  }

  const canStart = timerState === "idle" && Boolean(getSelectedTask());
  timerStartButton.disabled = !canStart && timerState !== "paused";
  timerStartButton.textContent =
    timerState === "paused" ? "繼續專注" : "開始專注";
  timerPauseButton.disabled = timerState !== "running";
  timerResetButton.disabled = timerState === "idle";
  testModeInput.disabled = isTimerLocked();
}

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
    toggleButton.disabled = isTimerLocked() && task.id === lockedTaskId;
    toggleButton.addEventListener("click", () => {
      if (isTimerLocked() && task.id === lockedTaskId) {
        return;
      }
      task.completed = !task.completed;
      renderTasks();
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "task-action delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除：${task.text}`);
    deleteButton.disabled = isTimerLocked() && task.id === lockedTaskId;
    deleteButton.addEventListener("click", () => {
      if (isTimerLocked() && task.id === lockedTaskId) {
        return;
      }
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
  renderFocusOptions();
  renderTimer();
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

function stopTimerInterval() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimer() {
  if (timerState !== "running") {
    return;
  }

  remainingMs = Math.max(0, endTime - Date.now());
  if (remainingMs === 0) {
    stopTimerInterval();
    timerState = "completed";
    renderTasks();
    return;
  }

  renderTimer();
}

function startTimer() {
  if (timerState === "running" || timerState === "completed") {
    return;
  }

  if (timerState === "idle") {
    const selectedTask = getSelectedTask();
    if (!selectedTask) {
      return;
    }

    lockedTaskId = selectedTask.id;
    remainingMs = getTimerDuration();
  }

  timerState = "running";
  endTime = Date.now() + remainingMs;
  stopTimerInterval();
  timerInterval = setInterval(updateTimer, 250);
  renderTasks();
}

function pauseTimer() {
  if (timerState !== "running") {
    return;
  }

  remainingMs = Math.max(0, endTime - Date.now());
  if (remainingMs === 0) {
    updateTimer();
    return;
  }

  stopTimerInterval();
  timerState = "paused";
  renderTasks();
}

function resetTimer() {
  stopTimerInterval();
  timerState = "idle";
  remainingMs = getTimerDuration();
  endTime = 0;
  lockedTaskId = null;
  renderTasks();
}

focusTaskSelect.addEventListener("change", renderTimer);

testModeInput.addEventListener("change", () => {
  if (isTimerLocked()) {
    return;
  }

  if (timerState === "idle") {
    remainingMs = getTimerDuration();
  }
  renderTimer();
});

timerStartButton.addEventListener("click", startTimer);
timerPauseButton.addEventListener("click", pauseTimer);
timerResetButton.addEventListener("click", resetTimer);

renderTasks();
