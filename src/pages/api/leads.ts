import { NextApiRequest, NextApiResponse } from 'next'
import { supabase } from '../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE')

  // Verify JWT from Authorization header
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    return res.status(401).json({ error: 'Authorization required' })
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return res.status(401).json({ error: 'Invalid token' })
  }

  try {
    switch (req.method) {
      case 'GET':
        // Get leads for authenticated user
        const { data: leads, error: getError } = await supabase
          .from('leads')
          .select('*')
          .eq('assigned_to', user.id)
          .order('created_at', { ascending: false })
        
        if (getError) throw getError
        return res.status(200).json(leads)

      case 'POST':
        // Create new lead
        const { data: newLead, error: createError } = await supabase
          .from('leads')
          .insert({
            ...req.body,
            assigned_to: user.id,
            created_at: new Date().toISOString()
          })
          .select()
          .single()
        
        if (createError) throw createError
        return res.status(201).json(newLead)

      case 'PUT':
        // Update lead status
        const { id, status } = req.body
        const { error: updateError } = await supabase
          .from('leads')
          .update({ status })
          .eq('id', id)
          .eq('assigned_to', user.id)
        
        if (updateError) throw updateError
        return res.status(200).json({ success: true })

      default:
        res.setHeader('Allow', ['GET', 'POST', 'PUT'])
        return res.status(405).end(`Method ${req.method} Not Allowed`)
    }
  } catch (error) {
    console.error('Leads API error:', error)
    return res.status(500).json({ error: error.message })
  }
}
