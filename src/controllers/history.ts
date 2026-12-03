import { Request, Response } from 'express';

export function getList(req: Request, res: Response){
    res.send('Hello World!');
}