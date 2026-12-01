import express from 'express';
import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const app = express();
const PORT = process.env.PORT || 3000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = process.env.DATABASE_PATH ||
  path.join(__dirname, 'data', 'estoque.sqlite');
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
let db;
function salvarBanco() {
  const dados = db.export();

  fs.mkdirSync(path.dirname(DB_PATH), {
    recursive: true
  });

  fs.writeFileSync(DB_PATH, Buffer.from(dados));
}
function consultarProdutos() {
  const consulta = db.prepare(
    'SELECT * FROM produtos ORDER BY id DESC'
  );

  const produtos = [];

  while (consulta.step()) {
    produtos.push(consulta.getAsObject());
  }

  consulta.free();

  return produtos;
}
app.get('/api/produtos', (req, res) => {
  try {
    const produtos = consultarProdutos();
    res.json(produtos);
  } catch (erro) {
    res.status(500).json({
      mensagem: 'Erro ao consultar produtos.'
    });
  }
});
app.post('/api/produtos', (req, res) => {
  try {
    const { nome, categoria, quantidade } = req.body;

    const qtd = Number(quantidade);

    if (
      !nome ||
      !categoria ||
      !Number.isInteger(qtd) ||
      qtd < 0
    ) {
      return res.status(400).json({
        mensagem: 'Preencha os dados corretamente.'
      });
    }

    db.run(
      `INSERT INTO produtos (nome, categoria, quantidade)
       VALUES (?, ?, ?)`,
      [nome.trim(), categoria.trim(), qtd]
    );

    salvarBanco();

    res.status(201).json({
      mensagem: 'Produto cadastrado com sucesso!'
    });

  } catch (erro) {
    res.status(500).json({
      mensagem: 'Erro ao cadastrar produto.'
    });
  }
});
app.post('/api/produtos/:id/movimentacao', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { tipo, quantidade } = req.body;

    const qtd = Number(quantidade);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      !Number.isInteger(qtd) ||
      qtd <= 0 ||
      !['entrada', 'saida'].includes(tipo)
    ) {
      return res.status(400).json({
        mensagem: 'Dados da movimentacao invalidos.'
      });
    }
    const produto = db.exec(
      'SELECT id FROM produtos WHERE id = ' + id
    );

    if (produto.length === 0 || produto[0].values.length === 0) {
      return res.status(404).json({
        mensagem: 'Produto nao encontrado.'
      });
    }
    const valor = tipo === 'entrada' ? qtd : -qtd;
    db.run(
      `UPDATE produtos
       SET quantidade = quantidade + ?
       WHERE id = ?
       AND quantidade + ? >= 0`,
      [valor, id, valor]
    );

    if (db.getRowsModified() === 0) {
      return res.status(400).json({
        mensagem: 'Estoque insuficiente para realizar a saida.'
      });
    }

    salvarBanco();

    res.json({
      mensagem: 'Movimentacao realizada com sucesso!'
    });

  } catch (erro) {
    res.status(500).json({
      mensagem: 'Erro ao realizar movimentacao.'
    });
  }
});
async function iniciarServidor() {
  try {
    const SQL = await initSqlJs({
      locateFile: (arquivo) =>
        path.join(
          __dirname,
          'node_modules',
          'sql.js',
          'dist',
          arquivo
        )
    });
    if (fs.existsSync(DB_PATH)) {
      const arquivo = fs.readFileSync(DB_PATH);
      db = new SQL.Database(new Uint8Array(arquivo));
    } else {
      db = new SQL.Database();
    }
    db.run(`
      CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        categoria TEXT NOT NULL,
        quantidade INTEGER NOT NULL CHECK (quantidade >= 0)
      )
    `);
    salvarBanco();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Servidor rodando na porta ${PORT}`);
    });

  } catch (erro) {
    console.error('Erro ao iniciar o sistema:', erro);
    process.exit(1);
  }
}

iniciarServidor();
