-- Drop and recreate database
DROP DATABASE IF EXISTS SymposiumDB;
CREATE DATABASE SymposiumDB;
USE SymposiumDB;

-- Student Table
CREATE TABLE Student (
    Student_ID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(50) NOT NULL,
    College VARCHAR(100) NOT NULL,
    Department VARCHAR(50),
    Email VARCHAR(100) UNIQUE NOT NULL,
    Phone VARCHAR(15),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Event Table with Status
CREATE TABLE Event (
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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Registration Table
CREATE TABLE Registration (
    Registration_ID INT AUTO_INCREMENT PRIMARY KEY,
    Student_ID INT NOT NULL,
    Event_ID INT NOT NULL,
    Registration_Date DATE NOT NULL,
    Status ENUM('Pending', 'Confirmed', 'Cancelled') DEFAULT 'Confirmed',
    FOREIGN KEY (Student_ID) REFERENCES Student(Student_ID) ON DELETE CASCADE,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    UNIQUE KEY unique_registration (Student_ID, Event_ID)
);

-- Result Table
CREATE TABLE Result (
    Result_ID INT AUTO_INCREMENT PRIMARY KEY,
    Student_ID INT NOT NULL,
    Event_ID INT NOT NULL,
    Position VARCHAR(10) NOT NULL,
    Score INT DEFAULT 0,
    declared_date DATE,
    FOREIGN KEY (Student_ID) REFERENCES Student(Student_ID) ON DELETE CASCADE,
    FOREIGN KEY (Event_ID) REFERENCES Event(Event_ID) ON DELETE CASCADE,
    UNIQUE KEY unique_result (Student_ID, Event_ID)
);

-- Insert Sample Data with different statuses
INSERT INTO Student (Name, College, Department, Email, Phone) VALUES
('Arjun Kumar', 'BITS Pilani', 'CSE', 'arjun@bits.edu', '+91 98765 43210'),
('Priya Nair', 'IIT Madras', 'ECE', 'priya@iit.ac.in', '+91 87654 32109'),
('Rahul Singh', 'VIT Vellore', 'IT', 'rahul@vit.edu', '+91 76543 21098'),
('Sneha Reddy', 'SRM Institute', 'MECH', 'sneha@srm.edu', '+91 65432 10987'),
('Karthik M', 'IIIT Hyderabad', 'CSE', 'karthik@iiit.ac.in', '+91 54321 09876'),
('Divya Sharma', 'NIT Trichy', 'EEE', 'divya@nit.edu', '+91 98765 12345'),
('Aditya Verma', 'IIT Bombay', 'CSE', 'aditya@iitb.ac.in', '+91 87654 54321'),
('Neha Gupta', 'DTU', 'IT', 'neha@dtu.edu', '+91 76543 67890'),
('Rohan Mehta', 'BITS Goa', 'ECE', 'rohan@bitsgoa.edu', '+91 99887 66554'),
('Anjali Singh', 'IIT Delhi', 'CSE', 'anjali@iitd.ac.in', '+91 98765 11223');

-- Insert Events with different statuses
INSERT INTO Event (Event_Name, Event_Type, Status, Date, Venue, Prize, Description, Max_Participants, Current_Participants) VALUES
('Code Storm', 'Technical', 'Live', '2026-04-18', 'Lab 1', '₹15,000', '24-hour competitive programming hackathon. Test your coding skills and win exciting prizes.', 60, 45),
('Paper Blitz', 'Paper Presentation', 'Live', '2026-04-18', 'Seminar Hall A', '₹10,000', 'Present your research paper to a panel of experts and win recognition.', 40, 32),
('Circuit Rush', 'Technical', 'Upcoming', '2026-04-19', 'Electronics Lab', '₹12,000', 'Design and build circuits under time pressure. Exciting challenges await!', 50, 28),
('Robo Wars', 'Technical', 'Upcoming', '2026-04-19', 'Ground Arena', '₹20,000', 'Battle arena for autonomous robots. Build, code, and battle your robot.', 30, 25),
('Design Jam', 'Workshop', 'Completed', '2026-04-15', 'Auditorium', '₹5,000', 'UI/UX design sprint & workshop. Learn from industry experts.', 80, 78),
('Connexions', 'Non-Technical', 'Completed', '2026-04-16', 'Open Stage', '₹8,000', 'Quiz, debates and general knowledge battles. Show your versatility.', 100, 95),
('AI Symposium', 'Paper Presentation', 'Upcoming', '2026-04-20', 'Conference Hall', '₹25,000', 'International symposium on Artificial Intelligence and its applications.', 45, 30),
('Hackathon 2026', 'Technical', 'Upcoming', '2026-04-21', 'Main Auditorium', '₹50,000', '48-hour hackathon to solve real-world problems using technology.', 100, 67),
('Web Development Workshop', 'Workshop', 'Live', '2026-04-18', 'Computer Lab 2', '₹3,000', 'Hands-on workshop on modern web development with React and Node.js.', 50, 42),
('Data Science Summit', 'Paper Presentation', 'Upcoming', '2026-04-22', 'Seminar Hall B', '₹30,000', 'Present your research in Data Science and Machine Learning.', 60, 35);

-- Insert Registrations
INSERT INTO Registration (Student_ID, Event_ID, Registration_Date, Status) VALUES
(1, 1, '2026-04-10', 'Confirmed'),
(2, 3, '2026-04-11', 'Confirmed'),
(3, 2, '2026-04-12', 'Confirmed'),
(4, 4, '2026-04-10', 'Confirmed'),
(5, 5, '2026-04-13', 'Confirmed'),
(1, 2, '2026-04-14', 'Confirmed'),
(6, 1, '2026-04-15', 'Confirmed'),
(7, 6, '2026-04-16', 'Confirmed'),
(8, 7, '2026-04-17', 'Pending'),
(9, 8, '2026-04-17', 'Confirmed'),
(10, 9, '2026-04-18', 'Confirmed'),
(2, 1, '2026-04-18', 'Confirmed'),
(3, 4, '2026-04-18', 'Confirmed');

-- Insert Results for completed events
INSERT INTO Result (Student_ID, Event_ID, Position, Score, declared_date) VALUES
(5, 5, '1st', 95, '2026-04-16'),
(1, 5, '2nd', 88, '2026-04-16'),
(3, 5, '3rd', 82, '2026-04-16'),
(7, 6, '1st', 92, '2026-04-17'),
(4, 6, '2nd', 87, '2026-04-17'),
(2, 6, '3rd', 85, '2026-04-17'),
(1, 1, '1st', 98, '2026-04-18'),
(2, 3, '2nd', 89, '2026-04-18');

-- Create Views for easier reporting
CREATE VIEW EventRegistrations AS
SELECT 
    e.Event_ID,
    e.Event_Name,
    e.Event_Type,
    e.Status,
    e.Date,
    e.Venue,
    COUNT(r.Registration_ID) as TotalRegistrations,
    e.Max_Participants,
    ROUND((COUNT(r.Registration_ID) / e.Max_Participants) * 100, 2) as FillPercentage
FROM Event e
LEFT JOIN Registration r ON e.Event_ID = r.Event_ID AND r.Status = 'Confirmed'
GROUP BY e.Event_ID;

CREATE VIEW StudentParticipation AS
SELECT 
    s.Student_ID,
    s.Name,
    s.College,
    s.Email,
    COUNT(r.Registration_ID) as EventsParticipated,
    COUNT(CASE WHEN e.Status = 'Completed' THEN 1 END) as EventsCompleted,
    COUNT(CASE WHEN e.Status = 'Live' THEN 1 END) as EventsLive,
    COUNT(CASE WHEN e.Status = 'Upcoming' THEN 1 END) as EventsUpcoming
FROM Student s
LEFT JOIN Registration r ON s.Student_ID = r.Student_ID AND r.Status = 'Confirmed'
LEFT JOIN Event e ON r.Event_ID = e.Event_ID
GROUP BY s.Student_ID;