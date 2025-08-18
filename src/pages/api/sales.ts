import { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST')

  // Verify JWT
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Authorization required' })

  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Invalid token' })

  try {
    switch (req.method) {
      case 'GET':
        // Get sales for authenticated user
        const { data: sales, error: salesError } = await supabase
          .from('sales')
          .select('*')
          .eq('sales_rep_id', user.id)
          .order('created_at', { ascending: false })
        
        if (salesError) throw salesError
        return res.status(200).json(sales)

      case 'POST':
        // Close lead as sale
        const { lead_id, amount } = req.body
        const { data: sale, error: saleError } = await supabase
          .from('sales')
          .insert({
            lead_id,
            amount,
            is_verified: false,
            sales_rep_id: user.id
          })
          .select()
          .single()
        
        if (saleError) throw saleError
        return res.status(201).json(sale)

      default:
        res.setHeader('Allow', ['GET', 'POST'])
        return res.status(405).end(`Method ${req.method} Not Allowed`)
    }
  } catch (error) {
    console.error('Sales API error:', error)
    return res.status(500).json({ error: error.message })
  }
}
