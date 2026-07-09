const express = require("express");
const multer = require("multer");
const mysql = require("mysql2");
const path = require("path");

const app = express();
const port = 3000;

const db = mysql.createConnection({
    host: "host name",
    user: "user name",               // Change if needed
    password: "your password",    // Change if needed
    database: "image"
});


db.connect((err) => {
    if (err) console.error("MySQL Connection Failed:", err);
    else console.log("Connected to MySQL");
});

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public")); // Serve static files (css, js, uploads) from 'public' folder

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Global variable for authentication
let loggedInUser = null;

// Multer Storage Config
const storage = multer.diskStorage({
    destination: "./public/uploads/",
    filename: (req, file, cb) => {
        cb(null, file.fieldname + "-" + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Routes

// Root -> Registration page
app.get('/', (req, res) => {
    res.render('register');
});

app.post('/register', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).send('Username and password are required');
    }

    const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
    db.query(sql, [username, password], (err) => {
        if (err) {
            res.send('Error registering');
        } else {
            res.redirect('/login');
        }
    });
});

app.get('/login', (req, res) => {
    res.render('login');
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).send('Username and password are required');
    }

    const sql = 'SELECT * FROM users WHERE username = ? AND password = ?';
    db.query(sql, [username, password], (err, result) => {
        if (err) {
            res.send('Error logging in');
        } else if (result.length > 0) {
            loggedInUser = result[0]; // Store user information
            res.redirect('/home');
        } else {
            res.send('Invalid credentials');
        }
    });
});

// Middleware for Authentication
const isAuthenticated = (req, res, next) => {
    if (!loggedInUser) {
        res.redirect('/login');
    } else {
        next();
    }
};

// Home Page (Displays Products)
app.get('/home', isAuthenticated, (req, res) => {
    db.query("SELECT * FROM product", (err, results) => {
        if (err) throw err;
        res.render("home", { results: results });
    });
});

// Logout Route
app.get('/logout', (req, res) => {
    loggedInUser = null; // Clear user session
    res.redirect('/');
});

// Product Upload Page
app.get('/product', isAuthenticated, (req, res) => {
    res.render('product');
});

// Admin Page (now shows all listed products)
app.get('/admin', isAuthenticated, (req, res) => {
    db.query("SELECT * FROM product", (err, results) => {
        if (err) throw err;
        res.render("admin", { results: results });
    });
});

// Upload Image Route
app.post('/upload', isAuthenticated, upload.single("image"), (req, res) => {
    if (!req.file) {
        return res.send("Please upload a file.");
    }

    const { title, price, description } = req.body;
    const imagePath = `/uploads/${req.file.filename}`;

    db.query("INSERT INTO product (title, price, description, image_path) VALUES (?, ?, ?, ?)",
        [title, price, description, imagePath], (err) => {
            if (err) throw err;
            res.redirect("/home");
        });
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
