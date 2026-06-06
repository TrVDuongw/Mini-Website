const express = require('express');
const port = 3000
const path = require("path");
const db = require("./config/db")

const app = express()

const session = require("express-session");
app.use(session({
    secret: "mysecretkey",
    resave: true,
    saveUninitialized: true,
}))
app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, 'public')))

function logger(req, res, next) {
    console.log(req.method, req.url)
    next()
}
app.use(logger)

function requireLogin(req, res, next) {
    if(!req.session.user) {
        return res.redirect("/login");
    }
    next()
}

app.use((req, res, next) => {
    res.locals.user = req.session.user ||  null
    next()
})

app.set("view engine", "ejs")
app.set("views", path.join(__dirname, "views"))

app.get("/login", (req, res) => {
    res.render("login", {error: null })
})

app.get("/", (req, res) => {
    res.render("home")
})


app.get("/news", async (req, res)=>{
    try{
       const [posts] = await db.query(
           "SELECT * FROM posts ORDER BY id DESC"
       )
        console.log(posts)
        res.render("news-list", {posts})
    }catch(err){
        console.log(err)
        res.send("Loi khi lay danh sach bai viet")
    }
})

app.post("/login", async (req, res) => {
    const username = req.body.username
    const password = req.body.password
    const [users] = await db.query(
        "SELECT * FROM users WHERE username = ? AND password = ?",
        [username, password]
    )
    if(users.length === 0){
        return res.render("login", {error: "Sai username or password"
        })
    }
    req.session.user = {
        username: username
    }
    return res.redirect("/news")
})

app.get("/logout", (req, res) => {
    req.session.destroy(()=>{
        res.redirect("/")
    })
})

app.get("/news/search", async (req, res) => {
    try{
        const keyword = req.query.keyword ||""
        const [posts] = await db.query(
            "SELECT * FROM posts WHERE title LIKE ? OR description LIKE ? ORDER BY id DESC",
            [`%${keyword}%`, `%${keyword}%`]
        )

        res.render("news-list",{posts})
    }catch(err){
        console.log(err)
        res.send("Loi khi tim kiem bai viet ")
    }
})

app.get("/news/add", requireLogin, (req, res) => {
    res.render("add-post")
})

app.post("/news/add", requireLogin,async (req, res) => {
    try {
        const title = req.body.title
        const description = req.body.description

        await db.query(
            "INSERT INTO posts(title, description) VALUES (?, ?)",
            [title, description]
        )
        res.redirect("/news")
    } catch (error) {
        console.log(error)
        res.send("Loi khi them bai viet")
    }
})

app.get("/news/:id/edit", requireLogin,async (req, res) => {
    try{
        const id = req.params.id
        const [rows] = await db.query(
            "SELECT * FROM posts WHERE id=?",
            [id]
        )

        if(rows.length === 0) {
            return res.status(404).send("Khong tim thay bai viet")
        }
        res.render("edit-post", {
            post: rows[0]
        })
    }catch(error){
        console.log(error)
        res.send("Loi khi mo form sua")
    }
})

app.post("/news/:id/edit", requireLogin,async (req, res) => {
    try {
        const id = req.params.id
        const title = req.body.title
        const description = req.body.description

        await db.query(
            "UPDATE posts SET title = ?, description = ? WHERE id = ?",
            [title, description, id]
        )

        res.redirect("/news")
    }catch(error){
        console.log(error)
        res.send("Loi khi cap nhat bai viet")
    }
})

app.get("/news/:id", async (req, res) => {
    try{
        const id = req.params.id;
        const [rows] = await db.query(
            "SELECT * FROM posts WHERE id = ?",
            [id]
        )
        if(rows.length == 0){
            return res.status(404).send("Khong tim thay bai viet")
        }

        res.render("news-detail", {post: rows[0]})
    }catch (error) {
        console.log(error)
        res.send("Loi khi xem chi tiet bai viet ")
    }
})

app.post("/news/:id/delete", requireLogin,async (req, res) => {
    try{
        const id = req.params.id
        await db.query(
            "DELETE FROM posts WHERE id = ?",
            [id]
        )
        res.redirect("/news")
    }catch(error) {
        console.log(error)
        res.send("Loi khi xoa bai viet ")
    }
})

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port }`)
})