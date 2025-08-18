import { NextApiRequest, NextApiResponse } from 'next'
import { supabaseAdmin } from '@/lib/supabaseServer'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  console.log('API /api/users called', req.method, req.body)
  switch (req.method) {
    case 'GET': {
      // List app users from public.users
      const { data: users, error } = await supabaseAdmin.from('users').select('*')
      if (error) {
        console.error('Supabase GET error:', error)
        return res.status(500).json({ error: error.message })
      }
      return res.status(200).json(users)
    }
    case 'POST': {
      const { email, password, role, full_name, phone, status } = req.body || {}
      if (!email || !password || !role) {
        console.error('Missing required fields', req.body)
        return res.status(400).json({ error: 'Missing required fields: email, password, role' })
      }

      // 1) Create the auth user using Admin API (server-side only)
      const { data: createdAuthUser, error: adminErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, role },
      })
      if (adminErr) {
        console.error('Auth admin createUser error:', adminErr)
        return res.status(500).json({ error: adminErr.message })
      }

      // 2) Insert into public.users without storing the password
      const { data: inserted, error: insertError } = await supabaseAdmin
        .from('users')
        .insert([
          { email, full_name: full_name ?? null, role, status: status ?? 'active', phone: phone ?? null },
        ])
        .select('*')
      if (insertError) {
        console.error('public.users insert error:', insertError)
        return res.status(500).json({ error: insertError.message })
      }
      return res.status(201).json({ authUser: createdAuthUser, user: inserted?.[0] })
    }
    default:
      return res.status(405).end()
  }
}

