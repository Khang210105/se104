const express = require("express");
const dotenv = require('dotenv');
dotenv.config()

const routes = require('./routes');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { initDatabase, pool } = require('./database')

const app = express()
const port = process.env.PORT || 3001

app.use(cookieParser())
const allowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.push('http://localhost:3000', 'http://127.0.0.1:3000')
}
app.use(cors({
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
}))

app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

routes(app);

const start = async () => {
    try {
        await initDatabase()
        app.listen(port, () => {
            console.log('Server is running in port:', port)
        })
    } catch (error) {
        console.error('Failed to initialize the database:', error)
        await pool.end()
        process.exitCode = 1
    }
}

start()