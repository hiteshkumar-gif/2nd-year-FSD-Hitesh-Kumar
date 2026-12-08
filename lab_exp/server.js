const express = require("express");
const fs = require("fs");

const FILE = "./data/books.json";
const FIELDS = ["title", "author", "category"];
const app = express();
app.use(express.json());

let books = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : [];
let nextId = Math.max(0, ...books.map((b) => b.id)) + 1;
const save = () => fs.writeFileSync(FILE, JSON.stringify(books, null, 2));

// valid if every field is a non-empty string (partial: missing fields allowed)
const valid = (b, partial) =>
  FIELDS.every((f) => (partial && b[f] === undefined) || (typeof b[f] === "string" && b[f].trim()));
const pick = (b) =>
  Object.fromEntries(FIELDS.filter((f) => b[f] !== undefined).map((f) => [f, b[f].trim()]));

app.get("/api/books", (req, res) => {
  const { title = "", author = "", category = "" } = req.query;
  const has = (v, t) => v.toLowerCase().includes(String(t).toLowerCase());
  res.json(books.filter((b) => has(b.title, title) && has(b.author, author) && has(b.category, category)));
});

app.post("/api/books", (req, res) => {
  if (!valid(req.body)) return res.status(400).json({ error: "title, author and category are required" });
  const book = { id: nextId++, ...pick(req.body) };
  books.push(book);
  save();
  res.status(201).json(book);
});

const update = (partial) => (req, res) => {
  if (!valid(req.body, partial)) return res.status(400).json({ error: "Invalid book data" });
  Object.assign(req.book, pick(req.body));
  save();
  res.json(req.book);
};

app.route("/api/books/:id")
  .all((req, res, next) =>
    (req.book = books.find((b) => b.id === +req.params.id)) ? next() : res.status(404).json({ error: "Book not found" }))
  .get((req, res) => res.json(req.book))
  .put(update(false))
  .patch(update(true))
  .delete((req, res) => {
    books = books.filter((b) => b !== req.book);
    save();
    res.json({ message: "Book deleted", book: req.book });
  });

app.get("/api/categories", (req, res) => res.json([...new Set(books.map((b) => b.category))].sort()));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Library API running at http://localhost:${PORT}`));