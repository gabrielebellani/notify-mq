import express from "express";
import {authenticateService} from "@/utils/m2m";
import {validateRequestQuery} from "@/middlewares/validation";
import {getListSchema} from "@/controllers/schemas/history.schema";
import {getHistoryList} from "@/controllers/history";

const app = express();
const port = 8538;

app.use('/history/list',
    (req, res, next) => {
        const service = authenticateService(req.headers.authorization ?? '')

        if (!service) {
            return res.status(401).send('Unauthorized exception.');
        }

        res.locals.service = service //not best practice, change later
        next()
    }
)

app.get('/history/list', validateRequestQuery(getListSchema), getHistoryList)

export function startHTTPServer() {
    app.listen(port, () => {
        console.log('Started HTTP server')
    });
}
