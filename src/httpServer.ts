import express from "express";

const app = express();
const port = 8538;

app.get('/list', (req, res) => {
    res.send('Hello World!');
});

export function startHTTPServer(){
    app.listen(port, () => {
        console.log('Started HTTP server')
    });
}
