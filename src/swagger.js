const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'API de Controle de Exames e Consultas e Consultas',
    version: '1.0.0',
    description:
      'API simples em Node.js para cadastro, login e Controle de Exames e Consultas ou consultas. Os dados sao salvos somente em memoria.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Servidor local',
    },
  ],
  tags: [
    { name: 'Sistema' },
    { name: 'Usuarios' },
    { name: 'Autenticacao' },
    { name: 'Exames e consultas' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'Token',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Dados invalidos.' },
          errors: {
            type: 'array',
            items: { type: 'string' },
            example: ['nome deve ter entre 3 e 100 caracteres.'],
          },
        },
      },
      UserCreate: {
        type: 'object',
        required: ['nome', 'idade', 'email', 'senha'],
        properties: {
          nome: {
            type: 'string',
            minLength: 3,
            maxLength: 100,
            pattern: '^[\\p{L}\\s]+$',
            example: 'Maria Silva',
          },
          idade: {
            type: 'integer',
            minimum: 0,
            maximum: 999,
            example: 32,
          },
          email: {
            type: 'string',
            format: 'email',
            minLength: 9,
            maxLength: 64,
            example: 'maria@email.com',
          },
          senha: {
            type: 'string',
            minLength: 6,
            maxLength: 12,
            example: 'Senha@123',
          },
        },
      },
      UserPublic: {
        type: 'object',
        properties: {
          id: { type: 'string', example: '7b6a0d25-29f7-4a30-a73a-3b040b8d6aa0' },
          nome: { type: 'string', example: 'Maria Silva' },
          idade: { type: 'integer', example: 32 },
          email: { type: 'string', example: 'maria@email.com' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'senha'],
        properties: {
          email: { type: 'string', format: 'email', example: 'maria@email.com' },
          senha: { type: 'string', example: 'Senha@123' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          token: { type: 'string', example: 'e05387ef9f9c45e5846e3aebc2df75b4' },
          usuario: { $ref: '#/components/schemas/UserPublic' },
        },
      },
      ExamCreate: {
        type: 'object',
        required: ['data', 'horario', 'nome', 'medico', 'instituicao'],
        properties: {
          data: {
            type: 'string',
            description: 'Data valida no formato dd/mm/aaaa. Deve ser igual a data atual ou uma data futura.',
            pattern: '^\\d{2}/\\d{2}/\\d{4}$',
            example: '31/12/2099',
          },
          horario: {
            type: 'string',
            pattern: '^([01]\\d|2[0-3]):[0-5]\\d$',
            example: '12:45',
          },
          nome: {
            type: 'string',
            minLength: 3,
            maxLength: 100,
            pattern: '^[\\p{L}\\p{N}\\s]+$',
            example: 'Consulta cardiologia 1',
          },
          medico: {
            type: 'string',
            minLength: 3,
            maxLength: 100,
            pattern: '^[\\p{L}\\s]+$',
            example: 'Joao Souza',
          },
          instituicao: {
            type: 'string',
            minLength: 3,
            maxLength: 100,
            pattern: '^[\\p{L}\\s]+$',
            example: 'Hospital Central',
          },
        },
      },
      Exam: {
        allOf: [
          { $ref: '#/components/schemas/ExamCreate' },
          {
            type: 'object',
            properties: {
              id: { type: 'string', example: 'a51e6bd6-0dfa-4307-b983-7a41edb7792f' },
              usuarioId: { type: 'string', example: '7b6a0d25-29f7-4a30-a73a-3b040b8d6aa0' },
            },
          },
        ],
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica se a API esta ativa',
        responses: {
          200: {
            description: 'API ativa',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { status: { type: 'string', example: 'ok' } },
                },
              },
            },
          },
        },
      },
    },
    '/usuarios': {
      post: {
        tags: ['Usuarios'],
        summary: 'Cadastra um usuario',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UserCreate' },
            },
          },
        },
        responses: {
          201: {
            description: 'Usuario cadastrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/UserPublic' },
              },
            },
          },
          400: {
            description: 'Dados invalidos',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'Email ja cadastrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/login': {
      post: {
        tags: ['Autenticacao'],
        summary: 'Realiza login e retorna um token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' },
            },
          },
        },
        responses: {
          200: {
            description: 'Login realizado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginResponse' },
              },
            },
          },
          401: {
            description: 'Credenciais invalidas',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
        },
      },
    },
    '/exames': {
      get: {
        tags: ['Exames e consultas'],
        summary: 'Lista exames ou consultas do usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Lista de exames ou consultas',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Exam' },
                },
              },
            },
          },
          401: { description: 'Token ausente ou invalido' },
        },
      },
      post: {
        tags: ['Exames e consultas'],
        summary: 'Cadastra um exame ou consulta',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ExamCreate' },
            },
          },
        },
        responses: {
          201: {
            description: 'Exame ou consulta cadastrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Exam' },
              },
            },
          },
          400: { description: 'Dados invalidos' },
          401: { description: 'Token ausente ou invalido' },
        },
      },
    },
    '/exames/{id}': {
      get: {
        tags: ['Exames e consultas'],
        summary: 'Busca um exame ou consulta do usuario autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'Exame ou consulta encontrado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Exam' },
              },
            },
          },
          401: { description: 'Token ausente ou invalido' },
          404: { description: 'Exame ou consulta nao encontrado' },
        },
      },
      put: {
        tags: ['Exames e consultas'],
        summary: 'Edita um exame ou consulta do usuario autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ExamCreate' },
            },
          },
        },
        responses: {
          200: {
            description: 'Exame ou consulta editado',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Exam' },
              },
            },
          },
          400: { description: 'Dados invalidos' },
          401: { description: 'Token ausente ou invalido' },
          404: { description: 'Exame ou consulta nao encontrado' },
        },
      },
      delete: {
        tags: ['Exames e consultas'],
        summary: 'Exclui um exame ou consulta do usuario autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          204: { description: 'Exame ou consulta excluido' },
          401: { description: 'Token ausente ou invalido' },
          404: { description: 'Exame ou consulta nao encontrado' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;
