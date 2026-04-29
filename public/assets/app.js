const tokenKey = 'controleExamesToken';
const userKey = 'controleExamesUsuario';

function qs(selector) {
  return document.querySelector(selector);
}

function qsa(selector) {
  return [...document.querySelectorAll(selector)];
}

function normalize(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
}

function onlyDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

function formatDateMask(value) {
  const digits = onlyDigits(value).slice(0, 8);

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function formatTimeMask(value) {
  const digits = onlyDigits(value).slice(0, 4);

  if (digits.length <= 2) {
    return digits;
  }

  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function applyMask(input, formatter) {
  input.addEventListener('input', () => {
    input.value = formatter(input.value);
  });

  input.addEventListener('blur', () => {
    input.value = formatter(input.value);
  });
}

function setupExamMasks(form) {
  applyMask(form.elements.data, formatDateMask);
  applyMask(form.elements.horario, formatTimeMask);
}

function onlyLettersAndSpaces(value) {
  return /^[\p{L}\s]+$/u.test(value);
}

function onlyLettersNumbersAndSpaces(value) {
  return /^[\p{L}\p{N}\s]+$/u.test(value);
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function parseBrazilianDate(value) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    return null;
  }

  const [day, month, year] = value.split('/').map(Number);
  const date = new Date(year, month - 1, day);
  const isValid =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;

  return isValid ? date : null;
}

function todayAtStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function hasLength(value, min, max) {
  return typeof value === 'string' && value.length >= min && value.length <= max;
}

function showMessage(type, messages) {
  const message = qs('[data-message]');
  if (!message) return;

  const list = Array.isArray(messages) ? messages : [messages];
  message.className = `message show ${type}`;
  message.innerHTML =
    list.length > 1
      ? `<ul class="error-list">${list.map(item => `<li>${item}</li>`).join('')}</ul>`
      : list[0];
}

function clearMessage() {
  const message = qs('[data-message]');
  if (!message) return;
  message.className = 'message';
  message.textContent = '';
}

function requireAuth() {
  if (!localStorage.getItem(tokenKey)) {
    window.location.href = '/login';
  }
}

function logout() {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  window.location.href = '/login';
}

async function apiFetch(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = localStorage.getItem(tokenKey);
  if (options.auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data;
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function validateUser(values) {
  const errors = [];
  const user = {
    nome: normalize(values.nome),
    idade: values.idade,
    email: normalize(values.email),
    senha: values.senha,
  };

  for (const field of ['nome', 'idade', 'email', 'senha']) {
    if (!String(values[field] || '').trim()) {
      errors.push(`${field} e obrigatorio.`);
    }
  }

  if (user.nome) {
    if (!hasLength(user.nome, 3, 100)) errors.push('nome deve ter entre 3 e 100 caracteres.');
    if (!onlyLettersAndSpaces(user.nome)) errors.push('nome deve conter apenas letras.');
  }

  if (user.idade) {
    if (!/^\d{1,3}$/.test(String(user.idade)) || !Number.isInteger(Number(user.idade))) {
      errors.push('idade deve ser um numero inteiro com um a tres digitos.');
    } else {
      user.idade = Number(user.idade);
    }
  }

  if (user.email) {
    if (!hasLength(user.email, 9, 64)) errors.push('email deve ter entre 9 e 64 caracteres.');
    if (!isValidEmail(user.email)) errors.push('email deve ser valido.');
  }

  if (user.senha && (!hasLength(user.senha, 6, 12))) {
    errors.push('senha deve ter entre 6 e 12 caracteres.');
  }

  return { errors, payload: user };
}

function validateLogin(values) {
  const errors = [];
  const payload = {
    email: normalize(values.email),
    senha: values.senha,
  };

  if (!payload.email) errors.push('email e obrigatorio.');
  if (!payload.senha) errors.push('senha e obrigatoria.');

  if (payload.email) {
    if (!hasLength(payload.email, 9, 64)) errors.push('email deve ter entre 9 e 64 caracteres.');
    if (!isValidEmail(payload.email)) errors.push('email deve ser valido.');
  }

  if (payload.senha && !hasLength(payload.senha, 6, 12)) {
    errors.push('senha deve ter entre 6 e 12 caracteres.');
  }

  return { errors, payload };
}

function validateExam(values) {
  const errors = [];
  const payload = {
    data: formatDateMask(normalize(values.data)),
    horario: formatTimeMask(normalize(values.horario)),
    nome: normalize(values.nome),
    medico: normalize(values.medico),
    instituicao: normalize(values.instituicao),
  };

  for (const field of ['data', 'horario', 'nome', 'medico', 'instituicao']) {
    if (!String(values[field] || '').trim()) {
      errors.push(`${field} e obrigatorio.`);
    }
  }

  if (payload.data) {
    const date = parseBrazilianDate(payload.data);
    if (!date) {
      errors.push('data deve ser valida e estar no formato dd/mm/aaaa.');
    } else if (date < todayAtStart()) {
      errors.push('data deve ser igual a data de hoje ou uma data futura.');
    }
  }

  if (payload.horario && !isValidTime(payload.horario)) {
    errors.push('horario deve estar no formato HH:mm, com horas entre 00 e 23 e minutos entre 00 e 59.');
  }

  if (payload.nome) {
    if (!hasLength(payload.nome, 3, 100)) {
      errors.push('nome do exame ou consulta deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersNumbersAndSpaces(payload.nome)) {
      errors.push('nome do exame ou consulta deve conter apenas letras e numeros.');
    }
  }

  if (payload.medico) {
    if (!hasLength(payload.medico, 3, 100)) {
      errors.push('nome do medico deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersAndSpaces(payload.medico)) {
      errors.push('nome do medico deve conter apenas letras.');
    }
  }

  if (payload.instituicao) {
    if (!hasLength(payload.instituicao, 3, 100)) {
      errors.push('nome da instituicao deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersAndSpaces(payload.instituicao)) {
      errors.push('nome da instituicao deve conter apenas letras.');
    }
  }

  return { errors, payload };
}

function apiError(error) {
  if (error && Array.isArray(error.errors)) return error.errors;
  if (error && error.message) return error.message;
  return 'Nao foi possivel concluir a operacao.';
}

function renderExams(exams) {
  const list = qs('[data-exam-list]');
  if (!list) return;

  if (exams.length === 0) {
    list.innerHTML = '<div class="empty-state">Nenhum exame ou consulta cadastrado.</div>';
    return;
  }

  list.innerHTML = exams
    .map(
      exam => `
        <article class="exam-card">
          <header>
            <div>
              <h3>${exam.nome}</h3>
              <span class="muted">${exam.data} as ${exam.horario}</span>
            </div>
            <div class="actions">
              <a class="button secondary" href="/app/exames/editar?id=${encodeURIComponent(exam.id)}">Editar</a>
              <button class="danger" type="button" data-delete-id="${exam.id}">Excluir</button>
            </div>
          </header>
          <div class="exam-meta">
            <span><strong>Medico:</strong> ${exam.medico}</span>
            <span><strong>Instituicao:</strong> ${exam.instituicao}</span>
          </div>
        </article>
      `,
    )
    .join('');

  qsa('[data-delete-id]').forEach(button => {
    button.addEventListener('click', async () => {
      clearMessage();

      if (!window.confirm('Deseja excluir este exame ou consulta?')) {
        return;
      }

      try {
        await apiFetch(`/exames/${button.dataset.deleteId}`, {
          method: 'DELETE',
          auth: true,
        });
        await loadExams();
        showMessage('success', 'Exame ou consulta excluido com sucesso.');
      } catch (error) {
        showMessage('error', apiError(error));
      }
    });
  });
}

async function loadExams() {
  const exams = await apiFetch('/exames', { auth: true });
  renderExams(exams);
}

function setupRegisterPage() {
  const form = qs('[data-register-form]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearMessage();

    const { errors, payload } = validateUser(formValues(form));
    if (errors.length) {
      showMessage('error', errors);
      return;
    }

    try {
      await apiFetch('/usuarios', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showMessage('success', 'Cadastro realizado com sucesso. Voce ja pode entrar.');
      form.reset();
    } catch (error) {
      showMessage('error', apiError(error));
    }
  });
}

function setupLoginPage() {
  const form = qs('[data-login-form]');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearMessage();

    const { errors, payload } = validateLogin(formValues(form));
    if (errors.length) {
      showMessage('error', errors);
      return;
    }

    try {
      const data = await apiFetch('/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      localStorage.setItem(tokenKey, data.token);
      localStorage.setItem(userKey, JSON.stringify(data.usuario));
      window.location.href = '/app/exames';
    } catch (error) {
      showMessage('error', apiError(error));
    }
  });
}

function setupExamsPage() {
  requireAuth();
  const form = qs('[data-exam-form]');
  const logoutButton = qs('[data-logout]');
  setupExamMasks(form);
  logoutButton.addEventListener('click', logout);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearMessage();

    const { errors, payload } = validateExam(formValues(form));
    if (errors.length) {
      showMessage('error', errors);
      return;
    }

    try {
      await apiFetch('/exames', {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      });
      form.reset();
      await loadExams();
      showMessage('success', 'Exame ou consulta cadastrado com sucesso.');
    } catch (error) {
      showMessage('error', apiError(error));
    }
  });

  loadExams().catch(error => showMessage('error', apiError(error)));
}

function setupEditExamPage() {
  requireAuth();
  const form = qs('[data-edit-exam-form]');
  const logoutButton = qs('[data-logout]');
  const params = new URLSearchParams(window.location.search);
  const examId = params.get('id');

  setupExamMasks(form);
  logoutButton.addEventListener('click', logout);

  if (!examId) {
    showMessage('error', 'Exame ou consulta nao informado.');
    form.hidden = true;
    return;
  }

  apiFetch(`/exames/${encodeURIComponent(examId)}`, { auth: true })
    .then(exam => {
      form.elements.data.value = exam.data;
      form.elements.horario.value = exam.horario;
      form.elements.nome.value = exam.nome;
      form.elements.medico.value = exam.medico;
      form.elements.instituicao.value = exam.instituicao;
    })
    .catch(error => showMessage('error', apiError(error)));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    clearMessage();

    const { errors, payload } = validateExam(formValues(form));
    if (errors.length) {
      showMessage('error', errors);
      return;
    }

    try {
      await apiFetch(`/exames/${encodeURIComponent(examId)}`, {
        method: 'PUT',
        auth: true,
        body: JSON.stringify(payload),
      });
      showMessage('success', 'Exame ou consulta atualizado com sucesso.');
    } catch (error) {
      showMessage('error', apiError(error));
    }
  });
}

const page = document.body.dataset.page;

if (page === 'register') setupRegisterPage();
if (page === 'login') setupLoginPage();
if (page === 'exams') setupExamsPage();
if (page === 'edit-exam') setupEditExamPage();
