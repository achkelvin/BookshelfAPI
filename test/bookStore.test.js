const {
  describe, it, beforeEach, afterEach,
} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const createBookStore = require('../src/bookStore');
const { createServer } = require('../src/server');

describe('Book store with a data file', () => {
  let dir;
  let file;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bookshelf-'));
    file = path.join(dir, 'data', 'books.json');
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('starts empty when the file does not exist yet', () => {
    assert.deepEqual(createBookStore({ file }).all(), []);
  });

  it('keeps added books after a restart', () => {
    createBookStore({ file }).add({ id: 'a', name: 'Bumi Manusia' });

    assert.deepEqual(createBookStore({ file }).all(), [{ id: 'a', name: 'Bumi Manusia' }]);
  });

  it('keeps updates after a restart', () => {
    const store = createBookStore({ file });
    store.add({ id: 'a', name: 'Bumi Manusia', year: 1980 });
    store.update('a', { name: 'Anak Semua Bangsa' });

    assert.deepEqual(createBookStore({ file }).find('a'), {
      id: 'a', name: 'Anak Semua Bangsa', year: 1980,
    });
  });

  it('keeps removals after a restart', () => {
    const store = createBookStore({ file });
    store.add({ id: 'a' });
    store.add({ id: 'b' });
    store.remove('a');

    assert.deepEqual(createBookStore({ file }).all(), [{ id: 'b' }]);
  });

  it('leaves no temporary files behind', () => {
    createBookStore({ file }).add({ id: 'a' });

    assert.deepEqual(fs.readdirSync(path.dirname(file)), ['books.json']);
  });

  ['{ broken', '{"id":"a"}'].forEach((content) => {
    it(`refuses to start from unusable data and leaves it alone: ${content}`, () => {
      fs.mkdirSync(path.dirname(file));
      fs.writeFileSync(file, content);

      assert.throws(() => createBookStore({ file }), /books\.json.*JSON array/);
      assert.equal(fs.readFileSync(file, 'utf8'), content);
    });
  });

  it('does not keep a book in memory when saving it fails', () => {
    const store = createBookStore({ file });
    fs.mkdirSync(file, { recursive: true }); // a directory in the way makes the save fail

    assert.throws(() => store.add({ id: 'a' }));
    assert.deepEqual(store.all(), []);
  });

  it('serves books added before a restart over HTTP', async () => {
    const first = await createServer({ store: createBookStore({ file }) });
    const added = await first.inject({ method: 'POST', url: '/books', payload: { name: 'Laskar Pelangi' } });
    const second = await createServer({ store: createBookStore({ file }) });
    const res = await second.inject(`/books/${added.result.data.bookId}`);

    assert.equal(res.statusCode, 200);
    assert.equal(res.result.data.book.name, 'Laskar Pelangi');
  });
});
