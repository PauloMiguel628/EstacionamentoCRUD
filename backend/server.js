const express = require('express');
const cors = require('cors');
const db = require('./database');

const app = express();
app.use(cors());
app.use(express.json());

// Definição das Vagas do Estacionamento
const VAGAS_COMUNS = ['C1', 'C2', 'C3', 'C4', 'C5'];
const VAGAS_PRIORITARIAS = ['P1', 'P2'];

// 1. Cadastrar Veículo
app.post('/veiculos', (req, res) => {
    const { placa, modelo, tipo } = req.body;
    db.run(`INSERT INTO Veiculo (placa, modelo, tipo) VALUES (?, ?, ?)`, 
        [placa, modelo, tipo], 
        function(err) {
            if (err) return res.status(400).json({ erro: 'Erro ao cadastrar ou placa já existe.' });
            res.json({ mensagem: 'Veículo cadastrado!', id: this.lastID });
    });
});

// 2. Registrar Entrada
app.post('/entrada', (req, res) => {
    const { placa } = req.body;

    // Busca o veículo
    db.get(`SELECT * FROM Veiculo WHERE placa = ?`, [placa], (err, veiculo) => {
        if (!veiculo) return res.status(404).json({ erro: 'Veículo não encontrado. Cadastre-o primeiro.' });

        // Verifica se já está estacionado
        db.get(`SELECT * FROM Estacionamento WHERE veiculo_id = ? AND hora_saida IS NULL`, [veiculo.id], (err, est) => {
            if (est) return res.status(400).json({ erro: 'Veículo já está no estacionamento.' });

            // Busca vagas ocupadas
            db.all(`SELECT vaga FROM Estacionamento WHERE hora_saida IS NULL`, [], (err, ocupadas) => {
                const vagasOcupadas = ocupadas.map(o => o.vaga);
                let vagaLivre = null;

                // Lógica de distribuição de vagas
                if (veiculo.tipo === 'prioritario') {
                    vagaLivre = VAGAS_PRIORITARIAS.find(v => !vagasOcupadas.includes(v)) || 
                                VAGAS_COMUNS.find(v => !vagasOcupadas.includes(v));
                } else {
                    vagaLivre = VAGAS_COMUNS.find(v => !vagasOcupadas.includes(v));
                }

                if (!vagaLivre) return res.status(400).json({ erro: 'Não há vagas disponíveis para este veículo.' });

                // Registra entrada
                db.run(`INSERT INTO Estacionamento (veiculo_id, vaga, hora_entrada) VALUES (?, ?, datetime('now', 'localtime'))`, 
                    [veiculo.id, vagaLivre], 
                    function(err) {
                        res.json({ mensagem: `Entrada liberada na vaga ${vagaLivre}.` });
                });
            });
        });
    });
});

// 3. Registrar Saída e Verificar Tempo (> 4h)
app.post('/saida', (req, res) => {
    const { placa } = req.body;

    db.get(`
        SELECT e.id, e.hora_entrada 
        FROM Estacionamento e 
        JOIN Veiculo v ON e.veiculo_id = v.id 
        WHERE v.placa = ? AND e.hora_saida IS NULL
    `, [placa], (err, registro) => {
        if (!registro) return res.status(400).json({ erro: 'Veículo não encontrado no estacionamento (Sem registro de entrada).' });

        const horaSaida = new Date();
        const horaEntrada = new Date(registro.hora_entrada);
        const horasPermanencia = Math.abs(horaSaida - horaEntrada) / 36e5; // Converte ms para horas
        
        let aviso = null;
        if (horasPermanencia > 4) {
            aviso = 'Atenção: O veículo permaneceu mais de 4 horas no estacionamento.';
        }

        db.run(`UPDATE Estacionamento SET hora_saida = datetime('now', 'localtime') WHERE id = ?`, [registro.id], function(err) {
            res.json({ mensagem: 'Saída registrada com sucesso!', aviso });
        });
    });
});

// 4. Exibir Status das Vagas e Veículos Estacionados
app.get('/status', (req, res) => {
    db.all(`
        SELECT v.placa, v.modelo, v.tipo, e.vaga, e.hora_entrada 
        FROM Estacionamento e
        JOIN Veiculo v ON e.veiculo_id = v.id
        WHERE e.hora_saida IS NULL
    `, [], (err, estacionados) => {
        const vagasOcupadas = estacionados.map(e => e.vaga);
        const totais = [...VAGAS_COMUNS, ...VAGAS_PRIORITARIAS];
        const vagasLivres = totais.filter(v => !vagasOcupadas.includes(v)).length;

        res.json({ vagasLivres, estacionados });
    });
});

// 5. Consulta SQL Solicitada (Total do dia)
app.get('/relatorio', (req, res) => {
    const sql = `
        SELECT COUNT(DISTINCT veiculo_id) AS total_veiculos_dia 
        FROM Estacionamento 
        WHERE date(hora_entrada) = date('now', 'localtime');
    `;
    db.get(sql, [], (err, row) => {
        res.json({ total_veiculos_dia: row.total_veiculos_dia });
    });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));