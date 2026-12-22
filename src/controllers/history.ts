import type { Request, Response } from 'express';

import { getList } from '@/services/history';

export async function getHistoryList(_req: Request, res: Response) {
  const [rows] = await getList({
    ...res.locals.query,
    service: res.locals.service,
  });
  res.json(rows);
}
