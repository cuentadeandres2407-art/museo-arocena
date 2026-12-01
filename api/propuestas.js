export async function POST(request) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('[api/propuestas] Missing Supabase environment variables');
    return Response.json(
      { ok: false, error: 'Configuración de base de datos incompleta en el servidor.' },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    console.error('[api/propuestas] Invalid JSON payload:', err);
    return Response.json(
      { ok: false, error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }

  const colectivo_artista = String(body?.colectivo_artista ?? '').trim();
  const contacto_social = String(body?.contacto_social ?? '').trim();
  const tipo_actividad = String(body?.tipo_actividad ?? '').trim();
  const resumen = String(body?.resumen ?? '').trim();

  if (!colectivo_artista || !contacto_social || !tipo_actividad || !resumen) {
    return Response.json(
      { ok: false, error: 'Por favor completa todos los campos de tu propuesta.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/propuestas_comunidad`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        colectivo_artista,
        contacto_social,
        tipo_actividad,
        resumen,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[api/propuestas] Supabase insert failed:', res.status, errorText);
      return Response.json(
        { ok: false, error: 'No se pudo enviar tu propuesta. Intenta de nuevo.' },
        { status: 502 }
      );
    }

    return Response.json(
      {
        ok: true,
        message: '¡Propuesta recibida! El equipo de curaduría joven te contactará pronto.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/propuestas] Unexpected error:', err);
    return Response.json(
      { ok: false, error: 'Error de conexión con la base de datos.' },
      { status: 500 }
    );
  }
}
