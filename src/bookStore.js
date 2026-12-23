const createBookStore = () => {
  let books = [];

  return {
    all: () => books,
    find: (id) => books.find((book) => book.id === id),
    add: (book) => {
      books = [...books, book];
    },
    update: (id, changes) => {
      books = books.map((book) => (book.id === id ? { ...book, ...changes } : book));
    },
    remove: (id) => {
      books = books.filter((book) => book.id !== id);
    },
  };
};

module.exports = createBookStore;
