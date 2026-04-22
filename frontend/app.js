// API Configuration
const API_BASE_URL = 'http://localhost:5000/api';

// Global state
let appData = {
    students: [],
    events: [],
    registrations: [],
    results: []
};
let currentView = 'dashboard';

// Helper function for API calls
async function apiCall(endpoint, method = 'GET', data = null) {
    const url = `${API_BASE_URL}${endpoint}`;
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    if (data && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'API call failed');
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        toast(error.message, '❌');
        throw error;
    }
}

// Toast notification
function toast(message, icon = '✅') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `${icon} ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Load all data
async function loadAllData() {
    try {
        showLoading();
        const [students, events, registrations, results] = await Promise.all([
            apiCall('/students'),
            apiCall('/events'),
            apiCall('/registrations'),
            apiCall('/results')
        ]);
        
        appData.students = students.data;
        appData.events = events.data;
        appData.registrations = registrations.data;
        appData.results = results.data;
        
        await updateDashboardStats();
        renderCurrentView();
        hideLoading();
    } catch (error) {
        console.error('Failed to load data:', error);
        toast('Failed to load data from server', '❌');
        hideLoading();
    }
}

function showLoading() {
    // You can add a loading spinner here
    console.log('Loading...');
}

function hideLoading() {
    console.log('Loaded');
}

// Update dashboard stats
async function updateDashboardStats() {
    try {
        const stats = await apiCall('/dashboard/stats');
        const statsData = stats.data;
        
        document.getElementById('statsGrid').innerHTML = `
            <div class="stat-card" onclick="showView('students')">
                <div class="stat-label">Total Students</div>
                <div class="stat-value">${statsData.totalStudents}</div>
                <div class="stat-icon">👨‍🎓</div>
            </div>
            <div class="stat-card" onclick="showView('events')">
                <div class="stat-label">Total Events</div>
                <div class="stat-value">${statsData.totalEvents}</div>
                <div class="stat-icon">🎯</div>
            </div>
            <div class="stat-card" onclick="showView('registrations')">
                <div class="stat-label">Registrations</div>
                <div class="stat-value">${statsData.totalRegistrations}</div>
                <div class="stat-icon">📝</div>
            </div>
            <div class="stat-card" onclick="showView('results')">
                <div class="stat-label">Results Declared</div>
                <div class="stat-value">${statsData.totalResults}</div>
                <div class="stat-icon">🏆</div>
            </div>
        `;
        
        document.getElementById('studentBadge').textContent = statsData.totalStudents;
        
        // Popular Events
        document.getElementById('popularEvents').innerHTML = statsData.popularEvents.map(ev => `
            <div class="popular-event">
                <div class="popular-event-name">${ev.Event_Name}</div>
                <div class="popular-event-count">📊 ${ev.count} registrations</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.min((ev.count / 50) * 100, 100)}%"></div>
                </div>
            </div>
        `).join('') || '<div class="empty-state">No events yet</div>';
        
        // Recent Activities
        document.getElementById('recentActivities').innerHTML = statsData.recentActivities.map(activity => `
            <div class="activity-item">
                <div class="activity-icon">📝</div>
                <div class="activity-content">
                    <div class="activity-title">${activity.student} registered for ${activity.event}</div>
                    <div class="activity-time">${activity.date}</div>
                </div>
            </div>
        `).join('') || '<div class="empty-state">No recent activities</div>';
        
    } catch (error) {
        console.error('Failed to load dashboard stats:', error);
    }
}

// Render functions
function renderStudents() {
    const search = document.getElementById('studentSearch')?.value.toLowerCase() || '';
    const collegeFilter = document.getElementById('collegeFilter')?.value.toLowerCase() || '';
    
    let filtered = appData.students.filter(s => {
        const matchSearch = !search || s.Name.toLowerCase().includes(search) || s.Email.toLowerCase().includes(search);
        const matchCollege = !collegeFilter || s.College.toLowerCase().includes(collegeFilter);
        return matchSearch && matchCollege;
    });
    
    document.getElementById('studentCount').innerHTML = `${filtered.length} STUDENTS`;
    document.getElementById('studentsTbody').innerHTML = filtered.map(s => `
        <tr>
            <td class="td-mono">${s.Student_ID}</td>
            <td><strong>${s.Name}</strong><br><small style="color: var(--muted);">${s.Email}</small></td>
            <td>${s.College}</td>
            <td>${s.Department || '-'}</td>
            <td>${s.Email}</td>
            <td>${s.Phone || '-'}</td>
            <td>
                <button class="action-btn" onclick="editStudent(${s.Student_ID})">EDIT</button>
                <button class="action-btn del" onclick="deleteStudent(${s.Student_ID})">DEL</button>
            </td>
        </tr>
    `).join('');
}

function renderEvents() {
    const filter = document.querySelector('#view-events .filter-chip.active')?.dataset.filter || 'all';
    const filteredEvents = filter === 'all' ? appData.events : appData.events.filter(e => e.Event_Type === filter);
    
    document.getElementById('eventsCount').innerHTML = `${filteredEvents.length} EVENTS`;
    document.getElementById('eventsGrid').innerHTML = filteredEvents.map(ev => `
        <div class="event-card">
            <div class="event-category">${ev.Event_Type}</div>
            <div class="event-card-title">${ev.Event_Name}</div>
            <div class="event-meta">
                <span>📅 ${new Date(ev.Date).toLocaleDateString()}</span>
                <span>📍 ${ev.Venue || 'TBA'}</span>
                <span>👥 ${ev.RegisteredCount || 0} registered</span>
            </div>
            <div class="event-footer">
                <div class="prize-tag">${ev.Prize || 'Prize TBA'}</div>
                <div>
                    <button class="action-btn" onclick="editEvent(${ev.Event_ID})">EDIT</button>
                    <button class="action-btn del" onclick="deleteEvent(${ev.Event_ID})">DEL</button>
                </div>
            </div>
        </div>
    `).join('');
}

function renderRegistrations() {
    const search = document.getElementById('regSearch')?.value.toLowerCase() || '';
    
    let filtered = appData.registrations.filter(reg => {
        return !search || reg.Name.toLowerCase().includes(search) || reg.Event_Name.toLowerCase().includes(search);
    });
    
    document.getElementById('regCount').innerHTML = `${filtered.length} REGISTRATIONS`;
    document.getElementById('registrationsTbody').innerHTML = filtered.map(reg => `
        <tr>
            <td class="td-mono">REG${reg.Registration_ID}</td>
            <td><strong>${reg.Name}</strong><br><small>${reg.Email}</small></td>
            <td>${reg.College}</td>
            <td style="color: var(--accent);">${reg.Event_Name}</td>
            <td>${reg.Event_Type}</td>
            <td class="td-mono">${reg.Registration_Date}</td>
            <td>
                <button class="action-btn del" onclick="deleteRegistration(${reg.Registration_ID})">DELETE</button>
            </td>
        </tr>
    `).join('');
}

function renderResults() {
    const eventFilter = document.getElementById('eventResultFilter')?.value || 'all';
    
    // Populate event filter
    const eventSelect = document.getElementById('eventResultFilter');
    const uniqueEvents = [...new Set(appData.results.map(r => r.Event_Name))];
    eventSelect.innerHTML = '<option value="all">All Events</option>' + 
        uniqueEvents.map(e => `<option value="${e}">${e}</option>`).join('');
    
    let filtered = eventFilter === 'all' ? appData.results : appData.results.filter(r => r.Event_Name === eventFilter);
    
    // Group by event
    const grouped = {};
    filtered.forEach(r => {
        if (!grouped[r.Event_Name]) grouped[r.Event_Name] = [];
        grouped[r.Event_Name].push(r);
    });
    
    document.getElementById('leaderboard').innerHTML = Object.keys(grouped).map(eventName => `
        <div style="margin-bottom: 32px;">
            <h3 style="color: var(--accent); margin-bottom: 16px; font-family: 'Bebas Neue', sans-serif; font-size: 24px;">${eventName}</h3>
            ${grouped[eventName].map(r => `
                <div class="rank-item ${r.Position === '1st' ? 'gold' : r.Position === '2nd' ? 'silver' : 'bronze'}">
                    <div class="rank-num">${r.Position}</div>
                    <div>
                        <div class="rank-name">${r.Name}</div>
                        <div class="rank-college">${r.College}</div>
                    </div>
                    <div class="rank-event">${r.Event_Type}</div>
                    <div class="rank-score">🏆</div>
                    <div>
                        <button class="action-btn del" onclick="deleteResult(${r.Result_ID})">DEL</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `).join('') || '<div class="empty-state"><div class="emo">🏆</div><p>No results declared yet</p></div>';
}

function renderCurrentView() {
    const views = {
        dashboard: () => updateDashboardStats(),
        students: renderStudents,
        events: renderEvents,
        registrations: renderRegistrations,
        results: renderResults
    };
    
    if (views[currentView]) {
        views[currentView]();
    }
}

// Navigation
function showView(viewName, element = null) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${viewName}`).classList.add('active');
    
    if (element) {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        element.classList.add('active');
    } else {
        const navItem = document.querySelector(`.nav-item[data-view="${viewName}"]`);
        if (navItem) {
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            navItem.classList.add('active');
        }
    }
    
    document.getElementById('pageTitle').textContent = viewName.toUpperCase();
    currentView = viewName;
    
    renderCurrentView();
}

// CRUD Operations - Students
async function saveStudent() {
    const data = {
        Name: document.getElementById('studentName').value.trim(),
        Email: document.getElementById('studentEmail').value.trim(),
        College: document.getElementById('studentCollege').value.trim(),
        Department: document.getElementById('studentDept').value.trim(),
        Phone: document.getElementById('studentPhone').value.trim()
    };
    
    if (!data.Name || !data.Email || !data.College) {
        toast('Please fill required fields', '⚠️');
        return;
    }
    
    try {
        await apiCall('/students', 'POST', data);
        toast('Student added successfully');
        closeModal('studentModal');
        await loadAllData();
        clearStudentForm();
    } catch (error) {
        toast('Failed to add student', '❌');
    }
}

async function deleteStudent(id) {
    if (confirm('Are you sure you want to delete this student? This will also delete their registrations and results.')) {
        try {
            await apiCall(`/students/${id}`, 'DELETE');
            toast('Student deleted');
            await loadAllData();
        } catch (error) {
            toast('Failed to delete student', '❌');
        }
    }
}

// CRUD Operations - Events
async function saveEvent() {
    const data = {
        Event_Name: document.getElementById('eventName').value.trim(),
        Event_Type: document.getElementById('eventType').value,
        Date: document.getElementById('eventDate').value,
        Venue: document.getElementById('eventVenue').value.trim(),
        Prize: document.getElementById('eventPrize').value.trim()
    };
    
    if (!data.Event_Name || !data.Event_Type || !data.Date) {
        toast('Please fill required fields', '⚠️');
        return;
    }
    
    try {
        await apiCall('/events', 'POST', data);
        toast('Event added successfully');
        closeModal('eventModal');
        await loadAllData();
        clearEventForm();
    } catch (error) {
        toast('Failed to add event', '❌');
    }
}

async function deleteEvent(id) {
    if (confirm('Delete this event? This will also delete related registrations and results.')) {
        try {
            await apiCall(`/events/${id}`, 'DELETE');
            toast('Event deleted');
            await loadAllData();
        } catch (error) {
            toast('Failed to delete event', '❌');
        }
    }
}

// CRUD Operations - Registrations
async function saveRegistration() {
    const data = {
        Student_ID: parseInt(document.getElementById('regStudent').value),
        Event_ID: parseInt(document.getElementById('regEvent').value),
        Registration_Date: document.getElementById('regDate').value || new Date().toISOString().split('T')[0]
    };
    
    try {
        await apiCall('/registrations', 'POST', data);
        toast('Registration successful');
        closeModal('registrationModal');
        await loadAllData();
    } catch (error) {
        toast('Failed to register', '❌');
    }
}

async function deleteRegistration(id) {
    if (confirm('Delete this registration?')) {
        try {
            await apiCall(`/registrations/${id}`, 'DELETE');
            toast('Registration deleted');
            await loadAllData();
        } catch (error) {
            toast('Failed to delete registration', '❌');
        }
    }
}

// CRUD Operations - Results
async function saveResult() {
    const data = {
        Student_ID: parseInt(document.getElementById('resultStudent').value),
        Event_ID: parseInt(document.getElementById('resultEvent').value),
        Position: document.getElementById('resultPosition').value
    };
    
    try {
        await apiCall('/results', 'POST', data);
        toast('Result declared successfully');
        closeModal('resultModal');
        await loadAllData();
    } catch (error) {
        toast('Failed to declare result', '❌');
    }
}

async function deleteResult(id) {
    if (confirm('Delete this result?')) {
        try {
            await apiCall(`/results/${id}`, 'DELETE');
            toast('Result deleted');
            await loadAllData();
        } catch (error) {
            toast('Failed to delete result', '❌');
        }
    }
}

// Modal management
function openAddModal() {
    const modals = {
        dashboard: 'studentModal',
        students: 'studentModal',
        events: 'eventModal',
        registrations: 'registrationModal',
        results: 'resultModal'
    };
    
    const modalId = modals[currentView] || 'studentModal';
    
    if (modalId === 'registrationModal') {
        populateStudentEventSelects();
    } else if (modalId === 'resultModal') {
        populateResultSelects();
    }
    
    openModal(modalId);
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('open');
    if (id === 'studentModal') clearStudentForm();
    if (id === 'eventModal') clearEventForm();
}

function clearStudentForm() {
    document.getElementById('studentName').value = '';
    document.getElementById('studentEmail').value = '';
    document.getElementById('studentCollege').value = '';
    document.getElementById('studentDept').value = '';
    document.getElementById('studentPhone').value = '';
}

function clearEventForm() {
    document.getElementById('eventName').value = '';
    document.getElementById('eventType').value = 'Technical';
    document.getElementById('eventDate').value = '';
    document.getElementById('eventVenue').value = '';
    document.getElementById('eventPrize').value = '';
}

function populateStudentEventSelects() {
    const studentSelect = document.getElementById('regStudent');
    studentSelect.innerHTML = appData.students.map(s => `<option value="${s.Student_ID}">${s.Name} (${s.College})</option>`).join('');
    
    const eventSelect = document.getElementById('regEvent');
    eventSelect.innerHTML = appData.events.map(e => `<option value="${e.Event_ID}">${e.Event_Name} - ${e.Date}</option>`).join('');
}

function populateResultSelects() {
    const studentSelect = document.getElementById('resultStudent');
    studentSelect.innerHTML = appData.students.map(s => `<option value="${s.Student_ID}">${s.Name} (${s.College})</option>`).join('');
    
    const eventSelect = document.getElementById('resultEvent');
    eventSelect.innerHTML = appData.events.map(e => `<option value="${e.Event_ID}">${e.Event_Name}</option>`).join('');
}

// Filter handlers
function filterEvents(category, element) {
    document.querySelectorAll('#view-events .filter-chip').forEach(c => c.classList.remove('active'));
    element.classList.add('active');
    renderEvents();
}

function filterResults() {
    renderResults();
}

// Export data
function exportData() {
    const csvRows = [['Registration ID', 'Student Name', 'Email', 'College', 'Event Name', 'Event Type', 'Registration Date']];
    appData.registrations.forEach(reg => {
        csvRows.push([
            `REG${reg.Registration_ID}`,
            reg.Name,
            reg.Email,
            reg.College,
            reg.Event_Name,
            reg.Event_Type,
            reg.Registration_Date
        ]);
    });
    
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'technova_registrations.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast('Data exported successfully', '📥');
}

function exportStudents() {
    const csvRows = [['Student ID', 'Name', 'Email', 'College', 'Department', 'Phone']];
    appData.students.forEach(s => {
        csvRows.push([
            s.Student_ID,
            s.Name,
            s.Email,
            s.College,
            s.Department || '',
            s.Phone || ''
        ]);
    });
    
    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'technova_students.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast('Students exported successfully', '📥');
}

// Search handlers
function handleSearch(value) {
    if (currentView === 'students') {
        document.getElementById('studentSearch').value = value;
        renderStudents();
    } else if (currentView === 'registrations') {
        document.getElementById('regSearch').value = value;
        renderRegistrations();
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// Edit placeholders
function editStudent(id) {
    toast('Edit feature coming soon. You can delete and re-add.', '✏️');
}

function editEvent(id) {
    toast('Edit feature coming soon. You can delete and re-add.', '✏️');
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
            const view = item.dataset.view;
            if (view) showView(view, item);
        });
    });
    
    // Add button
    document.getElementById('addNewBtn').addEventListener('click', openAddModal);
    
    // Export button
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportData);
    
    // Search
    document.getElementById('globalSearch').addEventListener('input', (e) => {
        if (currentView === 'students' || currentView === 'registrations') {
            handleSearch(e.target.value);
        }
    });
    
    // Filter listeners
    document.getElementById('studentSearch')?.addEventListener('input', renderStudents);
    document.getElementById('collegeFilter')?.addEventListener('input', renderStudents);
    document.getElementById('regSearch')?.addEventListener('input', renderRegistrations);
    document.getElementById('eventResultFilter')?.addEventListener('change', renderResults);
    
    // Load initial data
    loadAllData();
});

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function(e) {
        if (e.target === this) this.classList.remove('open');
    });
});