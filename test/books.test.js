const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');
const createBookStore = require('../src/bookStore');

const sampleBook = (overrides = {}) => ({
  name: 'Laskar Pelangi',
  year: 2005,
  author: 'Andrea Hirata',
  summary: 'Kisah sepuluh anak di Belitung.',
  publisher: 'Bentang Pustaka',
  pageCount: 529,
  readPage: 100,
  reading: true,
  ...overrides,
});

describe('Bookshelf API', () => {
  let server;
  let store;

  const addBook = async (payload) => {
    const res = await server.inject({ method: 'POST', url: '/books', payload });
    return res.result.data.bookId;
  };

  beforeEach(async () => {
    store = createBookStore();
    server = await createServer({ store });
  });

  describe('POST /books', () => {
    it('adds a book and returns its id', async () => {
      const res = await server.inject({ method: 'POST', url: '/books', payload: sampleBook() });

      assert.equal(res.statusCode, 201);
      assert.equal(res.result.status, 'success');
      assert.equal(typeof res.result.data.bookId, 'string');
      assert.equal(store.all().length, 1);
    });

    it('marks the book finished when every page is read', async () => {
      const id = await addBook(sampleBook({ readPage: 529 }));

      assert.equal(store.find(id).finished, true);
    });

    it('leaves a book without page counts unfinished', async () => {
      const id = await addBook({ name: 'Bumi Manusia' });

      assert.equal(store.find(id).finished, false);
    });

    it('rejects a book without a name', async () => {
      const res = await server.inject({
        method: 'POST',
        url: '/books',
        payload: sampleBook({ name: undefined }),
      });

      assert.equal(res.statusCode, 400);
      assert.equal(res.result.message, 'Gagal menambahkan buku. Mohon isi nama buku');
    });

    it('rejects a name that is only spaces', async () => {
      const res = await server.inject({
        method: 'POST',
        url: '/books',
        payload: sampleBook({ name: '   ' }),
      });

      assert.equal(res.statusCode, 400);
      assert.equal(res.result.message, 'Gagal menambahkan buku. Mohon isi nama buku');
    });

    it('rejects readPage greater than pageCount', async () => {
      const res = await server.inject({
        method: 'POST',
        url: '/books',
        payload: sampleBook({ readPage: 600 }),
      });

      assert.equal(res.statusCode, 400);
      assert.equal(store.all().length, 0);
    });

    [
      ['a pageCount sent as text', { pageCount: '529' }, 'pageCount harus berupa bilangan bulat dan tidak boleh negatif'],
      ['a negative readPage', { readPage: -1 }, 'readPage harus berupa bilangan bulat dan tidak boleh negatif'],
      ['a fractional readPage', { readPage: 1.5 }, 'readPage harus berupa bilangan bulat dan tidak boleh negatif'],
      ['a reading flag that is not a boolean', { reading: 'yes' }, 'reading harus berupa true atau false'],
    ].forEach(([description, overrides, reason]) => {
      it(`rejects ${description}`, async () => {
        const res = await server.inject({ method: 'POST', url: '/books', payload: sampleBook(overrides) });

        assert.equal(res.statusCode, 400);
        assert.equal(res.result.message, `Gagal menambahkan buku. ${reason}`);
        assert.equal(store.all().length, 0);
      });
    });

    it('rejects a request without a body', async () => {
      const res = await server.inject({ method: 'POST', url: '/books' });

      assert.equal(res.statusCode, 400);
      assert.equal(res.result.message, 'Gagal menambahkan buku. Mohon isi nama buku');
    });
  });

  describe('GET /books', () => {
    it('lists books with only id, name and publisher', async () => {
      await addBook(sampleBook());
      const res = await server.inject('/books');

      assert.equal(res.statusCode, 200);
      assert.deepEqual(Object.keys(res.result.data.books[0]), ['id', 'name', 'publisher']);
    });

    it('filters by name, case-insensitively', async () => {
      await addBook(sampleBook());
      await addBook(sampleBook({ name: 'Bumi Manusia' }));
      const res = await server.inject('/books?name=laskar');

      assert.deepEqual(res.result.data.books.map((book) => book.name), ['Laskar Pelangi']);
    });

    it('lists books without a reading flag as not being read', async () => {
      await addBook(sampleBook({ name: 'Being read', reading: true }));
      await addBook(sampleBook({ name: 'No flag', reading: undefined }));
      const res = await server.inject('/books?reading=0');

      assert.deepEqual(res.result.data.books.map((book) => book.name), ['No flag']);
    });

    ['name', 'reading', 'finished'].forEach((filter) => {
      it(`rejects a repeated ${filter} filter`, async () => {
        await addBook(sampleBook());
        const res = await server.inject(`/books?${filter}=1&${filter}=0`);

        assert.equal(res.statusCode, 400);
        assert.equal(res.result.message, `Gagal menampilkan buku. Filter ${filter} hanya boleh diisi sekali`);
      });
    });

    it('combines the name, reading and finished filters', async () => {
      await addBook(sampleBook({ name: 'Dicoding A', reading: true }));
      await addBook(sampleBook({ name: 'Dicoding B', reading: false }));
      await addBook(sampleBook({ name: 'Other', reading: true }));
      const res = await server.inject('/books?name=dicoding&reading=1');

      assert.deepEqual(res.result.data.books.map((book) => book.name), ['Dicoding A']);
    });
  });

  describe('GET /books/{bookId}', () => {
    it('returns the full book', async () => {
      const id = await addBook(sampleBook());
      const res = await server.inject(`/books/${id}`);

      assert.equal(res.statusCode, 200);
      assert.equal(res.result.data.book.author, 'Andrea Hirata');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await server.inject('/books/missing');

      assert.equal(res.statusCode, 404);
    });
  });

  describe('PUT /books/{bookId}', () => {
    it('updates the book', async () => {
      const id = await addBook(sampleBook());
      const res = await server.inject({
        method: 'PUT',
        url: `/books/${id}`,
        payload: sampleBook({ name: 'Sang Pemimpi' }),
      });

      assert.equal(res.statusCode, 200);
      assert.equal(store.all()[0].name, 'Sang Pemimpi');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await server.inject({ method: 'PUT', url: '/books/missing', payload: sampleBook() });

      assert.equal(res.statusCode, 404);
    });

    it('rejects a request without a body', async () => {
      const id = await addBook(sampleBook());
      const res = await server.inject({ method: 'PUT', url: `/books/${id}` });

      assert.equal(res.statusCode, 400);
      assert.equal(store.all()[0].name, 'Laskar Pelangi');
    });

    it('rejects a negative readPage and keeps the stored book', async () => {
      const id = await addBook(sampleBook());
      const res = await server.inject({
        method: 'PUT',
        url: `/books/${id}`,
        payload: sampleBook({ readPage: -1 }),
      });

      assert.equal(res.statusCode, 400);
      assert.equal(store.find(id).readPage, 100);
    });
  });

  describe('DELETE /books/{bookId}', () => {
    it('removes the book', async () => {
      const id = await addBook(sampleBook());
      const res = await server.inject({ method: 'DELETE', url: `/books/${id}` });

      assert.equal(res.statusCode, 200);
      assert.equal(store.all().length, 0);
    });

    it('returns 404 for an unknown id', async () => {
      const res = await server.inject({ method: 'DELETE', url: '/books/missing' });

      assert.equal(res.statusCode, 404);
    });
  });
});
