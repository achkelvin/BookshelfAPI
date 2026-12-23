# Bookshelf API

A small REST API for managing a personal bookshelf, built with [Hapi](https://hapi.dev/).
Books are kept in memory by default, or saved to a JSON file if you set `BOOKS_FILE`.

## Getting started

```bash
npm install
npm run start       # http://localhost:9000
npm run start-dev   # restart on file changes (nodemon)
```

### Environment variables

| Variable     | Default     | Description                                      |
| ------------ | ----------- | ------------------------------------------------ |
| `PORT`       | `9000`      | Port to listen on                                |
| `HOST`       | `localhost` | Host to bind to                                  |
| `BOOKS_FILE` | not set     | JSON file to save books in; in memory if not set |

### Keeping books between restarts

```bash
BOOKS_FILE=data/books.json npm run start
```

The file and its folder are created with the first book, and `data/` is ignored by git.
If the file does not hold a JSON array, the server refuses to start and leaves it untouched.
Run only one server per file, because each one keeps its own copy in memory.

## Scripts

| Script          | Description                                 |
| --------------- | ------------------------------------------- |
| `npm run start` | Start the server                            |
| `npm run lint`  | Lint `src/` and `test/` with ESLint (Airbnb) |
| `npm test`      | Run the integration tests with `node:test`  |

## Endpoints

| Method   | Path              | Description                 |
| -------- | ----------------- | --------------------------- |
| `POST`   | `/books`          | Add a book                  |
| `GET`    | `/books`          | List books (id, name, publisher) |
| `GET`    | `/books/{bookId}` | Get one book in full        |
| `PUT`    | `/books/{bookId}` | Update a book               |
| `DELETE` | `/books/{bookId}` | Delete a book               |

### Book payload

```json
{
  "name": "Clean Code",
  "year": 2008,
  "author": "Robert C. Martin",
  "summary": "A handbook of agile software craftsmanship",
  "publisher": "Prentice Hall",
  "pageCount": 464,
  "readPage": 120,
  "reading": true
}
```

`name` is required and `readPage` may not exceed `pageCount`; otherwise the API
responds with `400`. `finished` is derived as `pageCount === readPage`.

### Query filters for `GET /books`

Filters can be combined.

- `name` — case-insensitive substring match on the book name
- `reading` — `1` for books being read, `0` for the rest
- `finished` — `1` for finished books, `0` for unfinished ones

## Testing

```bash
npm test
```

The tests boot the server with `server.inject()`, so no port is opened. Storage tests write to a
temporary folder.
CI runs lint and tests on Node 18, 20 and 22 for every push to `master` and every pull request.
