(function initPersonalizationEnhancements() {
  const page = document.querySelector('.personalization-page');
  if (!page) return;

  const ecardCanvas = document.getElementById('ecardCanvas');
  const canvasEffect = document.getElementById('canvasEffect');
  const textTargetSelect = document.getElementById('textTargetSelect');
  const currentFontName = document.getElementById('currentFontName');

  const bringForwardBtn = document.getElementById('bringForwardBtn');
  const sendBackwardBtn = document.getElementById('sendBackwardBtn');
  const undoBtn = document.getElementById('undoBtn');
  const redoBtn = document.getElementById('redoBtn');

  const fontStyleRadios = document.querySelectorAll('input[name="fontStyleChoice"]');
  const effectChecks = document.querySelectorAll('.effect-check');
  const decorSoftFrame = document.getElementById('decorSoftFrame');
  const decorDropShadow = document.getElementById('decorDropShadow');

  const scheduleBtn = document.getElementById('scheduleBtn');
  const ecardSendDate = document.getElementById('ecardSendDate');
  const ecardSendTime = document.getElementById('ecardSendTime');
  const scheduleConfirmation = document.getElementById('scheduleConfirmation');
  const scheduleList = document.getElementById('scheduleList');
  const timeZoneNote = document.getElementById('timeZoneNote');
  const canvasSendAt = document.getElementById('canvasSendAt');

  if (!ecardCanvas) return;

  const undoStack = [];
  const redoStack = [];
  const SCHEDULE_STORAGE_KEY = 'ecard_schedules_v1';
  let editingScheduleId = null;

  const fontStyleMap = {
    modern: { fontFamily: "'Nunito', sans-serif", label: 'Modern Sans' },
    classic: { fontFamily: "'Georgia', serif", label: 'Classic Serif' },
    script: { fontFamily: "'Pacifico', cursive", label: 'Script (Pacifico)' }
  };

  if (timeZoneNote) {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time zone';
    timeZoneNote.textContent = `Time zone: ${tz}`;
  }

  function getWrapperForLayer(layerKey) {
    if (!layerKey) return null;
    const idMap = {
      heading: 'draggableHeading',
      message: 'draggableMessage',
      occasion: 'draggableOccasion',
      from: 'draggableFrom'
    };

    if (idMap[layerKey]) return document.getElementById(idMap[layerKey]);
    return document.getElementById(`draggable-${layerKey}`);
  }

  function getSelectedWrapper() {
    const selected = document.querySelector('.draggable-text.is-selected');
    if (selected) return selected;
    if (textTargetSelect) return getWrapperForLayer(textTargetSelect.value);
    return document.getElementById('draggableHeading');
  }

  function applyZIndex(wrapper, value) {
    if (!wrapper) return;
    if (value === null || typeof value === 'undefined' || value === '') {
      wrapper.style.removeProperty('z-index');
      return;
    }
    wrapper.style.zIndex = String(value);
  }

  function readZIndex(wrapper) {
    if (!wrapper) return 1;
    const inline = parseInt(wrapper.style.zIndex, 10);
    if (Number.isFinite(inline)) return inline;
    const computed = parseInt(window.getComputedStyle(wrapper).zIndex, 10);
    return Number.isFinite(computed) ? computed : 1;
  }

  function applyAction(action) {
    if (!action || typeof action.redo !== 'function' || typeof action.undo !== 'function') return;
    action.redo();
    undoStack.push(action);
    redoStack.length = 0;
    syncUndoRedoButtons();
  }

  function syncUndoRedoButtons() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  function doUndo() {
    const action = undoStack.pop();
    if (!action) return;
    action.undo();
    redoStack.push(action);
    syncUndoRedoButtons();
  }

  function doRedo() {
    const action = redoStack.pop();
    if (!action) return;
    action.redo();
    undoStack.push(action);
    syncUndoRedoButtons();
  }

  function wireLayerOrdering() {
    if (bringForwardBtn) {
      bringForwardBtn.addEventListener('click', () => {
        const wrapper = getSelectedWrapper();
        if (!wrapper) return;
        const prev = readZIndex(wrapper);
        const next = Math.min(prev + 1, 120);

        applyAction({
          redo: () => applyZIndex(wrapper, next),
          undo: () => applyZIndex(wrapper, prev)
        });
      });
    }

    if (sendBackwardBtn) {
      sendBackwardBtn.addEventListener('click', () => {
        const wrapper = getSelectedWrapper();
        if (!wrapper) return;
        const prev = readZIndex(wrapper);
        const next = Math.max(prev - 1, 1);

        applyAction({
          redo: () => applyZIndex(wrapper, next),
          undo: () => applyZIndex(wrapper, prev)
        });
      });
    }
  }

  function wireFontStyleRadios() {
    if (!fontStyleRadios.length) return;

    fontStyleRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        const selected = fontStyleMap[radio.value];
        const layerWrapper = getSelectedWrapper();
        if (!selected || !layerWrapper) return;

        const target = layerWrapper.querySelector('p, h1, h2, h3, h4, h5, h6, span');
        if (!target) return;

        const prevFamily = target.style.fontFamily;
        const nextFamily = selected.fontFamily;

        applyAction({
          redo: () => {
            target.style.fontFamily = nextFamily;
            if (currentFontName) {
              currentFontName.textContent = selected.label;
              currentFontName.style.fontFamily = nextFamily;
            }
          },
          undo: () => {
            target.style.fontFamily = prevFamily;
          }
        });
      });
    });
  }

  function getEffectState() {
    return Array.from(effectChecks).map((cb) => ({
      value: cb.value,
      checked: cb.checked
    }));
  }

  function applyEffectState(state) {
    if (!canvasEffect) return;
    canvasEffect.className = 'ecard__effect-layer';
    state.forEach((entry) => {
      const cb = Array.from(effectChecks).find((candidate) => candidate.value === entry.value);
      if (cb) cb.checked = Boolean(entry.checked);
      if (entry.checked) canvasEffect.classList.add(`effect-${entry.value}`);
    });
  }

  function wireEffectsChecklist() {
    if (!effectChecks.length) return;

    effectChecks.forEach((cb) => {
      cb.addEventListener('change', () => {
        const before = getEffectState().map((entry) =>
          entry.value === cb.value ? { ...entry, checked: !cb.checked } : entry
        );
        const after = getEffectState();

        applyAction({
          redo: () => applyEffectState(after),
          undo: () => applyEffectState(before)
        });
      });
    });
  }

  function getDecorState() {
    return {
      softFrame: Boolean(decorSoftFrame && decorSoftFrame.checked),
      dropShadow: Boolean(decorDropShadow && decorDropShadow.checked)
    };
  }

  function applyDecorState(state) {
    if (!ecardCanvas) return;
    const soft = Boolean(state && state.softFrame);
    const shadow = Boolean(state && state.dropShadow);

    if (decorSoftFrame) decorSoftFrame.checked = soft;
    if (decorDropShadow) decorDropShadow.checked = shadow;

    ecardCanvas.classList.toggle('ecard--soft-frame', soft);
    ecardCanvas.classList.toggle('ecard--shadowed', shadow);
  }

  function wireDecorChecklist() {
    [decorSoftFrame, decorDropShadow].forEach((cb) => {
      if (!cb) return;
      cb.addEventListener('change', () => {
        const before = getDecorState();
        const after = {
          ...before,
          [cb.id === 'decorSoftFrame' ? 'softFrame' : 'dropShadow']: cb.checked
        };

        applyAction({
          redo: () => applyDecorState(after),
          undo: () => applyDecorState(before)
        });
      });
    });
  }

  function readSchedules() {
    try {
      const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeSchedules(next) {
    window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(next));
  }

  function formatSchedule(dateValue, timeValue) {
    if (!dateValue) return '';
    const safeTime = timeValue || '09:00';
    const parsed = new Date(`${dateValue}T${safeTime}`);
    if (Number.isNaN(parsed.getTime())) {
      return `${dateValue} ${safeTime}`;
    }
    return parsed.toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function renderScheduleList() {
    if (!scheduleList) return;
    const schedules = readSchedules();
    scheduleList.innerHTML = '';

    if (!schedules.length) {
      const empty = document.createElement('p');
      empty.className = 'schedule-list--empty';
      empty.textContent = 'No upcoming scheduled cards yet.';
      scheduleList.appendChild(empty);
      return;
    }

    schedules
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
      .forEach((entry) => {
        const item = document.createElement('li');
        item.className = 'schedule-item';

        const meta = document.createElement('p');
        meta.className = 'schedule-item__meta';
        meta.textContent = `${formatSchedule(entry.date, entry.time)} (${entry.timeZone || 'local'})`;

        const actions = document.createElement('div');
        actions.className = 'schedule-item__actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'schedule-mini-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => {
          if (ecardSendDate) ecardSendDate.value = entry.date;
          if (ecardSendTime) ecardSendTime.value = entry.time;
          editingScheduleId = entry.id;
          if (scheduleConfirmation) {
            scheduleConfirmation.textContent = 'Editing schedule. Click Confirm Schedule to save updates.';
          }
        });

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'schedule-mini-btn';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', () => {
          const next = readSchedules().filter((record) => record.id !== entry.id);
          writeSchedules(next);
          if (editingScheduleId === entry.id) editingScheduleId = null;
          if (scheduleConfirmation) {
            scheduleConfirmation.textContent = 'Scheduled delivery canceled.';
          }
          renderScheduleList();
        });

        actions.appendChild(editBtn);
        actions.appendChild(cancelBtn);
        item.appendChild(meta);
        item.appendChild(actions);
        scheduleList.appendChild(item);
      });
  }

  function wireScheduleManager() {
    if (!scheduleBtn || !ecardSendDate) return;

    scheduleBtn.addEventListener('click', () => {
      const date = ecardSendDate.value;
      const time = (ecardSendTime && ecardSendTime.value) ? ecardSendTime.value : '09:00';

      if (!date) return;

      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
      const schedules = readSchedules();

      if (editingScheduleId) {
        const next = schedules.map((entry) =>
          entry.id === editingScheduleId
            ? { ...entry, date, time, timeZone }
            : entry
        );
        writeSchedules(next);
        editingScheduleId = null;
      } else {
        schedules.push({
          id: `sch-${Date.now()}`,
          date,
          time,
          timeZone
        });
        writeSchedules(schedules);
      }

      const friendly = formatSchedule(date, time);
      if (scheduleConfirmation) {
        scheduleConfirmation.textContent = `Your card will be sent on ${friendly}.`;
      }

      if (canvasSendAt) {
        canvasSendAt.style.display = 'block';
        canvasSendAt.textContent = `Send: ${friendly}`;
      }

      renderScheduleList();
    });
  }

  if (undoBtn) undoBtn.addEventListener('click', doUndo);
  if (redoBtn) redoBtn.addEventListener('click', doRedo);

  document.addEventListener('keydown', (event) => {
    const zKey = event.key.toLowerCase() === 'z';
    const yKey = event.key.toLowerCase() === 'y';
    if (!(event.ctrlKey || event.metaKey)) return;
    if (event.shiftKey && zKey) {
      event.preventDefault();
      doRedo();
      return;
    }
    if (zKey) {
      event.preventDefault();
      doUndo();
      return;
    }
    if (yKey) {
      event.preventDefault();
      doRedo();
    }
  });

  wireLayerOrdering();
  wireFontStyleRadios();
  wireEffectsChecklist();
  wireDecorChecklist();
  wireScheduleManager();
  renderScheduleList();
  syncUndoRedoButtons();
})();
