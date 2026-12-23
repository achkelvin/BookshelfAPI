const Hapi = require('@hapi/hapi');
const createBookStore = require('./bookStore');
const createHandlers = require('./handler');
const createRoutes = require('./routes');

const createServer = async ({ store = createBookStore() } = {}) => {
  const server = Hapi.server({
    port: process.env.PORT || 9000,
    host: process.env.HOST || 'localhost',
    routes: {
      cors: {
        origin: ['*'],
      },
    },
  });

  server.route(createRoutes(createHandlers(store)));
  await server.initialize();

  return server;
};

const start = async () => {
  const server = await createServer();
  await server.start();
  console.log(`Server berjalan pada ${server.info.uri}`);
};

if (require.main === module) {
  start();
}

module.exports = { createServer };
