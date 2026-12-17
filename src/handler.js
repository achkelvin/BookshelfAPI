const { nanoid } = require('nanoid');
const books = require('./books');

const fail = (h, code, message) => h.response({ status: 'fail', message }).code(code);

const validateBook = ({ name, pageCount, readPage }, action) => {
  if (!name || typeof name !== 'string') {
    return `Gagal ${action} buku. Mohon isi nama buku`;
  }
  if (readPage > pageCount) {
    return `Gagal ${action} buku. readPage tidak boleh lebih besar dari pageCount`;
  }
  return null;
};

const pickBookFields = ({
  name, year, author, summary, publisher, pageCount, readPage, reading,
}) => ({
  name,
  year,
  author,
  summary,
  publisher,
  pageCount,
  readPage,
  reading,
  finished: pageCount === readPage,
});

const addBookHandler = (request, h) => {
  const payload = request.payload || {};
  const error = validateBook(payload, 'menambahkan');
  if (error) {
    return fail(h, 400, error);
  }

  const id = nanoid(16);
  const insertedAt = new Date().toISOString();
  books.push({
    ...pickBookFields(payload),
    id,
    insertedAt,
    updatedAt: insertedAt,
  });

  return h.response({
    status: 'success',
    message: 'Buku berhasil ditambahkan',
    data: { bookId: id },
  }).code(201);
};

const getAllBooksHandler = (request) => {
  const { name, reading, finished } = request.query;
  let filteredBooks = books;

  if (name) {
    const keyword = name.toLowerCase();
    filteredBooks = filteredBooks.filter((book) => book.name.toLowerCase().includes(keyword));
  }

  if (reading) {
    filteredBooks = filteredBooks.filter((book) => Number(book.reading) === Number(reading));
  }

  if (finished) {
    filteredBooks = filteredBooks.filter((book) => Number(book.finished) === Number(finished));
  }

  return {
    status: 'success',
    data: {
      books: filteredBooks.map(({ id, name: bookName, publisher }) => ({
        id,
        name: bookName,
        publisher,
      })),
    },
  };
};

const getBookByIdHandler = (request, h) => {
  const book = books.find(({ id }) => id === request.params.bookId);
  if (!book) {
    return fail(h, 404, 'Buku tidak ditemukan');
  }

  return { status: 'success', data: { book } };
};

const editBookByIdHandler = (request, h) => {
  const payload = request.payload || {};
  const error = validateBook(payload, 'memperbarui');
  if (error) {
    return fail(h, 400, error);
  }

  const index = books.findIndex(({ id }) => id === request.params.bookId);
  if (index === -1) {
    return fail(h, 404, 'Gagal memperbarui buku. Id tidak ditemukan');
  }

  books[index] = {
    ...books[index],
    ...pickBookFields(payload),
    updatedAt: new Date().toISOString(),
  };

  return { status: 'success', message: 'Buku berhasil diperbarui' };
};

const deleteBookByIdHandler = (request, h) => {
  const index = books.findIndex(({ id }) => id === request.params.bookId);
  if (index === -1) {
    return fail(h, 404, 'Buku gagal dihapus. Id tidak ditemukan');
  }

  books.splice(index, 1);
  return { status: 'success', message: 'Buku berhasil dihapus' };
};

module.exports = {
  addBookHandler,
  getAllBooksHandler,
  getBookByIdHandler,
  editBookByIdHandler,
  deleteBookByIdHandler,
};
