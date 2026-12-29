// Hosted version of server.js that stores data in MongoDB. The MySQL version is unchanged.
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));

const model = (name, shape) => mongoose.model(name, new mongoose.Schema(shape, { versionKey: false }));
const Event = model('Event', { Event_ID: { type: Number, unique: true }, Event_Name: String, Event_Type: String, Status: String,
  Date: String, Venue: String, Prize: String, Description: String, Max_Participants: Number, Current_Participants: Number });
const Student = model('Student', { Student_ID: { type: Number, unique: true }, Name: String, College: String, Department: String,
  Email: { type: String, unique: true }, Phone: String });
const Registration = mongoose.model('Registration', new mongoose.Schema({ Registration_ID: Number, Student_ID: Number,
  Event_ID: Number, Registration_Date: String }, { versionKey: false }).index({ Student_ID: 1, Event_ID: 1 }, { unique: true }));
const Result = model('Result', { Result_ID: Number, Student_ID: Number, Event_ID: Number, Position: String, Score: Number });

const EVENTS = [
  {
    "Event_Name": "Code Storm",
    "Event_Type": "Technical",
    "Status": "Live",
    "Date": "2026-04-18",
    "Venue": "Lab 1",
    "Prize": "₹15,000",
    "Description": "24-hour competitive programming hackathon. Test your coding skills and win exciting prizes.",
    "Max_Participants": 60,
    "Current_Participants": 45,
    "Event_ID": 1
  },
  {
    "Event_Name": "Paper Blitz",
    "Event_Type": "Paper Presentation",
    "Status": "Live",
    "Date": "2026-04-18",
    "Venue": "Seminar Hall A",
    "Prize": "₹10,000",
    "Description": "Present your research paper to a panel of experts and win recognition.",
    "Max_Participants": 40,
    "Current_Participants": 32,
    "Event_ID": 2
  },
  {
    "Event_Name": "Circuit Rush",
    "Event_Type": "Technical",
    "Status": "Upcoming",
    "Date": "2026-04-19",
    "Venue": "Electronics Lab",
    "Prize": "₹12,000",
    "Description": "Design and build circuits under time pressure. Exciting challenges await!",
    "Max_Participants": 50,
    "Current_Participants": 28,
    "Event_ID": 3
  },
  {
    "Event_Name": "Robo Wars",
    "Event_Type": "Technical",
    "Status": "Upcoming",
    "Date": "2026-04-19",
    "Venue": "Ground Arena",
    "Prize": "₹20,000",
    "Description": "Battle arena for autonomous robots. Build, code, and battle your robot.",
    "Max_Participants": 30,
    "Current_Participants": 25,
    "Event_ID": 4
  },
  {
    "Event_Name": "Design Jam",
    "Event_Type": "Workshop",
    "Status": "Completed",
    "Date": "2026-04-15",
    "Venue": "Auditorium",
    "Prize": "₹5,000",
    "Description": "UI/UX design sprint & workshop. Learn from industry experts.",
    "Max_Participants": 80,
    "Current_Participants": 78,
    "Event_ID": 5
  },
  {
    "Event_Name": "Connexions",
    "Event_Type": "Non-Technical",
    "Status": "Completed",
    "Date": "2026-04-16",
    "Venue": "Open Stage",
    "Prize": "₹8,000",
    "Description": "Quiz, debates and general knowledge battles. Show your versatility.",
    "Max_Participants": 100,
    "Current_Participants": 95,
    "Event_ID": 6
  },
  {
    "Event_Name": "AI Symposium",
    "Event_Type": "Paper Presentation",
    "Status": "Upcoming",
    "Date": "2026-04-20",
    "Venue": "Conference Hall",
    "Prize": "₹25,000",
    "Description": "International symposium on Artificial Intelligence and its applications.",
    "Max_Participants": 45,
    "Current_Participants": 30,
    "Event_ID": 7
  },
  {
    "Event_Name": "Hackathon 2026",
    "Event_Type": "Technical",
    "Status": "Upcoming",
    "Date": "2026-04-21",
    "Venue": "Main Auditorium",
    "Prize": "₹50,000",
    "Description": "48-hour hackathon to solve real-world problems using technology.",
    "Max_Participants": 100,
    "Current_Participants": 67,
    "Event_ID": 8
  },
  {
    "Event_Name": "Web Development Workshop",
    "Event_Type": "Workshop",
    "Status": "Live",
    "Date": "2026-04-18",
    "Venue": "Computer Lab 2",
    "Prize": "₹3,000",
    "Description": "Hands-on workshop on modern web development with React and Node.js.",
    "Max_Participants": 50,
    "Current_Participants": 42,
    "Event_ID": 9
  },
  {
    "Event_Name": "Data Science Summit",
    "Event_Type": "Paper Presentation",
    "Status": "Upcoming",
    "Date": "2026-04-22",
    "Venue": "Seminar Hall B",
    "Prize": "₹30,000",
    "Description": "Present your research in Data Science and Machine Learning.",
    "Max_Participants": 60,
    "Current_Participants": 35,
    "Event_ID": 10
  }
];

const newId = () => Date.now() * 100 + Math.floor(Math.random() * 100);
// The page inserts these values into HTML, so remove markup characters
const clean = v => String(v || '').replace(/[<>"'`&]/g, '').trim().slice(0, 100);
// Anyone can open this site, so hide most of each email and phone number
const maskEmail = e => e.replace(/^(.).*(@.*)$/, '$1***$2');
const maskPhone = p => (p ? '******' + p.slice(-4) : '');
const route = fn => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(500).json({ success: false, error: 'Server error' });
});
const byId = (list, key) => new Map(list.map(x => [x[key], x]));

app.get('/api/test', (req, res) => res.json({ success: true, database: mongoose.connection.readyState === 1 }));

app.get('/api/events', route(async (req, res) => {
  const order = { Live: 1, Upcoming: 2, Completed: 3 };
  const data = await Event.find({}, '-_id').lean();
  data.sort((a, b) => order[a.Status] - order[b.Status] || a.Date.localeCompare(b.Date));
  res.json({ success: true, data });
}));

app.get('/api/students', route(async (req, res) => {
  const list = await Student.find({}, '-_id').sort({ Student_ID: -1 }).lean();
  res.json({ success: true, data: list.map(s => ({ ...s, Email: maskEmail(s.Email), Phone: maskPhone(s.Phone) })) });
}));

app.post('/api/students', route(async (req, res) => {
  const b = req.body || {};
  const s = { Name: clean(b.Name), College: clean(b.College), Department: clean(b.Department),
    Email: clean(b.Email).toLowerCase(), Phone: clean(b.Phone) };
  if (!s.Name || !s.College || !/^\S+@\S+$/.test(s.Email)) {
    return res.status(400).json({ success: false, error: 'Name, college and a valid email are required' });
  }
  const found = await Student.findOne({ Email: s.Email });
  const student = found || await Student.create({ ...s, Student_ID: newId() });
  res.json({ success: true, id: student.Student_ID });
}));

app.get('/api/registrations', route(async (req, res) => {
  const [regs, students, events] = await Promise.all([Registration.find().lean(), Student.find().lean(), Event.find().lean()]);
  const s = byId(students, 'Student_ID'), e = byId(events, 'Event_ID');
  const data = regs.filter(r => s.has(r.Student_ID) && e.has(r.Event_ID)).map(r => {
    const st = s.get(r.Student_ID), ev = e.get(r.Event_ID);
    return { Registration_ID: r.Registration_ID, Registration_Date: r.Registration_Date, Student_ID: st.Student_ID,
      Name: st.Name, College: st.College, Email: maskEmail(st.Email), Event_ID: ev.Event_ID, Event_Name: ev.Event_Name,
      Event_Type: ev.Event_Type, Date: ev.Date, EventStatus: ev.Status };
  });
  res.json({ success: true, data: data.sort((a, b) => b.Registration_Date.localeCompare(a.Registration_Date)) });
}));

app.post('/api/registrations', route(async (req, res) => {
  const b = req.body || {};
  const Student_ID = Number(b.Student_ID), Event_ID = Number(b.Event_ID);
  if (!await Student.exists({ Student_ID })) return res.status(400).json({ success: false, error: 'Student not found' });
  if (await Registration.exists({ Student_ID, Event_ID })) {
    return res.status(400).json({ success: false, error: 'Student already registered for this event' });
  }
  // Take a seat only if one is left
  const event = await Event.findOneAndUpdate(
    { Event_ID, $expr: { $lt: ['$Current_Participants', '$Max_Participants'] } }, { $inc: { Current_Participants: 1 } });
  if (!event) return res.status(400).json({ success: false, error: 'Event is full or not found' });
  try {
    const reg = await Registration.create({ Registration_ID: newId(), Student_ID, Event_ID, Registration_Date: clean(b.Registration_Date) });
    res.json({ success: true, id: reg.Registration_ID });
  } catch (err) {
    await Event.updateOne({ Event_ID }, { $inc: { Current_Participants: -1 } });
    throw err;
  }
}));

app.get('/api/results', route(async (req, res) => {
  const [results, students, events] = await Promise.all([Result.find().lean(), Student.find().lean(), Event.find().lean()]);
  const s = byId(students, 'Student_ID'), e = byId(events, 'Event_ID');
  const data = results.filter(r => s.has(r.Student_ID) && e.has(r.Event_ID)).map(r => ({
    Result_ID: r.Result_ID, Position: r.Position, Score: r.Score, Student_ID: r.Student_ID, Name: s.get(r.Student_ID).Name,
    College: s.get(r.Student_ID).College, Event_ID: r.Event_ID, Event_Name: e.get(r.Event_ID).Event_Name,
    Event_Type: e.get(r.Event_ID).Event_Type }));
  res.json({ success: true, data });
}));

app.use(express.static(path.join(__dirname, '../frontend')));

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  await Promise.all(EVENTS.map(e => Event.updateOne({ Event_ID: e.Event_ID }, { $setOnInsert: e }, { upsert: true })));
  app.listen(process.env.PORT || 5001, () => console.log('Server ready'));
}
start().catch(err => { console.error('Start failed:', err.message); process.exit(1); });
