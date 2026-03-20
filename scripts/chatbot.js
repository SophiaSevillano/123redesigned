(function initChatbotPage() {
  const fab = document.getElementById('chatbotFab');
  const windowEl = document.getElementById('chatbotWindow');
  const closeBtn = document.getElementById('chatbotClose');
  const messagesEl = document.getElementById('chatMessages');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const quickBtns = document.querySelectorAll('.quick-chip');

  if (!fab || !windowEl || !messagesEl || !form || !input) return;

  const faqMap = [
    {
      test: /(send|delivery|share)/i,
      answer: 'To send a card, finish your design in Personalization, then click Send Card. You can also schedule delivery under the Delivery tool.'
    },
    {
      test: /(edit|change|font|sticker|text)/i,
      answer: 'Use the Message and Background & Stickers tools. Select a text layer, then adjust style, color, and size. Add stickers and drag them on the canvas.'
    },
    {
      test: /(schedule|date|time)/i,
      answer: 'Open the Delivery panel, choose a date and time, and confirm schedule. You can update or cancel upcoming scheduled cards from the list.'
    }
  ];

  const designMap = [
    {
      test: /(birthday)/i,
      answer: 'Birthday idea: pastel balloons, warm yellow accents, playful heading font, and a short cheerful message.'
    },
    {
      test: /(romantic|anniversary|love)/i,
      answer: 'Romantic idea: soft pink + rose gradient, script heading, heart stickers, and a personal signature line.'
    },
    {
      test: /(holiday|christmas|new year|festive)/i,
      answer: 'Holiday idea: deep blue base with gold sparkles, elegant serif title, and a warm family-focused message.'
    }
  ];

  function openWindow() {
    windowEl.hidden = false;
    requestAnimationFrame(() => {
      windowEl.classList.add('is-open');
      fab.setAttribute('aria-expanded', 'true');
    });
  }

  function closeWindow() {
    windowEl.classList.remove('is-open');
    fab.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      if (!windowEl.classList.contains('is-open')) {
        windowEl.hidden = true;
      }
    }, 220);
  }

  function toggleWindow() {
    if (windowEl.hidden) {
      openWindow();
    } else {
      closeWindow();
    }
  }

  function appendMessage(content, role) {
    const bubble = document.createElement('article');
    bubble.className = `chat-bubble ${role}`;
    bubble.textContent = content;
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function generateAssistantReply(prompt) {
    const trimmed = (prompt || '').trim();
    if (!trimmed) {
      return 'Tell me the occasion and mood, and I can suggest a matching card style.';
    }

    if (/^faqs?$/i.test(trimmed)) {
      return 'FAQs:\n• Send cards: use Send Card in Personalization.\n• Edit designs: use Message/Design/Background tools.\n• Schedule delivery: set date + time in Delivery.';
    }

    if (/help me design/i.test(trimmed)) {
      return 'I can help! Share your occasion, preferred mood (romantic/formal/fun), and colors you like.';
    }

    if (/birthday ideas/i.test(trimmed)) {
      return 'Try pastel birthday themes with confetti overlays, rounded fonts, and bright but soft accent stickers.';
    }

    const designHit = designMap.find((entry) => entry.test.test(trimmed));
    if (designHit) return designHit.answer;

    const faqHit = faqMap.find((entry) => entry.test.test(trimmed));
    if (faqHit) return faqHit.answer;

    return 'For best suggestions, include the occasion, recipient tone, and preferred color style (e.g., formal blue, soft romantic pink).';
  }

  function sendPrompt(promptText) {
    appendMessage(promptText, 'user');
    setTimeout(() => {
      appendMessage(generateAssistantReply(promptText), 'bot');
    }, 280);
  }

  fab.addEventListener('click', toggleWindow);
  if (closeBtn) closeBtn.addEventListener('click', closeWindow);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const promptText = input.value.trim();
    if (!promptText) return;
    sendPrompt(promptText);
    input.value = '';
  });

  quickBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const promptText = btn.getAttribute('data-prompt');
      if (!promptText) return;
      sendPrompt(promptText);
    });
  });

  appendMessage('Hi! I can suggest e-card designs and answer quick FAQs.', 'bot');
})();
