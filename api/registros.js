export async function POST(request) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('[api/registros] Missing Supabase environment variables');
    return Response.json(
      { ok: false, error: 'Configuración de base de datos incompleta en el servidor.' },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (err) {
    console.error('[api/registros] Invalid JSON payload:', err);
    return Response.json(
      { ok: false, error: 'Formato de solicitud inválido.' },
      { status: 400 }
    );
  }

  const nombre = String(body?.nombre ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();
  const evento = String(body?.evento ?? '').trim();
  const fecha = String(body?.fecha ?? new Date().toISOString().slice(0, 10)).trim();
  const instagram = String(body?.instagram ?? '').trim() || null;
  const universidad = String(body?.universidad ?? '').trim() || null;
  const telefono = String(body?.telefono ?? '').trim() || null;
  const boletos = Math.min(10, Math.max(1, Number.parseInt(body?.boletos ?? 1, 10) || 1));

  if (!nombre || nombre.length < 2) {
    return Response.json(
      { ok: false, error: 'Por favor ingresa tu nombre completo.' },
      { status: 400 }
    );
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { ok: false, error: 'Por favor ingresa un correo electrónico válido.' },
      { status: 400 }
    );
  }
  if (!evento) {
    return Response.json(
      { ok: false, error: 'Selecciona el evento al que deseas asistir.' },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/eventos_registros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        nombre,
        email,
        evento,
        fecha,
        boletos,
        instagram,
        universidad,
        telefono,
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('[api/registros] Supabase insert failed:', res.status, errorText);
      return Response.json(
        { ok: false, error: 'No se pudo guardar tu registro. Intenta de nuevo.' },
        { status: 502 }
      );
    }

    return Response.json(
      {
        ok: true,
        message: `¡Registro confirmado para ${evento}!`,
        registro: { nombre, evento, boletos },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/registros] Unexpected error:', err);
    return Response.json(
      { ok: false, error: 'Error de conexión con la base de datos.' },
      { status: 500 }
    );
  }
}
