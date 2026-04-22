const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const dotenv = require('dotenv');
const bodyParser = require('body-parser');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// MySQL Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'SymposiumDB',
    multipleStatements: true
});

// Connect to MySQL
db.connect((err) => {
    if (err) {
        console.error('❌ Database connection failed:', err.message);
        console.log('\n💡 Troubleshooting:');
        console.log('1. Make sure MySQL is running');
        console.log('2. Check your .env file credentials');
        console.log('3. Verify database "SymposiumDB" exists');
        process.exit(1);
    } else {
        console.log('✅ MySQL Database connected successfully');
        initializeDatabase();
    }
});

// Initialize database with tables if not exists
function initializeDatabase() {
    const createTables = `
        CREATE TABLE IF NOT EXISTS Student (
            Student_ID INT AUTO_INCREMENT PRIMARY KEY,
            Name VARCHAR(50) NOT NULL,
            College VARCHAR(100) NOT NULL,
            Department VARCHAR(50),
            Email VARCHAR(100) UNIQUE NOT NULL,
            Phone VARCHAR(15),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS Event (
            Event_ID INT AUTO_INCREMENT PRIMARY KEY,
            Event_Name VARCHAR(50) NOT NULL UNIQUE,
            Event_Type VARCHAR(30) NOT NULL,
            Status ENUM('Upcoming', 'Live', 'Completed') DEFAULT 'Upcoming',
            Date DATE NOT NULL,
            Venue VARCHAR(100),
            Prize VARCHAR(50),
            Description TEXT,
            Max_Participants INT DEFAULT 50,
            Current_Participants INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        
        CREATE TABLE IF NOT EXISTS Registration (
            Registration_ID INT AUTO_INCREMENT PRIMARY KEY,
            Student_ID INT NOT NULL,
            Event_ID INT NOT NULL,
            Registration_Date DATE NOT NULL,
            Status ENUM('Pending', 'Confirmed', 'Cancelled') DEFAULT 'Confirmed',
            FOREIGN KEY (Student_ID) REFERENCES Student(Student_ID) ON DELETE CASCADE,
            FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
            UNIQUE KEY unique_registration (Student_ID, Event_ID)
        );
        
        CREATE TABLE IF NOT EXISTS Result (
            Result_ID INT AUTO_INCREMENT PRIMARY KEY,
            Student_ID INT NOT NULL,
            Event_ID INT NOT NULL,
            Position VARCHAR(10) NOT NULL,
            Score INT DEFAULT 0,
            declared_date DATE,
            FOREIGN KEY (Student_ID) REFERENCES Student(Student_ID) ON DELETE CASCADE,
            FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE
        );
        
        INSERT IGNORE INTO Event (Event_Name, Event_Type, Status, Date, Venue, Prize, Description, Max_Participants, Current_Participants) VALUES
        ('Code Storm', 'Technical', 'Live', '2026-04-18', 'Lab 1', '₹15,000', '24-hour competitive programming hackathon.', 60, 45),
        ('Paper Blitz', 'Paper Presentation', 'Live', '2026-04-18', 'Seminar Hall A', '₹10,000', 'Present your research paper to experts.', 40, 32),
        ('Web Development Workshop', 'Workshop', 'Live', '2026-04-18', 'Computer Lab 2', '₹3,000', 'Hands-on workshop on modern web development.', 50, 42),
        ('Circuit Rush', 'Technical', 'Upcoming', '2026-04-19', 'Electronics Lab', '₹12,000', 'Design circuits under time pressure.', 50, 28),
        ('Robo Wars', 'Technical', 'Upcoming', '2026-04-19', 'Ground Arena', '₹20,000', 'Battle arena for autonomous robots.', 30, 25),
        ('AI Symposium', 'Paper Presentation', 'Upcoming', '2026-04-20', 'Conference Hall', '₹25,000', 'International symposium on AI.', 45, 30),
        ('Design Jam', 'Workshop', 'Completed', '2026-04-15', 'Auditorium', '₹5,000', 'UI/UX design sprint & workshop.', 80, 78),
        ('Connexions', 'Non-Technical', 'Completed', '2026-04-16', 'Open Stage', '₹8,000', 'Quiz, debates and general knowledge battles.', 100, 95);
        
        INSERT IGNORE INTO Student (Name, College, Department, Email, Phone) VALUES
        ('Arjun Kumar', 'BITS Pilani', 'CSE', 'arjun@bits.edu', '+91 98765 43210'),
        ('Priya Nair', 'IIT Madras', 'ECE', 'priya@iit.ac.in', '+91 87654 32109'),
        ('Rahul Singh', 'VIT Vellore', 'IT', 'rahul@vit.edu', '+91 76543 21098'),
        ('Sneha Reddy', 'SRM Institute', 'MECH', 'sneha@srm.edu', '+91 65432 10987'),
        ('Divya Sharma', 'NIT Trichy', 'EEE', 'divya@nit.edu', '+91 98765 12345');
    `;
    
    db.query(createTables, (err) => {
        if (err) {
            console.error('Error creating tables:', err);
        } else {
            console.log('✅ Database tables ready');
        }
    });
}

// ==================== API ENDPOINTS ====================

// Test endpoint
app.get('/api/test', (req, res) => {
    res.json({ success: true, message: 'API is working!' });
});

// Get all events
app.get('/api/events', (req, res) => {
    const query = `
        SELECT e.*, 
               COALESCE(COUNT(r.Registration_ID), 0) as RegisteredCount
        FROM Event e
        LEFT JOIN Registration r ON e.Event_ID = r.Event_ID AND r.Status = 'Confirmed'
        GROUP BY e.Event_ID
        ORDER BY 
            CASE e.Status 
                WHEN 'Live' THEN 1 
                WHEN 'Upcoming' THEN 2 
                WHEN 'Completed' THEN 3 
            END,
            e.Date ASC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Error fetching events:', err);
            return res.status(500).json({ success: false, error: err.message });
        }
        console.log(`📊 Fetched ${results.length} events`);
        res.json({ success: true, data: results });
    });
});

// Get single event by ID
app.get('/api/events/:id', (req, res) => {
    const query = 'SELECT * FROM Event WHERE Event_ID = ?';
    db.query(query, [req.params.id], (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        if (results.length === 0) {
            return res.status(404).json({ success: false, error: 'Event not found' });
        }
        res.json({ success: true, data: results[0] });
    });
});

// Add new event
app.post('/api/events', (req, res) => {
    const { Event_Name, Event_Type, Status, Date, Venue, Prize, Description, Max_Participants } = req.body;
    const query = `INSERT INTO Event (Event_Name, Event_Type, Status, Date, Venue, Prize, Description, Max_Participants, Current_Participants) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`;
    
    db.query(query, [Event_Name, Event_Type, Status || 'Upcoming', Date, Venue, Prize, Description, Max_Participants || 50], (err, result) => {
        if (err) {
            console.error('Error adding event:', err);
            return res.status(500).json({ success: false, error: err.message });
        }
        console.log(`✅ New event added: ${Event_Name}`);
        res.json({ success: true, id: result.insertId, message: 'Event added successfully' });
    });
});

// Update event status
app.put('/api/events/:id/status', (req, res) => {
    const { Status } = req.body;
    const query = 'UPDATE Event SET Status = ? WHERE Event_ID = ?';
    
    db.query(query, [Status, req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        console.log(`✅ Event ${req.params.id} status updated to ${Status}`);
        res.json({ success: true, message: `Event status updated to ${Status}` });
    });
});

// Get all students
app.get('/api/students', (req, res) => {
    const query = 'SELECT * FROM Student ORDER BY Student_ID DESC';
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, data: results });
    });
});

// Add new student
app.post('/api/students', (req, res) => {
    const { Name, College, Department, Email, Phone } = req.body;
    const query = 'INSERT INTO Student (Name, College, Department, Email, Phone) VALUES (?, ?, ?, ?, ?)';
    
    db.query(query, [Name, College, Department, Email, Phone], (err, result) => {
        if (err) {
            console.error('Error adding student:', err);
            return res.status(500).json({ success: false, error: err.message });
        }
        console.log(`✅ New student added: ${Name}`);
        res.json({ success: true, id: result.insertId, message: 'Student added successfully' });
    });
});

// Get all registrations
app.get('/api/registrations', (req, res) => {
    const query = `
        SELECT r.Registration_ID, r.Registration_Date,
               s.Student_ID, s.Name, s.College, s.Email,
               e.Event_ID, e.Event_Name, e.Event_Type, e.Date, e.Status as EventStatus
        FROM Registration r
        JOIN Student s ON r.Student_ID = s.Student_ID
        JOIN Event e ON r.Event_ID = e.Event_ID
        ORDER BY r.Registration_Date DESC
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, data: results });
    });
});

// Register student for event (POST registration)
app.post('/api/registrations', (req, res) => {
    const { Student_ID, Event_ID, Registration_Date } = req.body;
    
    console.log(`📝 Attempting to register Student ${Student_ID} for Event ${Event_ID}`);
    
    // First check if already registered
    const checkQuery = 'SELECT * FROM Registration WHERE Student_ID = ? AND Event_ID = ?';
    db.query(checkQuery, [Student_ID, Event_ID], (err, results) => {
        if (err) {
            console.error('Error checking registration:', err);
            return res.status(500).json({ success: false, error: err.message });
        }
        
        if (results.length > 0) {
            console.log('❌ Student already registered for this event');
            return res.status(400).json({ success: false, error: 'Student already registered for this event' });
        }
        
        // Check event capacity
        const capacityQuery = 'SELECT Current_Participants, Max_Participants FROM Event WHERE Event_ID = ?';
        db.query(capacityQuery, [Event_ID], (err, eventResult) => {
            if (err) {
                return res.status(500).json({ success: false, error: err.message });
            }
            
            if (eventResult.length > 0 && eventResult[0].Current_Participants >= eventResult[0].Max_Participants) {
                console.log('❌ Event is full');
                return res.status(400).json({ success: false, error: 'Event is full' });
            }
            
            // Insert registration
            const insertQuery = 'INSERT INTO Registration (Student_ID, Event_ID, Registration_Date, Status) VALUES (?, ?, ?, ?)';
            db.query(insertQuery, [Student_ID, Event_ID, Registration_Date, 'Confirmed'], (err, result) => {
                if (err) {
                    console.error('Error adding registration:', err);
                    return res.status(500).json({ success: false, error: err.message });
                }
                
                // Update event participant count
                const updateQuery = 'UPDATE Event SET Current_Participants = Current_Participants + 1 WHERE Event_ID = ?';
                db.query(updateQuery, [Event_ID], (err2) => {
                    if (err2) console.error('Error updating count:', err2);
                });
                
                console.log(`✅ Registration successful! ID: ${result.insertId}`);
                res.json({ 
                    success: true, 
                    id: result.insertId, 
                    message: 'Registration successful',
                    registration: {
                        id: result.insertId,
                        student_id: Student_ID,
                        event_id: Event_ID,
                        date: Registration_Date
                    }
                });
            });
        });
    });
});

// Get all results
app.get('/api/results', (req, res) => {
    const query = `
        SELECT r.Result_ID, r.Position, r.Score,
               s.Student_ID, s.Name, s.College,
               e.Event_ID, e.Event_Name, e.Event_Type
        FROM Result r
        JOIN Student s ON r.Student_ID = s.Student_ID
        JOIN Event e ON r.Event_ID = e.Event_ID
        ORDER BY e.Event_Name, FIELD(r.Position, '1st', '2nd', '3rd')
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.json({ success: true, data: results });
    });
});

// Add result
app.post('/api/results', (req, res) => {
    const { Student_ID, Event_ID, Position, Score } = req.body;
    const query = 'INSERT INTO Result (Student_ID, Event_ID, Position, Score, declared_date) VALUES (?, ?, ?, ?, CURDATE())';
    
    db.query(query, [Student_ID, Event_ID, Position, Score || 0], (err, result) => {
        if (err) {
            console.error('Error adding result:', err);
            return res.status(500).json({ success: false, error: err.message });
        }
        console.log(`✅ Result added for student ${Student_ID} in event ${Event_ID}`);
        res.json({ success: true, id: result.insertId, message: 'Result added successfully' });
    });
});

// Dashboard stats
app.get('/api/dashboard/stats', (req, res) => {
    const queries = {
        totalStudents: 'SELECT COUNT(*) as count FROM Student',
        totalEvents: 'SELECT COUNT(*) as count FROM Event',
        liveEvents: "SELECT COUNT(*) as count FROM Event WHERE Status = 'Live'",
        upcomingEvents: "SELECT COUNT(*) as count FROM Event WHERE Status = 'Upcoming'",
        completedEvents: "SELECT COUNT(*) as count FROM Event WHERE Status = 'Completed'",
        totalRegistrations: 'SELECT COUNT(*) as count FROM Registration'
    };
    
    const results = {};
    let completed = 0;
    const total = Object.keys(queries).length;
    
    for (const [key, query] of Object.entries(queries)) {
        db.query(query, (err, result) => {
            if (err) {
                results[key] = { count: 0 };
            } else {
                results[key] = result[0];
            }
            completed++;
            
            if (completed === total) {
                const recentQuery = `
                    SELECT r.Registration_Date, s.Name as student_name, e.Event_Name as event_name
                    FROM Registration r
                    JOIN Student s ON r.Student_ID = s.Student_ID
                    JOIN Event e ON r.Event_ID = e.Event_ID
                    ORDER BY r.Registration_Date DESC
                    LIMIT 5
                `;
                
                db.query(recentQuery, (err, recent) => {
                    res.json({
                        success: true,
                        data: {
                            totalStudents: results.totalStudents?.count || 0,
                            totalEvents: results.totalEvents?.count || 0,
                            liveEvents: results.liveEvents?.count || 0,
                            upcomingEvents: results.upcomingEvents?.count || 0,
                            completedEvents: results.completedEvents?.count || 0,
                            totalRegistrations: results.totalRegistrations?.count || 0,
                            recentRegistrations: recent || []
                        }
                    });
                });
            }
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Available endpoints:`);
    console.log(`   GET  /api/test - Test API`);
    console.log(`   GET  /api/events - Get all events`);
    console.log(`   GET  /api/students - Get all students`);
    console.log(`   GET  /api/registrations - Get all registrations`);
    console.log(`   POST /api/registrations - Register student for event`);
    console.log(`   GET  /api/results - Get all results`);
    console.log(`   GET  /api/dashboard/stats - Get dashboard stats`);
    console.log(`\n💡 Ready to accept registrations!`);
});