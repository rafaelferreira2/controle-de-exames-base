# API de Controle de Exames e Consultas

API simples em JavaScript com Node.js para cadastro, login e controle de exames ou consultas a realizar.

Os dados sao mantidos somente em memoria. Ao reiniciar a aplicacao, usuarios, sessoes e exames cadastrados sao perdidos.

## Como executar

```bash
npm start
```

A API roda por padrao em `http://localhost:3000`.

Paginas:

- Login: `http://localhost:3000/login`
- Cadastro: `http://localhost:3000/cadastro`
- Exames e consultas: `http://localhost:3000/app/exames`

Swagger:

- Interface: `http://localhost:3000/docs`
- JSON: `http://localhost:3000/swagger.json`

## Rotas

- `GET /health`
- `POST /usuarios`
- `POST /login`
- `GET /exames`
- `POST /exames`
- `GET /exames/{id}`
- `PUT /exames/{id}`
- `DELETE /exames/{id}`

As rotas de exames exigem autenticacao com o header:

```http
Authorization: Bearer <token>
```

## Exemplos

Cadastro de usuario:

```json
{
  "nome": "Maria Silva",
  "idade": 32,
  "email": "maria@email.com",
  "senha": "Senha@123"
}
```

Login:

```json
{
  "email": "maria@email.com",
  "senha": "Senha@123"
}
```

Cadastro de exame ou consulta:

```json
{
  "data": "31/12/2099",
  "horario": "12:45",
  "nome": "Consulta cardiologia 1",
  "medico": "Joao Souza",
  "instituicao": "Hospital Central"
}
```

A data do exame ou consulta deve ser igual a data atual ou uma data futura.
