import {z} from "zod"

export const getListSchema = z.object({
    target_id: z.string().optional(),

    read: z.stringbool().optional(),
    read_after: z.coerce.date().optional(),
    read_before: z.coerce.date().optional(),

    types: z.string().optional(),

    created_at: z.coerce.date().optional(),
    created_at_after: z.coerce.date().optional(),
    created_at_before: z.coerce.date().optional(),

    sort_by: z.string().optional().default('created_at'),
    sort_order: z.enum(['asc', 'desc']).default('desc'),

    //pagination
    limit: z.coerce.number().int().min(1).max(1000).default(50),
    page: z.coerce.number().int().min(1).default(1)
})