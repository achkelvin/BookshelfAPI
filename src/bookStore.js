const { loadBooks, saveBooks } = require('./storage');

// Books live in memory only, unless a file is given to load from and save to.
const createBookStore = ({ file } = {}) => {
  let books = file ? loadBooks(file) : [];

  const commit = (nextBooks) => {
    if (file) {
      saveBooks(file, nextBooks);
    }
    books = nextBooks;
  };

  return {
    all: () => books,
    find: (id) => books.find((book) => book.id === id),
    add: (book) => commit([...books, book]),
    update: (id, changes) => commit(
      books.map((book) => (book.id === id ? { ...book, ...changes } : book)),
    ),
    remove: (id) => commit(books.filter((book) => book.id !== id)),
  };
};

module.exports = createBookStore;
