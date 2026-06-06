const mysql = require("mysql2/promise")

const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "200606",
    database: "newsdb",
})
module.exports = db