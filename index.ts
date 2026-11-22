import express from 'express';

const app = express();
const port = 8538;

app.get('/list', (req, res) => {
  res.send('Hello World!');
});

app.listen(port);
