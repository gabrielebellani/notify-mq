import express from 'express';
import { TESTVALUE } from '@/utils';

const app = express();
const port = 3000;

console.log(TESTVALUE);

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.listen(port, () => {
  return console.log(`Express is listening at http://localhost:${port}`);
});
