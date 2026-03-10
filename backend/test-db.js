const mysql = require('mysql2/promise');
require('dotenv').config();

async function testConnection() {
    try {
        console.log("Attempting to connect with:");
        console.log("DB_HOST:", process.env.DB_HOST);
        console.log("DB_USER:", process.env.DB_USER);
        console.log("DB_PASS:", process.env.DB_PASS);
        console.log("DB_NAME:", process.env.DB_NAME);

        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
            // don't specify database yet, just test connection
        });

        console.log('Successfully connected to MySQL server!');

        try {
            await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`;`);
            console.log(`Ensured database ${process.env.DB_NAME} exists.`);
            await connection.changeUser({ database: process.env.DB_NAME });

            // Try formatting database
            const dbSql = require('fs').readFileSync('./database.sql', 'utf8');
            // Splitting by ; is naive, but works for simple schemas without semicolons in strings.
            const statements = dbSql.split(';').filter(stmt => stmt.trim() !== '');
            for (let stmt of statements) {
                await connection.query(stmt);
            }
            console.log('Successfully initialized schema.');
        } catch (dbErr) {
            console.error('Error initializing database schema:', dbErr.message);
        }

        await connection.end();
    } catch (error) {
        console.error('DB Connection Failed:', error.message);
    }
}

testConnection();
