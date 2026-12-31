const { nanoid } = require('nanoid');

const fail = (h, code, message) => h.response({ status: 'fail', message }).code(code);

const isMissing = (value) => value === undefined || value === null;
const isPageNumber = (value) => Number.isInteger(value) && value >= 0;

const validateBook = (payload, action) => {
  const {
    name, pageCount, readPage, reading,
  } = payload;
  if (typeof name !== 'string' || !name.trim()) {
    return `Gagal ${action} buku. Mohon isi nama buku`;
  }
  const invalidPage = ['pageCount', 'readPage']
    .find((field) => !isMissing(payload[field]) && !isPageNumber(payload[field]));
  if (invalidPage) {
    return `Gagal ${action} buku. ${invalidPage} harus berupa bilangan bulat dan tidak boleh negatif`;
  }
  if (!isMissing(reading) && typeof reading !== 'boolean') {
    return `Gagal ${action} buku. reading harus berupa true atau false`;
  }
  if (readPage > pageCount) {
    return `Gagal ${action} buku. readPage tidak boleh lebih besar dari pageCount`;
  }
  return null;
};

// Hapi parses a query parameter given more than once into an array.
const findRepeatedFilter = (filters) => (
  Object.keys(filters).find((key) => Array.isArray(filters[key]))
);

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
  finished: Number.isInteger(pageCount) && pageCount === readPage,
});

const createHandlers = (store) => {
  const addBookHandler = (request, h) => {
    const payload = request.payload || {};
    const error = validateBook(payload, 'menambahkan');
    if (error) {
      return fail(h, 400, error);
    }

    const id = nanoid(16);
    const insertedAt = new Date().toISOString();
    store.add({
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

  const getAllBooksHandler = (request, h) => {
    const { name, reading, finished } = request.query;
    const repeated = findRepeatedFilter({ name, reading, finished });
    if (repeated) {
      return fail(h, 400, `Gagal menampilkan buku. Filter ${repeated} hanya boleh diisi sekali`);
    }

    let filteredBooks = store.all();

    if (name) {
      const keyword = name.toLowerCase();
      filteredBooks = filteredBooks.filter((book) => book.name.toLowerCase().includes(keyword));
    }

    if (reading) {
      filteredBooks = filteredBooks.filter(
        (book) => Number(Boolean(book.reading)) === Number(reading),
      );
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
    const book = store.find(request.params.bookId);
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

    const { bookId } = request.params;
    if (!store.find(bookId)) {
      return fail(h, 404, 'Gagal memperbarui buku. Id tidak ditemukan');
    }

    store.update(bookId, {
      ...pickBookFields(payload),
      updatedAt: new Date().toISOString(),
    });

    return { status: 'success', message: 'Buku berhasil diperbarui' };
  };

  const deleteBookByIdHandler = (request, h) => {
    const { bookId } = request.params;
    if (!store.find(bookId)) {
      return fail(h, 404, 'Buku gagal dihapus. Id tidak ditemukan');
    }

    store.remove(bookId);
    return { status: 'success', message: 'Buku berhasil dihapus' };
  };

  return {
    addBookHandler,
    getAllBooksHandler,
    getBookByIdHandler,
    editBookByIdHandler,
    deleteBookByIdHandler,
  };
};

module.exports = createHandlers;
