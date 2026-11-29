// Import the express module
import express from 'express';

// Import express-session module
import session from 'express-session';

// Import mysql
import mysql2 from 'mysql2';

// Import server-side validation function
import {validateForm} from './validation.js';

// Import .env
import dotenv from 'dotenv';
dotenv.config();

// Create a connection pool for sql
const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
}).promise();

// Create an instance
const app = express();

// Define a port number
const PORT = 3002;

// Enable static file serving
app.use(express.static('public'));

//Allow access of form data from req.body
app.use(express.urlencoded({extended: true}));
//set view engine to ejs
app.set('view engine', 'ejs');

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

function requireLogin(req, res, next) {
    if (req.session.loggedIn) {
        next();
    } else {
        res.redirect('/login');
    }
}

// Define a default route ("/")
app.get('/', (req, res) =>{
    res.render(`home`);
});

// Display the login page
// We pass error: null because there is no error yet.
// login.ejs checks "if (error)", so error must always be defined.
app.get('/login', (req, res) =>{
    res.render('login', { error: null });
});

// Process the login form
// This handles POST requests to /login (when the user submits the form)
app.post('/login', (req, res) => {
 
    // Get the values the user typed into the form
    const username = req.body.username;
    const password = req.body.password;
 
    // Compare them to the username and password stored in .env
    if (username === process.env.ADMIN_USER &&
        password === process.env.ADMIN_PASSWORD) {
 
        // Correct! Remember that this user is logged in
        req.session.loggedIn = true;
 
        // Send them to the admin page
        res.redirect('/admin');
    } else {
        // Wrong username or password - show the form again with an error
        res.render('login', { error: 'Invalid username or password.' });
    }
});

// Log out 
// req.session.destroy() deletes the session from the server.
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

// Define the contact route 
app.get('/contact', (req, res) =>{
    res.render(`contact`, {errors : null});
});

// Define the portfolio route 
app.get('/portfolio', (req, res) =>{
    res.render(`portfolio`);
});


// Define a admin route
app.get('/admin', requireLogin, async(req, res) => {
    
    try {
        const [submissions] = await pool.query('SELECT * FROM submissions ORDER BY timestamp DESC');
        res.render('admin', {submissions});
    } catch(err) {
        console.error('Database error ', err);
        res.status(500).send('Database error occurred.')
    }
});

app.post('/submit-form', async(req, res) => {
    const submission = req.body;
    submission.timestamp = new Date();

    // Validate the data on the SERVER
    const valid = validateForm(submission);
    if (!valid.isValid) {
        console.log(valid);
        res.render('contact', { errors: valid.errors });
        return;
    }

    // Define SQL query to INSERT the new submission
    const sql = `INSERT INTO submissions (fname, lname, jtitle, company, linkedin, email, meetMethod, meetMethodOther, message, mailingList, mailMethod)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    // Create an array of perameters from submission data
    const params = [
        submission.fname,
        submission.lname,
        submission.jtitle,
        submission.company,
        submission.lkedIn,
        submission.email,
        submission['meet-method'],
        submission['meet-method-other'],
        submission.message,
        submission['mailing-list'] === 'on' ? 1 : 0, // turn it into an integer
        submission.method
    ];

    // Execute the query
    const [result] = await pool.execute(sql, params);

    // Get the ID from the newly inserted row
    submission.id = result.insertId;
    console.log("A new row was inserted with ID " + submission.id);
    
    //Display the confirmation page
    res.render('confirm', { submission });
});


// Start server on designated port
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
