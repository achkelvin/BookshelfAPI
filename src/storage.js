const fs = require('node:fs');
const path = require('node:path');

const parseBooks = (content, file) => {
  let books;
  try {
    books = JSON.parse(content);
  } catch {
    books = null;
  }
  if (!Array.isArray(books)) {
    throw new Error(`${file} must contain a JSON array of books. Fix or move the file, then start again.`);
  }
  return books;
};

const loadBooks = (file) => {
  if (!fs.existsSync(file)) {
    return [];
  }
  return parseBooks(fs.readFileSync(file, 'utf8'), file);
};

// Write to a temporary file first, so a crash mid-write cannot truncate the real one.
const saveBooks = (file, books) => {
  const temporaryFile = `${file}.tmp`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(temporaryFile, `${JSON.stringify(books, null, 2)}\n`);
  fs.renameSync(temporaryFile, file);
};

module.exports = { loadBooks, saveBooks };
