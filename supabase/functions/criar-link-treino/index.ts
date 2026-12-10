import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface TreinoPayload {
  treino: any
  criadoEm: number
  expiraEm: number
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    const { treino, criadoEm, expiraEm }: TreinoPayload = await req.json()

    if (!treino) {
      return new Response(JSON.stringify({ error: 'Treino não fornecido' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Inserir na tabela de links públicos (precisa existir)
    const { data, error } = await supabase
      .from('links_publicos_treino')
      .insert({
        treino: treino,
        criado_em: new Date(criadoEm).toISOString(),
        expira_em: new Date(expiraEm).toISOString(),
        ativo: true
      })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao inserir link público:', error)
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const link = `${Deno.env.get('SITE_URL') || 'https://reis-personal.vercel.app'}/treino-publico.html?id=${data.id}`

    return new Response(JSON.stringify({ link, id: data.id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (e) {
    console.error('Erro:', e)
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})