import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@as-integrations/express5';
import { sequelize, models } from './database.js';
import { typeDefs, resolvers } from './service.js';

await sequelize.authenticate();
const app = express();
const server = new ApolloServer({ typeDefs, resolvers });
await server.start();
app.use(express.json({ limit: '4mb' }));
app.use('/graphql', expressMiddleware(server));
app.get('/attachments/:id', async (req, res) => {
  const row = await models.counseling_attachments.findByPk(req.params.id);
  if (!row) return res.sendStatus(404);
  res.attachment(row.file_name);
  res.type('application/octet-stream').send(Buffer.from(row.content_base64, 'base64'));
});
const listener = app.listen(Number(process.env.PORT || 4000), '127.0.0.1', () => console.log('SIMBK API: http://127.0.0.1:' + (process.env.PORT || 4000) + '/graphql'));
async function stop() { listener.close(); await server.stop(); await sequelize.close(); }
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
