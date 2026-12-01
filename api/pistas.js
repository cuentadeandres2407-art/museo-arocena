export async function GET() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('[api/pistas] Missing Supabase environment variables');
    return Response.json(
      { ok: false, error: 'Configuración de base de datos incompleta.' },
      { status: 500 }
    );
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/pistas_gamificacion?select=jugador,puntos,pistas_descubiertas,created_at&order=puntos.desc,created_at.desc&limit=10`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[api/pistas] Supabase select failed:', res.status, errorText);
      return Response.json({ ok: false, error: 'Error al consultar ranking.' }, { status: 502 });
    }

    const ranking = await res.json();
    return Response.json({ ok: true, ranking });
  } catch (err) {
    console.error('[api/pistas] Unexpected GET error:', err);
    return Response.json({ ok: false, error: 'Error interno.' }, { status: 500 });
  }
}

export async function POST(request) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('[api/pistas] Missing Supabase environment variables');
    return Response.json(
      { ok: false, error: 'Configuración de base de datos incompleta.' },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    console.error('[api/pistas] Invalid JSON payload:', err);
    return Response.json({ ok: false, error: 'Solicitud inválida.' }, { status: 400 });
  }

  const jugador = String(body?.jugador ?? '').trim();
  const puntos = Math.min(10000, Math.max(0, Number.parseInt(body?.puntos ?? 50, 10) || 50));
  const pistas_descubiertas = Array.isArray(body?.pistas_descubiertas)
    ? body.pistas_descubiertas.map((p) => String(p).trim()).filter(Boolean).slice(0, 20)
    : ['Pista #3: Cáliz de Plata 1782'];
  const tiempo_segundos = Math.max(0, Number.parseInt(body?.tiempo_segundos ?? 60, 10) || 60);

  if (!jugador) {
    return Response.json(
      { ok: false, error: 'Ingresa tu alias o nombre de explorador.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/pistas_gamificacion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        jugador,
        puntos,
        pistas_descubiertas,
        tiempo_segundos,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[api/pistas] Supabase insert failed:', res.status, errorText);
      return Response.json(
        { ok: false, error: 'No se pudo guardar tu puntaje AR.' },
        { status: 502 }
      );
    }

    return Response.json(
      { ok: true, message: `¡+${puntos} XP guardados para ${jugador}!` },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/pistas] Unexpected POST error:', err);
    return Response.json({ ok: false, error: 'Error de conexión.' }, { status: 500 });
  }
}
