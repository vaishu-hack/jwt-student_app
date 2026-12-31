
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

// Check whether JWT_SECRET is configured
if (!process.env.JWT_SECRET) {
    console.error("Error: JWT_SECRET is missing in .env file");
    process.exit(1);
}

// Middleware
app.use(cors({
  origin: [
    'https://jwt-student-app-eta.vercel.app',
    'https://jwt-student-app-ar6u.onrender.com',
    'http://localhost:5173'
  ],
  credentials: true
}));



app.use(express.json());

// Demo user store (use a database in production)
let users = [];

let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];

// Initialize demo user
async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}

// POST /api/login
// Public endpoint
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: "Username and password are required"
            });
        }

        const user = users.find(u => u.username === username);

        if (!user) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                username: user.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1h"
            }
        );

        return res.json({
            message: "Login successful",
            token: token,
            username: user.username
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

// JWT Authentication Middleware
function verifyToken(req, res, next) {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// GET /api/students
// Protected endpoint
app.get("/api/students", verifyToken, (req, res) => {

    res.json({
        message: "Students retrieved successfully",
        user: req.user.username,
        students: students
    });

});

// POST /api/students
// Protected endpoint
// POST /api/students
// Protected endpoint
app.post("/api/students", verifyToken, (req, res) => {

    const { name, course } = req.body;

    if (!name || !course) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const cleanName = name.trim();
    const cleanCourse = course.trim();

    // Check if a student with the exact same name AND course already exists
    const isDuplicate = students.some(
        (s) =>
            s.name.toLowerCase() === cleanName.toLowerCase() &&
            s.course.toLowerCase() === cleanCourse.toLowerCase()
    );

    if (isDuplicate) {
        return res.status(409).json({
            message: "Duplicate student: A student with the same name and course already exists."
        });
    }

    const newStudent = {
        id: Date.now(),
        name: cleanName,
        course: cleanCourse
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });

});


// DELETE /api/students/:id
// Protected endpoint
app.delete("/api/students/:id", verifyToken, (req, res) => {

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            message: "Invalid student ID"
        });
    }

    const initialLength = students.length;

    students = students.filter(s => s.id !== id);

    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json({
        message: "Student deleted successfully"
    });

});

// Start server
const PORT = process.env.PORT || 5000;

initializeUser()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("User initialization failed:", error);
        process.exit(1);
    });
