const express = require('express');
const pool = require('./db');
const { nanoid} = require('nanoid')

const app = express();
const PORT = 3000;

//Setting EJS as the templating engine
app.set('view engine', 'ejs');

app.use(express.static('public'));

app.use(express.urlencoded({ extended: true}));

async function initializeDatabase() {
    try{
        await pool.query(`
            CREATE TABLE IF NOT EXISTS urls(
            id SERIAL PRIMARY KEY,
            short_code VARCHAR(10) UNIQUE NOT NULL,
            original_url TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            clicks INTEGER DEFAULT 0)
        `);
        console.log('Database table is ready');
    } catch(error){
        console.error('Failed to create table', error.message);
    }
    
}
initializeDatabase();

//Route 1:Homepage, showing the form

app.get('/', (req, res) => {
    res.render('index', { shorturl: null });
});

//Route 2: Creating the short URL

app.post('/shorten', async (req, res)=> {
    const { originalUrl} = req.body;

    if(!originalUrl) {
        return res.redirect('/');
    }

    const shortCode = nanoid(6);

    try {
        await pool.query(
            'INSERT INTO urls (short_code, original_url) VALUES ($1, $2)',
            [shortCode, originalUrl]
        );

        const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;

        res.render('index', { shortUrl });

    } catch (error){
        console.error('Database insert error:', error);
        res.status(500).send('Something went wrong. Please try again.');
    }
});


//Route 3: Redirecting when someone visits the short link

app.get('/:shortCode', async (req, res)=> {
    const { shortCode } = req.params;

    try {
        const result = await pool.query(
            'SELECT original_url FROM urls WHERE short_code = $1',
            [shortCode]
        );

        if (result.rows.length === 0) {
            return res.status(404).render('404', { shortCode});
        }

        await pool.query(
            'UPDATE urls SET clicks = clicks + WHERE short_code = $1',
            [shortCode]
        );

        res.redirect(result.rows[0].original_url);

    } catch (error) {
        console.error('Redirect error:', error);
        res.status(500).send('Server error');
    }
});

//Starting the server

app.listen(PORT, ()=> {
    console.log(`URL Shortener running http://localhost:${PORT}`);
});