import { NextApiRequest, NextApiResponse } from 'next';
import db from '@/lib/db';
import Lead from '@/models/Lead';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  await db;

  try {
    switch (req.method) {
      case 'GET':
        const leads = await Lead.find().populate('employeeId');
        return res.status(200).json(leads);

      case 'POST':
        const newLead = await Lead.create(req.body);
        return res.status(201).json(newLead);

      case 'PUT':
        const updatedLead = await Lead.findByIdAndUpdate(
          req.query.id,
          req.body,
          { new: true }
        );
        return res.status(200).json(updatedLead);

      case 'DELETE':
        await Lead.findByIdAndDelete(req.query.id);
        return res.status(204).end();

      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT', 'DELETE']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
