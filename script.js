 // State management
        let tasks = JSON.parse(localStorage.getItem('studyTasks')) || [];
        let currentDate = new Date();
        let timerInterval = null;
        let timerSeconds = 25 * 60; // 25 minutes in seconds
        let isTimerRunning = false;
        let currentTimerMode = 'study';

        // DOM Elements
        const themeToggle = document.getElementById('themeToggle');
        const addTaskBtn = document.getElementById('addTaskBtn');
        const taskModal = document.getElementById('taskModal');
        const closeModal = document.getElementById('closeModal');
        const taskForm = document.getElementById('taskForm');
        const taskList = document.getElementById('taskList');
        const taskCount = document.getElementById('taskCount');
        const calendarGrid = document.getElementById('calendarGrid');
        const currentMonth = document.getElementById('currentMonth');
        const prevMonthBtn = document.getElementById('prevMonth');
        const nextMonthBtn = document.getElementById('nextMonth');
        const timerDisplay = document.getElementById('timerDisplay');
        const startTimerBtn = document.getElementById('startTimer');
        const pauseTimerBtn = document.getElementById('pauseTimer');
        const resetTimerBtn = document.getElementById('resetTimer');
        const modeBtns = document.querySelectorAll('.mode-btn');
        const progressChart = document.getElementById('progressChart');
        

        // Initialize the app
        function init() {
            // Set up event listeners
            themeToggle.addEventListener('click', toggleTheme);
            addTaskBtn.addEventListener('click', () => showModal(true));
            closeModal.addEventListener('click', () => showModal(false));
            taskForm.addEventListener('submit', handleTaskSubmit);
            prevMonthBtn.addEventListener('click', () => changeMonth(-1));
            nextMonthBtn.addEventListener('click', () => changeMonth(1));
            startTimerBtn.addEventListener('click', startTimer);
            pauseTimerBtn.addEventListener('click', pauseTimer);
            resetTimerBtn.addEventListener('click', resetTimer);
            
            modeBtns.forEach(btn => {
                btn.addEventListener('click', () => switchTimerMode(btn.dataset.mode));
            });

            // Load data and render UI
            renderCalendar();
            renderTaskList();
            updateTaskCount();
            renderProgressChart();
            updateTimerDisplay();

            // Check if dark mode is enabled
            if (localStorage.getItem('darkMode') === 'enabled') {
                document.body.classList.add('dark-mode');
                themeToggle.textContent = '☀️';
            }
        }

       

        // Theme toggle functionality
        function toggleTheme() {
            document.body.classList.toggle('dark-mode');
            if (document.body.classList.contains('dark-mode')) {
                localStorage.setItem('darkMode', 'enabled');
                themeToggle.textContent = '☀️';
            } else {
                localStorage.setItem('darkMode', 'disabled');
                themeToggle.textContent = '🌙';
            }
        }
        

        // Modal functionality
        function showModal(show) {
            taskModal.style.display = show ? 'flex' : 'none';
        }

        // Task management
        function handleTaskSubmit(e) {
            e.preventDefault();
            
            const title = document.getElementById('taskTitle').value;
            const subject = document.getElementById('taskSubject').value;
            const priority = document.getElementById('taskPriority').value;
            const dueDate = document.getElementById('taskDueDate').value;
            const duration = parseInt(document.getElementById('taskDuration').value);
            const notes = document.getElementById('taskNotes').value;
            
            const newTask = {
                id: Date.now(),
                title,
                subject,
                priority,
                dueDate: dueDate || null,
                duration,
                notes,
                completed: false,
                createdAt: new Date().toISOString()
            };
            
            tasks.push(newTask);
            saveTasks();
            renderTaskList();
            updateTaskCount();
            renderCalendar();
            renderProgressChart();
            
            // Reset form and close modal
            taskForm.reset();
            showModal(false);
        }

        function toggleTaskCompletion(taskId) {
            const task = tasks.find(t => t.id === taskId);
            if (task) {
                task.completed = !task.completed;
                
                // If marking as completed, also mark as completed now
                if (task.completed) {
                    task.completedAt = new Date().toISOString();
                } else {
                    task.completedAt = null;
                }
                
                saveTasks();
                renderTaskList();
                updateTaskCount();
                renderProgressChart();
            }
        }

        function deleteTask(taskId) {
            tasks = tasks.filter(t => t.id !== taskId);
            saveTasks();
            renderTaskList();
            updateTaskCount();
            renderCalendar();
            renderProgressChart();
        }

        function saveTasks() {
            localStorage.setItem('studyTasks', JSON.stringify(tasks));
        }

        function renderTaskList() {
            // Filter tasks for today
            const today = new Date().toDateString();
            const todayTasks = tasks.filter(task => {
                if (!task.dueDate) return false;
                const taskDate = new Date(task.dueDate).toDateString();
                return taskDate === today && !task.completed;
            });
            
            // Sort by priority (high to low)
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            todayTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
            
            taskList.innerHTML = '';
            
            if (todayTasks.length === 0) {
                taskList.innerHTML = '<p class="text-center">No tasks scheduled for today.</p>';
                return;
            }
            
            todayTasks.forEach(task => {
                const taskElement = document.createElement('div');
                taskElement.className = 'task-item';
                taskElement.innerHTML = `
                    <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} 
                           onchange="toggleTaskCompletion(${task.id})">
                    <div class="task-content">
                        <div class="task-title">${task.title}</div>
                        <div class="task-meta">
                            <span>${task.subject}</span>
                            <span>${task.duration} min</span>
                            <span class="task-priority priority-${task.priority}">${task.priority}</span>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="task-action-btn" onclick="deleteTask(${task.id})">🗑️</button>
                    </div>
                `;
                
                taskList.appendChild(taskElement);
            });
        }

        function updateTaskCount() {
            const today = new Date().toDateString();
            const todayTasks = tasks.filter(task => {
                if (!task.dueDate) return false;
                const taskDate = new Date(task.dueDate).toDateString();
                return taskDate === today && !task.completed;
            });
            
            taskCount.textContent = `${todayTasks.length} tasks`;
        }

        // Calendar functionality
        function renderCalendar() {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();
            
            // Update month display
            currentMonth.textContent = currentDate.toLocaleDateString('en-US', { 
                month: 'long', 
                year: 'numeric' 
            });
            
            // Get first day of month and number of days
            const firstDay = new Date(year, month, 1);
            const lastDay = new Date(year, month + 1, 0);
            const daysInMonth = lastDay.getDate();
            const startingDay = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
            
            // Clear calendar
            calendarGrid.innerHTML = '';
            
            // Add day headers
            const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            daysOfWeek.forEach(day => {
                const dayHeader = document.createElement('div');
                dayHeader.className = 'calendar-day-header';
                dayHeader.textContent = day;
                calendarGrid.appendChild(dayHeader);
            });
            
            // Add empty cells for days before the first day of the month
            for (let i = 0; i < startingDay; i++) {
                const emptyCell = document.createElement('div');
                emptyCell.className = 'calendar-day';
                calendarGrid.appendChild(emptyCell);
            }
            
            // Add days of the month
            for (let day = 1; day <= daysInMonth; day++) {
                const dayCell = document.createElement('div');
                dayCell.className = 'calendar-day';
                dayCell.textContent = day;
                
                // Check if current day
                const today = new Date();
                if (year === today.getFullYear() && month === today.getMonth() && day === today.getDate()) {
                    dayCell.classList.add('current');
                }
                
                // Check if day has tasks
                const cellDate = new Date(year, month, day);
                const hasTasks = tasks.some(task => {
                    if (!task.dueDate) return false;
                    const taskDate = new Date(task.dueDate);
                    return taskDate.toDateString() === cellDate.toDateString() && !task.completed;
                });
                
                if (hasTasks) {
                    dayCell.classList.add('has-events');
                    const eventDot = document.createElement('div');
                    eventDot.className = 'event-dot';
                    dayCell.appendChild(eventDot);
                }
                
                calendarGrid.appendChild(dayCell);
            }
        }

        function changeMonth(offset) {
            currentDate.setMonth(currentDate.getMonth() + offset);
            renderCalendar();
        }

        // Timer functionality
        function switchTimerMode(mode) {
            currentTimerMode = mode;
            
            // Update active button
            modeBtns.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.mode === mode);
            });
            
            // Set timer based on mode
            switch(mode) {
                case 'study':
                    timerSeconds = 25 * 60; // 25 minutes
                    break;
                case 'shortBreak':
                    timerSeconds = 5 * 60; // 5 minutes
                    break;
                case 'longBreak':
                    timerSeconds = 15 * 60; // 15 minutes
                    break;
            }
            
            resetTimer();
        }

        function startTimer() {
            if (isTimerRunning) return;
            
            isTimerRunning = true;
            startTimerBtn.disabled = true;
            pauseTimerBtn.disabled = false;
            
            timerInterval = setInterval(() => {
                timerSeconds--;
                updateTimerDisplay();
                
                if (timerSeconds <= 0) {
                    clearInterval(timerInterval);
                    isTimerRunning = false;
                    startTimerBtn.disabled = false;
                    pauseTimerBtn.disabled = true;
                    
                    // Play notification sound (would need actual audio file)
                    alert(`Timer finished! ${currentTimerMode === 'study' ? 'Time for a break!' : 'Back to studying!'}`);
                }
            }, 1000);
        }

        function pauseTimer() {
            if (!isTimerRunning) return;
            
            clearInterval(timerInterval);
            isTimerRunning = false;
            startTimerBtn.disabled = false;
            pauseTimerBtn.disabled = true;
        }

        function resetTimer() {
            pauseTimer();
            
            switch(currentTimerMode) {
                case 'study':
                    timerSeconds = 25 * 60;
                    break;
                case 'shortBreak':
                    timerSeconds = 5 * 60;
                    break;
                case 'longBreak':
                    timerSeconds = 15 * 60;
                    break;
            }
            
            updateTimerDisplay();
        }

        function updateTimerDisplay() {
            const minutes = Math.floor(timerSeconds / 60);
            const seconds = timerSeconds % 60;
            timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }

        // Progress chart functionality
        function renderProgressChart() {
            // Clear previous chart
            progressChart.innerHTML = '';
            
            // Get last 7 days
            const days = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                days.push(date);
            }
            
            // Calculate completed tasks for each day
            const dayData = days.map(day => {
                const dayTasks = tasks.filter(task => {
                    if (!task.completedAt) return false;
                    const taskDate = new Date(task.completedAt).toDateString();
                    return taskDate === day.toDateString();
                });
                
                return {
                    date: day,
                    completed: dayTasks.length,
                    totalDuration: dayTasks.reduce((sum, task) => sum + task.duration, 0)
                };
            });
            
            // Find max duration for scaling
            const maxDuration = Math.max(...dayData.map(d => d.totalDuration), 1);
            
            // Create bars for each day
            dayData.forEach(day => {
                const barContainer = document.createElement('div');
                barContainer.className = 'progress-bar';
                
                const barHeight = (day.totalDuration / maxDuration) * 100;
                const barFill = document.createElement('div');
                barFill.className = 'progress-fill';
                barFill.style.height = `${barHeight}%`;
                
                const barLabel = document.createElement('div');
                barLabel.className = 'progress-label';
                barLabel.textContent = day.date.toLocaleDateString('en-US', { weekday: 'short' });
                
                barContainer.appendChild(barFill);
                barContainer.appendChild(barLabel);
                progressChart.appendChild(barContainer);
            });
        }

// Function to save tasks to localStorage
function saveTasks() {
    localStorage.setItem('studyTasks', JSON.stringify(tasks));
}

// Reset tasks function
function resetAllTasks() {
    if (!confirm('Are you sure you want to delete all tasks from the calendar? This action cannot be undone.')) {
        return; // User cancelled
    }

    // Clear tasks array and localStorage
    tasks = [];
    saveTasks();

    // Update UI components
    renderTaskList();
    updateTaskCount();
    renderCalendar();
    renderProgressChart();

    alert('All tasks have been deleted from the calendar.');
}

// Attach event listener to the reset button after DOM loads
document.addEventListener('DOMContentLoaded', () => {
    const resetTasksBtn = document.getElementById('resetTasksBtn');
    if (resetTasksBtn) {
        resetTasksBtn.addEventListener('click', resetAllTasks);
    }
});


        // Initialize the app when DOM is loaded
        document.addEventListener('DOMContentLoaded', init);