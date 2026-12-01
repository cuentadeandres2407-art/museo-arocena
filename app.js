(function () {
  const loadedPartials = {};
  let pendingRsvpButton = null;
  let currentXp = 420;

  function showToast(message, icon = 'check_circle') {
    const toast = document.getElementById('globalToast');
    const toastMsg = document.getElementById('globalToastMsg');
    const toastIcon = document.getElementById('globalToastIcon');
    if (!toast || !toastMsg) return;

    toastMsg.textContent = message;
    if (toastIcon) toastIcon.textContent = icon;
    toast.classList.remove('opacity-0', 'translate-y-2');
    toast.classList.add('opacity-100', 'translate-y-0');

    clearTimeout(window.__arocenaToastTimer);
    window.__arocenaToastTimer = setTimeout(() => {
      toast.classList.remove('opacity-100', 'translate-y-0');
      toast.classList.add('opacity-0', 'translate-y-2');
    }, 3200);
  }
  window.showToast = showToast;

  async function ensurePartialLoaded(name, containerId) {
    if (loadedPartials[name]) return;
    const container = document.getElementById(containerId);
    if (!container) return;

    try {
      const res = await fetch(`/partials/${name}.html`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      container.innerHTML = await res.text();
      loadedPartials[name] = true;

      if (name === 'eventos') initEventosView();
      if (name === 'pistas') initPistasView();
    } catch (err) {
      console.error(`Error loading partial ${name}:`, err);
      container.innerHTML =
        '<div class="p-6 text-center text-on-surface-variant">No se pudo cargar esta sección. Recarga la página.</div>';
    }
  }

  async function switchTab(path, options = {}) {
    if (path === 'tickets-visita') {
      openEventModal(options.eventName || 'Noche Neón: Barroco Beats');
      return;
    }
    if (path === 'perfil-cultural') {
      await switchTab('pistas-ar');
      return;
    }

    const viewMap = {
      descubre: 'view-descubre',
      'eventos-noches': 'view-eventos-noches',
      'pistas-ar': 'view-pistas-ar',
    };
    const targetId = viewMap[path];
    if (!targetId) return;

    if (path === 'eventos-noches') {
      await ensurePartialLoaded('eventos', 'eventos-mount');
    } else if (path === 'pistas-ar') {
      await ensurePartialLoaded('pistas', 'pistas-mount');
    }

    document.querySelectorAll('.view-pane').forEach((pane) => {
      pane.classList.add('hidden');
    });
    const targetPane = document.getElementById(targetId);
    if (targetPane) {
      targetPane.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.querySelectorAll('#bottom-nav [data-path]').forEach((link) => {
      const linkPath = link.getAttribute('data-path');
      if (linkPath === path) {
        link.setAttribute('aria-current', 'page');
        link.className =
          'flex flex-col items-center justify-center min-w-[44px] min-h-[44px] flex-1 py-1 transition-colors text-primary font-bold cursor-pointer';
      } else {
        link.removeAttribute('aria-current');
        link.className =
          'flex flex-col items-center justify-center min-w-[44px] min-h-[44px] flex-1 py-1 text-on-surface-variant transition-colors hover:text-on-surface cursor-pointer';
      }
    });

    if (path === 'eventos-noches' && options.category) {
      const pill = document.querySelector(
        `#view-eventos-noches .cat-pill[data-cat="${options.category}"]`
      );
      if (pill) selectCategory(pill, options.category);
    }
  }
  window.switchTab = switchTab;

  // --- Event Registration Modal (Connected to /api/registros -> Supabase) ---
  function openEventModal(eventName, triggerBtn = null) {
    pendingRsvpButton = triggerBtn;
    const modal = document.getElementById('eventRegistrationModal');
    const select = document.getElementById('reg-evento');
    const statusBox = document.getElementById('reg-status');
    const form = document.getElementById('eventRegistrationForm');
    if (!modal || !select) return;

    if (statusBox) {
      statusBox.classList.add('hidden');
      statusBox.textContent = '';
    }
    if (form) {
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML =
          '<span class="material-symbols-outlined text-sm">confirmation_number</span><span>Confirmar Registro</span>';
      }
    }

    if (eventName) {
      let matched = false;
      for (const opt of select.options) {
        if (opt.value.toLowerCase() === eventName.toLowerCase()) {
          select.value = opt.value;
          matched = true;
          break;
        }
      }
      if (!matched) {
        const extra = document.createElement('option');
        extra.value = eventName;
        extra.textContent = eventName;
        select.appendChild(extra);
        select.value = eventName;
      }
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
  }
  window.openEventModal = openEventModal;

  function closeEventModal() {
    const modal = document.getElementById('eventRegistrationModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
  }
  window.closeEventModal = closeEventModal;

  async function handleEventRegistrationSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const submitBtn = form.querySelector('button[type="submit"]');
    const statusBox = document.getElementById('reg-status');

    const payload = {
      evento: document.getElementById('reg-evento')?.value?.trim() || '',
      nombre: document.getElementById('reg-nombre')?.value?.trim() || '',
      email: document.getElementById('reg-email')?.value?.trim() || '',
      instagram: document.getElementById('reg-instagram')?.value?.trim() || '',
      universidad: document.getElementById('reg-universidad')?.value?.trim() || '',
      boletos: Number.parseInt(document.getElementById('reg-boletos')?.value || '1', 10) || 1,
      fecha: new Date().toISOString().slice(0, 10),
    };

    if (!payload.nombre || !payload.email) {
      if (statusBox) {
        statusBox.className =
          'p-3 rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm';
        statusBox.textContent = 'Por favor completa tu nombre y correo electrónico.';
        statusBox.classList.remove('hidden');
      }
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML =
        '<span class="material-symbols-outlined text-sm animate-spin">progress_activity</span><span>Guardando registro...</span>';
    }

    try {
      const res = await fetch('/api/registros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (!res.ok || !result.ok) {
        throw new Error(result.error || 'No se pudo completar el registro.');
      }

      if (statusBox) {
        statusBox.className =
          'p-3 rounded-lg bg-secondary-fixed text-on-secondary-fixed font-body-sm text-body-sm font-medium';
        statusBox.textContent = `¡Listo, ${payload.nombre}! Tu lugar para "${payload.evento}" quedó registrado.`;
        statusBox.classList.remove('hidden');
      }

      if (pendingRsvpButton) {
        const label = pendingRsvpButton.querySelector('span:last-child') || pendingRsvpButton;
        label.textContent = '¡Lugar Reservado!';
        pendingRsvpButton.classList.remove('bg-primary', 'bg-secondary', 'bg-surface-container-high');
        pendingRsvpButton.classList.add('bg-on-surface', 'text-surface');
        pendingRsvpButton = null;
      }

      showToast(`Registrado con éxito: ${payload.evento}`, 'local_activity');
      form.reset();

      setTimeout(() => {
        closeEventModal();
      }, 1400);
    } catch (err) {
      console.error('Error submitting event registration:', err);
      if (statusBox) {
        statusBox.className =
          'p-3 rounded-lg bg-error-container text-on-error-container font-body-sm text-body-sm';
        statusBox.textContent = err.message || 'Ocurrió un error. Intenta de nuevo.';
        statusBox.classList.remove('hidden');
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML =
          '<span class="material-symbols-outlined text-sm">confirmation_number</span><span>Confirmar Registro</span>';
      }
    }
  }

  // --- Eventos View Handlers ---
  function selectCategory(btn, category) {
    const pills = document.querySelectorAll('#view-eventos-noches .cat-pill');
    pills.forEach((p) => {
      p.classList.remove('bg-on-surface', 'text-surface');
      p.classList.add('bg-surface-container', 'text-on-surface-variant');
    });

    btn.classList.remove('bg-surface-container', 'text-on-surface-variant');
    btn.classList.add('bg-on-surface', 'text-surface');

    const cards = document.querySelectorAll('#view-eventos-noches .event-card');
    cards.forEach((card) => {
      const cats = card.getAttribute('data-category') || '';
      card.style.display = category === 'all' || cats.includes(category) ? 'flex' : 'none';
    });

    showToast(`Filtrado por: ${btn.textContent.trim()}`, 'tune');
  }
  window.selectCategory = selectCategory;

  function toggleBookmark(btn) {
    const icon = btn.querySelector('.material-symbols-outlined');
    if (!icon) return;
    if (icon.textContent.trim() === 'bookmark_border') {
      icon.textContent = 'bookmark';
      btn.classList.add('text-primary');
      showToast('Guardado en tus eventos guardados', 'bookmark');
    } else {
      icon.textContent = 'bookmark_border';
      btn.classList.remove('text-primary');
      showToast('Eliminado de tus guardados', 'bookmark_border');
    }
  }
  window.toggleBookmark = toggleBookmark;

  function toggleQuickRSVP(btn) {
    openEventModal('Jueves de Comunidad Joven', btn);
  }
  window.toggleQuickRSVP = toggleQuickRSVP;

  function rsvpEvent(btn, title) {
    openEventModal(title, btn);
  }
  window.rsvpEvent = rsvpEvent;

  function shareEvent(title) {
    if (navigator.share) {
      navigator
        .share({
          title,
          text: '¡Vamos al Museo Arocena en Torreón! Hay plan con música, talleres y actividades AR.',
          url: window.location.href,
        })
        .catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard
        .writeText(window.location.href)
        .then(() => showToast('Enlace del evento copiado al portapapeles', 'link'))
        .catch(() => showToast('Comparte esta página con tus amigos', 'share'));
    } else {
      showToast('Enlace del evento listo para compartir', 'link');
    }
  }
  window.shareEvent = shareEvent;

  function openCoCreationModal() {
    const modal = document.getElementById('proposalModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
    }
  }
  window.openCoCreationModal = openCoCreationModal;

  function closeCoCreationModal() {
    const modal = document.getElementById('proposalModal');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
    }
  }
  window.closeCoCreationModal = closeCoCreationModal;

  async function submitProposal() {
    const modal = document.getElementById('proposalModal');
    if (!modal) return;
    const colectivo = document.getElementById('prop-colectivo')?.value?.trim() || '';
    const contacto = document.getElementById('prop-contacto')?.value?.trim() || '';
    const tipo = document.getElementById('prop-tipo')?.value?.trim() || '';
    const resumen = document.getElementById('prop-resumen')?.value?.trim() || '';
    const btn = document.getElementById('prop-submit-btn');

    if (!colectivo || !contacto || !resumen) {
      showToast('Completa todos los campos de tu propuesta', 'error');
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerHTML =
        '<span class="material-symbols-outlined text-sm animate-spin">progress_activity</span><span>Enviando...</span>';
    }

    try {
      const res = await fetch('/api/propuestas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          colectivo_artista: colectivo,
          contacto_social: contacto,
          tipo_actividad: tipo,
          resumen,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        throw new Error(result.error || 'No se pudo enviar la propuesta.');
      }

      document.getElementById('prop-colectivo').value = '';
      document.getElementById('prop-contacto').value = '';
      document.getElementById('prop-resumen').value = '';
      closeCoCreationModal();
      showToast('¡Propuesta guardada! El Museo Arocena te escribirá pronto.', 'favorite');
    } catch (err) {
      console.error('Error submitting proposal:', err);
      showToast(err.message || 'Error al enviar la propuesta', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML =
          '<span class="material-symbols-outlined text-sm">send</span><span>Enviar Propuesta al Museo</span>';
      }
    }
  }
  window.submitProposal = submitProposal;

  function initEventosView() {
    const modal = document.getElementById('proposalModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCoCreationModal();
      });
    }
  }

  // --- Pistas AR View Handlers ---
  function initPistasView() {
    const modal = document.getElementById('ar-modal');
    const openBtns = [
      document.getElementById('open-ar-scanner'),
      document.getElementById('btn-start-quest-1'),
    ];
    const closeBtn = document.getElementById('close-ar-modal');
    const simulateSuccess = document.getElementById('simulate-scan-success');

    openBtns.forEach((btn) => {
      if (btn && modal) {
        btn.addEventListener('click', () => {
          modal.classList.remove('hidden');
          modal.classList.add('flex');
          document.body.style.overflow = 'hidden';
        });
      }
    });

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
      });
    }

    if (simulateSuccess && modal) {
      simulateSuccess.addEventListener('click', async () => {
        simulateSuccess.disabled = true;
        simulateSuccess.textContent = '¡Símbolo Encontrado! +50 XP ✨';
        simulateSuccess.classList.remove('bg-primary');
        simulateSuccess.classList.add('bg-secondary');

        currentXp += 50;
        const xpEl = document.getElementById('ar-xp-value');
        const xpBar = document.getElementById('ar-xp-bar');
        const xpRem = document.getElementById('ar-xp-remaining');
        if (xpEl) xpEl.textContent = `${currentXp} XP`;
        if (xpBar) xpBar.style.width = `${Math.min(100, Math.round((currentXp / 500) * 100))}%`;
        if (xpRem) {
          const left = Math.max(0, 500 - currentXp);
          xpRem.textContent = left > 0 ? `${left} XP faltantes` : '¡Recompensa desbloqueada!';
        }

        // Persist AR score to Supabase in background
        try {
          await fetch('/api/pistas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              jugador: 'Explorador Lagunero',
              puntos: currentXp,
              pistas_descubiertas: ['Pista #3: Cáliz de Plata 1782'],
              tiempo_segundos: 45,
            }),
          });
        } catch (err) {
          console.error('AR score save error:', err);
        }

        showToast('¡+50 XP registrados en tu perfil AR!', 'stars');

        setTimeout(() => {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
          document.body.style.overflow = '';
          simulateSuccess.disabled = false;
          simulateSuccess.textContent = 'Escanear Ahora (+50 XP)';
          simulateSuccess.classList.remove('bg-secondary');
          simulateSuccess.classList.add('bg-primary');
        }, 1200);
      });
    }

    const hintBtn = document.getElementById('btn-quick-hint');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        const questCard = document.getElementById('btn-start-quest-1');
        if (questCard) questCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    const quest2Btn = document.getElementById('btn-start-quest-2');
    if (quest2Btn) {
      quest2Btn.addEventListener('click', () => {
        showToast('Comparte tus fotos con #ArocenaAesthetic en Instagram y TikTok', 'photo_camera');
      });
    }

    const quest3Btn = document.getElementById('btn-start-quest-3');
    if (quest3Btn) {
      quest3Btn.addEventListener('click', () => {
        openEventModal('Torneo de Acertijos: Escape Museum AR', quest3Btn);
      });
    }

    document.querySelectorAll('#view-pistas-ar .redeem-reward-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.textContent = '¡Canjeado! ✓';
        btn.classList.remove('bg-secondary-container', 'text-on-secondary-container');
        btn.classList.add('bg-on-surface', 'text-surface');
        showToast('Muestra tu pantalla en Tienda o Café Arocena para canjear', 'redeem');
      });
    });
  }

  // --- Bootstrap on DOMContentLoaded ---
  document.addEventListener('DOMContentLoaded', () => {
    // Global delegated navigation for any [data-path] link
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-path]');
      if (!link) return;
      e.preventDefault();
      const path = link.getAttribute('data-path');
      const category = link.getAttribute('data-category-filter') || undefined;
      switchTab(path, { category });
    });

    // Landing Voucher Banner toggle (exact original behavior)
    const voucherBtn = document.getElementById('voucher-btn');
    const voucherBox = document.getElementById('voucher-box');
    if (voucherBtn && voucherBox) {
      voucherBtn.addEventListener('click', () => {
        voucherBtn.textContent = '¡Pase Activo! ✓';
        voucherBtn.classList.remove('bg-primary-container', 'text-on-primary');
        voucherBtn.classList.add('bg-secondary', 'text-on-secondary');
        const p = voucherBox.querySelector('p');
        if (p) {
          p.textContent = 'Muestra este ticket en barra de Café Arocena.';
        }
        showToast('¡Cortesía de Café Arocena activada!', 'coffee');
      });
    }

    // Event Registration Modal form submit & backdrop close
    const regForm = document.getElementById('eventRegistrationForm');
    if (regForm) {
      regForm.addEventListener('submit', handleEventRegistrationSubmit);
    }
    const regModal = document.getElementById('eventRegistrationModal');
    if (regModal) {
      regModal.addEventListener('click', (e) => {
        if (e.target === regModal) closeEventModal();
      });
    }

    // Close modals on Escape key (desktop ergonomics)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeEventModal();
        closeCoCreationModal();
        const arModal = document.getElementById('ar-modal');
        if (arModal && !arModal.classList.contains('hidden')) {
          arModal.classList.add('hidden');
          arModal.classList.remove('flex');
          document.body.style.overflow = '';
        }
      }
    });

    // Preload Eventos & Pistas partials quietly in background for instant tab switching
    ensurePartialLoaded('eventos', 'eventos-mount');
    ensurePartialLoaded('pistas', 'pistas-mount');
  });
})();
