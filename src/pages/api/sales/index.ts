import { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '@/lib/supabase';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('sales')
        .select('*');
      
      if (error) throw error;
      return res.status(200).json(data);
    }
    
    if (req.method === 'POST') {
      const { data, error } = await supabase
        .from('sales')
        .insert(req.body);
        
      if (error) throw error;
      return res.status(201).json(data);
    }
    
    return res.status(405).end();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
