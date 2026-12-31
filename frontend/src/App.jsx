
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

// Backend API URL from Vercel environment variables
const API = import.meta.env.VITE_API_URL;

// Create Axios instance
const api = axios.create({
    baseURL: API,
    headers: {
        "Content-Type": "application/json"
    }
});

function App() {

    // Login states
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    // Authentication state
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    // Student states
    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");

    // UI states
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Check API configuration
    useEffect(() => {
        if (!API) {
            setMessage("API URL is missing. Check Vercel environment variables.");
        }
    }, []);

    // Logout helper for expired or invalid tokens
    const handleSessionExpiry = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setMessage("Session expired. Please login again.");
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {

        if (!jwtToken) {
            setMessage("Please login first.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.get("/students", {
                headers: {
                    Authorization: `Bearer ${jwtToken}`
                }
            });

            setStudents(response.data.students);
            setMessage("Students loaded successfully!");

        } catch (error) {

            console.error("Fetch students error:", error);

            if (error.response?.status === 401 ||
                error.response?.status === 403) {
                handleSessionExpiry();
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Unable to fetch students. Please check backend connection."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    // Load students automatically if a token exists
    useEffect(() => {
        if (token) {
            fetchStudents(token);
        }
    }, []);

    // Login
    const handleLogin = async (e) => {

        e.preventDefault();

        try {
            setLoading(true);
            setMessage("");

            const response = await api.post("/login", {
                username,
                password
            });

            const receivedToken = response.data.token;

            if (!receivedToken) {
                setMessage("Login response did not contain a token.");
                return;
            }

            localStorage.setItem("token", receivedToken);

            setToken(receivedToken);
            setPassword("");

            setMessage("Login successful!");

            await fetchStudents(receivedToken);

        } catch (error) {

            console.error("Login error:", error);

            setMessage(
                error.response?.data?.message ||
                "Login failed. Please check your credentials or backend connection."
            );

        } finally {
            setLoading(false);
        }
    };

    // Add student
    const addStudent = async (e) => {

        e.preventDefault();

        try {
            setLoading(true);

            await api.post(
                "/students",
                {
                    name: name.trim(),
                    course: course.trim()
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setName("");
            setCourse("");

            setMessage("Student added successfully!");

            await fetchStudents();

        } catch (error) {

            console.error("Add student error:", error);

            if (error.response?.status === 401 ||
                error.response?.status === 403) {
                handleSessionExpiry();
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Unable to add student."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    // Delete student
    const deleteStudent = async (id) => {

        try {
            setLoading(true);

            await api.delete(`/students/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setMessage("Student deleted successfully!");

            await fetchStudents();

        } catch (error) {

            console.error("Delete student error:", error);

            if (error.response?.status === 401 ||
                error.response?.status === 403) {
                handleSessionExpiry();
            } else {
                setMessage(
                    error.response?.data?.message ||
                    "Delete failed."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    // Logout
    const logout = () => {

        localStorage.removeItem("token");

        setToken("");
        setStudents([]);

        setUsername("");
        setPassword("");
        setName("");
        setCourse("");

        setMessage("Logged out successfully");
    };

    // Main UI
    return (
        <div className="container">

            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

            {!token ? (

                // Login form
                <form onSubmit={handleLogin} className="login">

                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>

            ) : (

                // Student dashboard
                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout} disabled={loading}>
                        Logout
                    </button>

                    <button
                        onClick={() => fetchStudents()}
                        disabled={loading}
                    >
                        Get Students
                    </button>

                    <form onSubmit={addStudent} className="add-form">

                        <h3>Add New Student</h3>

                        <input
                            placeholder="Student Name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />

                        <input
                            placeholder="Course"
                            value={course}
                            onChange={(e) => setCourse(e.target.value)}
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "Please wait..." : "Add Student"}
                        </button>

                    </form>

                    <h3>Student List</h3>

                    {students.length === 0 ? (

                        <p>No students available.</p>

                    ) : (

                        <table>

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Course</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>

                                {students.map((student) => (

                                    <tr key={student.id}>

                                        <td>{student.id}</td>
                                        <td>{student.name}</td>
                                        <td>{student.course}</td>

                                        <td>
                                            <button
                                                onClick={() =>
                                                    deleteStudent(student.id)
                                                }
                                                disabled={loading}
                                            >
                                                Delete
                                            </button>
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    )}

                </div>

            )}

        </div>
    );
}

export default App;
