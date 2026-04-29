# API de Controle de Exames e Consultas e Consultas

API simples em JavaScript com Node.js para cadastro, login e Controle de Exames e Consultas ou consultas a realizar.

Os dados sao mantidos somente em memoria. Ao reiniciar a aplicacao, usuarios, sessoes e exames cadastrados sao perdidos.

## Como executar

```bash
npm start
```

A API roda por padrao em `http://localhost:3000`.

## Paginas web

A aplicacao tambem possui paginas web simples, com layout preto e verde, servidas pela propria API.

- Login: `http://localhost:3000/login`
- Cadastro de usuario: `http://localhost:3000/cadastro`
- Cadastro e listagem de exames/consultas: `http://localhost:3000/app/exames`
- Edicao de exame/consulta: `http://localhost:3000/app/exames/editar?id=<id-do-exame>`

Fluxo das paginas:

- A pagina de cadastro cria um usuario usando a rota `POST /usuarios`.
- A pagina de login autentica o usuario usando a rota `POST /login`.
- Apos o login, o token retornado pela API e salvo no `localStorage` do navegador.
- A pagina de exames usa esse token para listar, cadastrar e excluir exames ou consultas.
- A opcao de editar abre uma nova pagina com os dados do exame selecionado e envia as alteracoes para `PUT /exames/{id}`.
- A opcao de excluir remove o exame selecionado usando `DELETE /exames/{id}`.

As validacoes dos formularios seguem as mesmas regras da API:

- Cadastro de usuario: nome, idade, email e senha obrigatorios.
- Login: email e senha obrigatorios, com validacao de formato e tamanho.
- Exames/consultas: data, horario, nome, medico e instituicao obrigatorios.
- A data do exame ou consulta deve ser valida, estar no formato `dd/mm/aaaa` e ser igual a data atual ou uma data futura.
- Somente o usuario autenticado pode listar, editar ou excluir os exames que ele mesmo cadastrou.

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
