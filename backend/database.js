const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Cria o arquivo do banco de dados na pasta backend
const dbPath = path.resolve(__dirname, 'estacionamento.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco de dados:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
    }
});

// Criação das tabelas conforme a estrutura mínima exigida
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS Veiculo (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            placa TEXT UNIQUE NOT NULL,
            modelo TEXT NOT NULL,
            tipo TEXT NOT NULL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS Estacionamento (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            veiculo_id INTEGER,
            vaga TEXT NOT NULL,
            hora_entrada DATETIME NOT NULL,
            hora_saida DATETIME,
            FOREIGN KEY (veiculo_id) REFERENCES Veiculo(id)
        )
    `);
});

module.exports = db;