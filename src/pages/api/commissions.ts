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
        // Get commissions with related sales data
        const { data: commissions, error: commError } = await supabase
          .from('commissions')
          .select('*, sales(*)')
          .eq('sales_rep_id', user.id)
          .order('calculated_at', { ascending: false })
        
        if (commError) throw commError
        return res.status(200).json(commissions)

      case 'POST':
        // Verify sale and create commission (10%)
        const { sale_id } = req.body
        
        // Get sale amount
        const { data: sale, error: saleError } = await supabase
          .from('sales')
          .select('amount')
          .eq('id', sale_id)
          .single()
        
        if (saleError) throw saleError
        
        // Calculate 10% commission
        const commissionAmount = sale.amount * 0.1
        
        // Create transaction
        const { error: transError } = await supabase.rpc('create_commission_transaction', {
          sale_id,
          amount: commissionAmount,
          rep_id: user.id
        })
        
        if (transError) throw transError
        return res.status(201).json({ success: true })

      default:
        res.setHeader('Allow', ['GET', 'POST'])
        return res.status(405).end(`Method ${req.method} Not Allowed`)
    }
  } catch (error) {
    console.error('Commissions API error:', error)
    return res.status(500).json({ error: error.message })
  }
}
