const todoInput = document.getElementById('todo-input');
const todoDate = document.getElementById('todo-date');
const todoTime = document.getElementById('todo-time');
const addBtn = document.getElementById('add-btn');
const todoList = document.getElementById('todo-list');
const pendingCount = document.getElementById('pending-count');
const completedCount = document.getElementById('completed-count');

let todos = JSON.parse(localStorage.getItem('todos')) || [];
let reminderIntervals = [];

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function updateStats() {
    const pending = todos.filter(todo => !todo.completed).length;
    const completed = todos.filter(todo => todo.completed).length;
    pendingCount.textContent = pending;
    completedCount.textContent = completed;
}

function formatDateTime(dateStr, timeStr) {
    if (!dateStr && !timeStr) return '';
    const date = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
    const time = timeStr ? timeStr : '00:00';
    const [hours, minutes] = time.split(':');
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleString();
}

function createTodoElement(todo, index) {
    const li = document.createElement('li');
    li.className = `todo-item${todo.completed ? ' completed' : ''}`;
    li.dataset.index = index;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleComplete(index));

    const contentDiv = document.createElement('div');
    contentDiv.className = 'todo-content';
    contentDiv.style.flex = '1';

    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;

    contentDiv.appendChild(span);

    if (todo.date || todo.time) {
        const dateTimeSpan = document.createElement('span');
        dateTimeSpan.className = 'todo-datetime';
        dateTimeSpan.style.fontSize = '12px';
        dateTimeSpan.style.color = '#666';
        dateTimeSpan.style.marginLeft = '8px';
        dateTimeSpan.textContent = formatDateTime(todo.date, todo.time);
        contentDiv.appendChild(dateTimeSpan);
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTodo(index));

    li.appendChild(checkbox);
    li.appendChild(contentDiv);
    li.appendChild(deleteBtn);

    return li;
}

function renderTodos() {
    todoList.innerHTML = '';
    todos.forEach((todo, index) => {
        const todoElement = createTodoElement(todo, index);
        todoList.appendChild(todoElement);
    });
    updateStats();
}

function addTodo() {
    const text = todoInput.value.trim();
    const date = todoDate.value;
    const time = todoTime.value;

    if (text) {
        const newTodo = {
            text,
            completed: false,
            date: date || null,
            time: time || null,
            reminded: false
        };
        todos.push(newTodo);
        saveTodos();
        renderTodos();

        // Set up reminder if date/time provided
        if (date || time) {
            setupReminder(newTodo, todos.length - 1);
        }

        todoInput.value = '';
        todoDate.value = '';
        todoTime.value = '';
        todoInput.focus();
    }
}

function deleteTodo(index) {
    // Clear any reminder for this todo
    if (reminderIntervals[index]) {
        clearTimeout(reminderIntervals[index]);
        reminderIntervals[index] = null;
    }
    todos.splice(index, 1);
    saveTodos();
    renderTodos();
    setupAllReminders();
}

function toggleComplete(index) {
    todos[index].completed = !todos[index].completed;
    saveTodos();
    renderTodos();
}

function setupReminder(todo, index) {
    if (!todo.date && !todo.time) return;

    const now = new Date();
    let reminderDate;

    if (todo.date) {
        reminderDate = new Date(todo.date + 'T00:00:00');
    } else {
        reminderDate = new Date();
    }

    if (todo.time) {
        const [hours, minutes] = todo.time.split(':');
        reminderDate.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    }

    const timeDiff = reminderDate.getTime() - now.getTime();

    if (timeDiff > 0 && !todo.reminded) {
        reminderIntervals[index] = setTimeout(() => {
            showNotification(todo.text);
            todo.reminded = true;
            saveTodos();
        }, timeDiff);
    }
}

function setupAllReminders() {
    // Clear existing intervals
    reminderIntervals.forEach(interval => {
        if (interval) clearTimeout(interval);
    });
    reminderIntervals = [];

    // Set up new reminders
    todos.forEach((todo, index) => {
        if ((todo.date || todo.time) && !todo.completed && !todo.reminded) {
            setupReminder(todo, index);
        }
    });
}

function showNotification(taskText) {
    if (Notification.permission === 'granted') {
        new Notification('Task Reminder', {
            body: `Time for: ${taskText}`,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⏰</text></svg>'
        });
    } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                new Notification('Task Reminder', {
                    body: `Time for: ${taskText}`,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⏰</text></svg>'
                });
            }
        });
    }
    // Fallback for browsers without notification support or denied permission
    alert(`⏰ Reminder: ${taskText}`);
}

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

// Request notification permission on load
requestNotificationPermission();

// Set up reminders for existing todos
setupAllReminders();

renderTodos();
