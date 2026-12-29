/* =========================================
   Aura Coffee — интерактивность
   ========================================= */

(() => {
  'use strict';

  /* --- Текущий год в подвале --- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* --- Тень у шапки при прокрутке --- */
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* --- Мобильное меню --- */
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');

  const closeNav = () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  };

  burger.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(isOpen));
    burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
  document.addEventListener('click', event => {
    if (nav.classList.contains('is-open') && !nav.contains(event.target) && !burger.contains(event.target)) {
      closeNav();
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) closeNav();
  });

  /* --- Появление секций при прокрутке --- */
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  /* --- Фильтр меню --- */
  const filters = document.querySelectorAll('.filter');
  const menuItems = document.querySelectorAll('.menu-item');

  filters.forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;

      filters.forEach(item => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });

      menuItems.forEach(card => {
        const show = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !show);
        if (show) card.classList.add('is-visible');
      });
    });
  });

  /* --- Валидация формы бронирования (демо-режим) --- */
  const form = document.getElementById('booking-form');
  const success = document.getElementById('form-success');
  const dateInput = document.getElementById('date');

  const toLocalISO = date => {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  };
  const todayISO = toLocalISO(new Date());
  dateInput.min = todayISO;

  const fields = {
    name: {
      el: document.getElementById('name'),
      error: document.getElementById('name-error'),
      validate: value => value.trim().length >= 2 ? '' : 'Укажите имя (от 2 символов)'
    },
    phone: {
      el: document.getElementById('phone'),
      error: document.getElementById('phone-error'),
      validate: value => value.replace(/\D/g, '').length >= 10 ? '' : 'Укажите корректный номер телефона'
    },
    date: {
      el: dateInput,
      error: document.getElementById('date-error'),
      validate: value => {
        if (!value) return 'Выберите дату';
        return value >= todayISO ? '' : 'Дата не может быть в прошлом';
      }
    },
    time: {
      el: document.getElementById('time'),
      error: document.getElementById('time-error'),
      validate: value => value ? '' : 'Выберите удобное время'
    }
  };

  const showError = (key, message) => {
    const field = fields[key];
    field.error.textContent = message;
    field.el.classList.toggle('is-invalid', Boolean(message));
    field.el.setAttribute('aria-invalid', String(Boolean(message)));
  };

  Object.entries(fields).forEach(([key, field]) => {
    const eventName = field.el.tagName === 'SELECT' || field.el.type === 'date' ? 'change' : 'input';
    field.el.addEventListener(eventName, () => {
      if (field.el.classList.contains('is-invalid')) showError(key, field.validate(field.el.value));
    });
  });

  const submitBooking = () => {
    success.hidden = true;
    let firstInvalid = null;

    Object.entries(fields).forEach(([key, field]) => {
      const message = field.validate(field.el.value);
      showError(key, message);
      if (message && !firstInvalid) firstInvalid = field.el;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const name = fields.name.el.value.trim();
    const guests = document.getElementById('guests');
    success.textContent = `Спасибо, ${name}! Столик на ${fields.date.el.value} в ${fields.time.el.value} (${guests.value} гостей) забронирован в демо-режиме.`;
    success.hidden = false;
    form.reset();
    dateInput.min = todayISO;
    Object.keys(fields).forEach(key => showError(key, ''));
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    submitBooking();
  });

  /* Клик по кнопке обрабатывается отдельно: встроенные предпросмотры
     иногда запускают страницу в песочнице без разрешения на отправку форм */
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.addEventListener('click', event => {
      event.preventDefault();
      submitBooking();
    });
  }

  /* --- Просмотр фотографий (лайтбокс) --- */
  const galleryButtons = Array.from(document.querySelectorAll('.gallery__item'));
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  let currentIndex = 0;
  let lastFocused = null;

  const renderImage = index => {
    currentIndex = (index + galleryButtons.length) % galleryButtons.length;
    const button = galleryButtons[currentIndex];
    const img = button.querySelector('img');
    lightboxImg.src = button.dataset.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = button.dataset.caption || '';
  };

  const openLightbox = index => {
    lastFocused = document.activeElement;
    renderImage(index);
    lightbox.hidden = false;
    document.body.classList.add('is-locked');
    closeBtn.focus();
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.classList.remove('is-locked');
    if (lastFocused) lastFocused.focus();
  };

  galleryButtons.forEach((button, index) => {
    button.addEventListener('click', () => openLightbox(index));
  });

  closeBtn.addEventListener('click', closeLightbox);
  prevBtn.addEventListener('click', () => renderImage(currentIndex - 1));
  nextBtn.addEventListener('click', () => renderImage(currentIndex + 1));

  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeNav();
      if (!lightbox.hidden) closeLightbox();
    }
    if (lightbox.hidden) return;
    if (event.key === 'ArrowLeft') renderImage(currentIndex - 1);
    if (event.key === 'ArrowRight') renderImage(currentIndex + 1);
    if (event.key === 'Tab') {
      const focusables = [closeBtn, prevBtn, nextBtn];
      const pos = focusables.indexOf(document.activeElement);
      if (event.shiftKey && pos <= 0) {
        event.preventDefault();
        focusables[focusables.length - 1].focus();
      } else if (!event.shiftKey && pos === focusables.length - 1) {
        event.preventDefault();
        focusables[0].focus();
      }
    }
  });
})();
