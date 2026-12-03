import {z, ZodError} from "zod";
import {NextFunction, Request, Response} from "express";

import {StatusCodes} from 'http-status-codes';

/**
 * Validates req.query against the schema. The parsed (coerced, with defaults) output is stored in res.locals.query,
 * since req.query is a read-only getter in Express 5.
 */
export function validateRequestQuery(schema: z.ZodObject<any, any>){
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            res.locals.query = schema.parse(req.query); //not best practice, change later
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const errorMessages = error.issues.map((issue) => ({
                    message: `${issue.path.join('.')} is ${issue.message}`,
                }))
                res.status(StatusCodes.BAD_REQUEST).json({ error: 'Invalid data', details: errorMessages });
            } else {
                res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: 'Internal Server Error' });
            }
        }
    };
}
