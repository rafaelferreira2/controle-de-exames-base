const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const swaggerDocument = require('./swagger');

const PORT = Number(process.env.PORT) || 3000;
const publicDir = path.join(__dirname, '..', 'public');

const users = [];
const sessions = new Map();
const exams = [];

const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8' };
const staticContentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, jsonHeaders);
  res.end(JSON.stringify(payload));
}

function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

function serveStaticFile(res, filePath) {
  const resolvedPath = path.resolve(filePath);

  if (!resolvedPath.startsWith(path.resolve(publicDir))) {
    sendJson(res, 403, { message: 'Acesso negado.' });
    return;
  }

  fs.readFile(resolvedPath, (error, content) => {
    if (error) {
      sendJson(res, 404, { message: 'Arquivo nao encontrado.' });
      return;
    }

    const contentType = staticContentTypes[path.extname(resolvedPath)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

function servePage(res, pageName) {
  serveStaticFile(res, path.join(publicDir, pageName));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(new Error('Payload muito grande.'));
        req.destroy();
      }
    });

    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('JSON invalido.'));
      }
    });
  });
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
}

function isFilled(value) {
  return value !== undefined && value !== null && String(value).trim() !== '';
}

function hasLength(value, min, max) {
  return typeof value === 'string' && value.length >= min && value.length <= max;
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

function getTodayAtStart() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function publicUser(user) {
  return {
    id: user.id,
    nome: user.nome,
    idade: user.idade,
    email: user.email,
  };
}

function validateUser(input) {
  const errors = [];
  const user = {
    nome: normalizeString(input.nome),
    idade: input.idade,
    email: normalizeString(input.email),
    senha: input.senha,
  };

  for (const field of ['nome', 'idade', 'email', 'senha']) {
    if (!isFilled(input[field])) {
      errors.push(`${field} e obrigatorio.`);
    }
  }

  if (isFilled(user.nome)) {
    if (!hasLength(user.nome, 3, 100)) {
      errors.push('nome deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersAndSpaces(user.nome)) {
      errors.push('nome deve conter apenas letras.');
    }
  }

  if (isFilled(user.idade)) {
    if (!/^\d{1,3}$/.test(String(user.idade)) || !Number.isInteger(Number(user.idade))) {
      errors.push('idade deve ser um numero inteiro com um a tres digitos.');
    } else {
      user.idade = Number(user.idade);
    }
  }

  if (isFilled(user.email)) {
    if (!hasLength(user.email, 9, 64)) {
      errors.push('email deve ter entre 9 e 64 caracteres.');
    }

    if (!isValidEmail(user.email)) {
      errors.push('email deve ser valido.');
    }
  }

  if (isFilled(user.senha)) {
    if (typeof user.senha !== 'string' || user.senha.length < 6 || user.senha.length > 12) {
      errors.push('senha deve ter entre 6 e 12 caracteres.');
    }
  }

  return { errors, user };
}

function validateExam(input) {
  const errors = [];
  const exam = {
    data: normalizeString(input.data),
    horario: normalizeString(input.horario),
    nome: normalizeString(input.nome),
    medico: normalizeString(input.medico),
    instituicao: normalizeString(input.instituicao),
  };

  for (const field of ['data', 'horario', 'nome', 'medico', 'instituicao']) {
    if (!isFilled(input[field])) {
      errors.push(`${field} e obrigatorio.`);
    }
  }

  if (isFilled(exam.data)) {
    const examDate = parseBrazilianDate(exam.data);

    if (!examDate) {
      errors.push('data deve ser valida e estar no formato dd/mm/aaaa.');
    } else if (examDate < getTodayAtStart()) {
      errors.push('data deve ser igual a data de hoje ou uma data futura.');
    }
  }

  if (isFilled(exam.horario) && !isValidTime(exam.horario)) {
    errors.push('horario deve estar no formato HH:mm, com horas entre 00 e 23 e minutos entre 00 e 59.');
  }

  if (isFilled(exam.nome)) {
    if (!hasLength(exam.nome, 3, 100)) {
      errors.push('nome do exame ou consulta deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersNumbersAndSpaces(exam.nome)) {
      errors.push('nome do exame ou consulta deve conter apenas letras e numeros.');
    }
  }

  if (isFilled(exam.medico)) {
    if (!hasLength(exam.medico, 3, 100)) {
      errors.push('nome do medico deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersAndSpaces(exam.medico)) {
      errors.push('nome do medico deve conter apenas letras.');
    }
  }

  if (isFilled(exam.instituicao)) {
    if (!hasLength(exam.instituicao, 3, 100)) {
      errors.push('nome da instituicao deve ter entre 3 e 100 caracteres.');
    }

    if (!onlyLettersAndSpaces(exam.instituicao)) {
      errors.push('nome da instituicao deve conter apenas letras.');
    }
  }

  return { errors, exam };
}

function getAuthenticatedUser(req) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return null;
  }

  const userId = sessions.get(match[1]);
  return users.find(user => user.id === userId) || null;
}

function htmlForSwaggerUi() {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Swagger - API de Controle de Exames e Consultas e Consultas</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: '/swagger.json',
          dom_id: '#swagger-ui'
        });
      };
    </script>
  </body>
</html>`;
}

async function handleRequest(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const method = req.method.toUpperCase();
  const pathname = url.pathname;

  if (method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  if (method === 'GET' && pathname === '/swagger.json') {
    sendJson(res, 200, swaggerDocument);
    return;
  }

  if (method === 'GET' && pathname === '/') {
    servePage(res, 'login.html');
    return;
  }

  if (method === 'GET' && pathname === '/cadastro') {
    servePage(res, 'register.html');
    return;
  }

  if (method === 'GET' && pathname === '/login') {
    servePage(res, 'login.html');
    return;
  }

  if (method === 'GET' && pathname === '/app/exames') {
    servePage(res, 'exams.html');
    return;
  }

  if (method === 'GET' && pathname === '/app/exames/editar') {
    servePage(res, 'edit-exam.html');
    return;
  }

  if (method === 'GET' && pathname.startsWith('/assets/')) {
    serveStaticFile(res, path.join(publicDir, pathname));
    return;
  }

  if (method === 'GET' && pathname === '/docs') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlForSwaggerUi());
    return;
  }

  if (method === 'POST' && pathname === '/usuarios') {
    const body = await readBody(req);
    const { errors, user } = validateUser(body);

    if (errors.length > 0) {
      sendJson(res, 400, { message: 'Dados invalidos.', errors });
      return;
    }

    if (users.some(existingUser => existingUser.email.toLowerCase() === user.email.toLowerCase())) {
      sendJson(res, 409, { message: 'Email ja cadastrado.' });
      return;
    }

    const createdUser = {
      id: crypto.randomUUID(),
      ...user,
    };

    users.push(createdUser);
    sendJson(res, 201, publicUser(createdUser));
    return;
  }

  if (method === 'POST' && pathname === '/login') {
    const body = await readBody(req);
    const email = normalizeString(body.email);
    const senha = body.senha;
    const user = users.find(
      existingUser =>
        existingUser.email.toLowerCase() === String(email).toLowerCase() &&
        existingUser.senha === senha,
    );

    if (!user) {
      sendJson(res, 401, { message: 'Credenciais invalidas.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, user.id);

    sendJson(res, 200, { token, usuario: publicUser(user) });
    return;
  }

  if (pathname.startsWith('/exames')) {
    const authenticatedUser = getAuthenticatedUser(req);

    if (!authenticatedUser) {
      sendJson(res, 401, { message: 'Token ausente ou invalido.' });
      return;
    }

    if (method === 'GET' && pathname === '/exames') {
      sendJson(
        res,
        200,
        exams.filter(exam => exam.usuarioId === authenticatedUser.id),
      );
      return;
    }

    if (method === 'POST' && pathname === '/exames') {
      const body = await readBody(req);
      const { errors, exam } = validateExam(body);

      if (errors.length > 0) {
        sendJson(res, 400, { message: 'Dados invalidos.', errors });
        return;
      }

      const createdExam = {
        id: crypto.randomUUID(),
        usuarioId: authenticatedUser.id,
        ...exam,
      };

      exams.push(createdExam);
      sendJson(res, 201, createdExam);
      return;
    }

    const match = pathname.match(/^\/exames\/([^/]+)$/);

    if (match) {
      const examId = decodeURIComponent(match[1]);
      const examIndex = exams.findIndex(
        exam => exam.id === examId && exam.usuarioId === authenticatedUser.id,
      );

      if (examIndex === -1) {
        sendJson(res, 404, { message: 'Exame ou consulta nao encontrado.' });
        return;
      }

      if (method === 'GET') {
        sendJson(res, 200, exams[examIndex]);
        return;
      }

      if (method === 'PUT') {
        const body = await readBody(req);
        const { errors, exam } = validateExam(body);

        if (errors.length > 0) {
          sendJson(res, 400, { message: 'Dados invalidos.', errors });
          return;
        }

        exams[examIndex] = {
          ...exams[examIndex],
          ...exam,
        };

        sendJson(res, 200, exams[examIndex]);
        return;
      }

      if (method === 'DELETE') {
        exams.splice(examIndex, 1);
        sendNoContent(res);
        return;
      }
    }
  }

  sendJson(res, 404, { message: 'Rota nao encontrada.' });
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(error => {
    const statusCode = error.message === 'JSON invalido.' ? 400 : 500;
    sendJson(res, statusCode, { message: error.message || 'Erro interno.' });
  });
});

server.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
  console.log(`Swagger disponivel em http://localhost:${PORT}/docs`);
});
