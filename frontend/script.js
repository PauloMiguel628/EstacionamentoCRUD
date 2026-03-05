const URL_API = 'http://localhost:3000';

// Atualiza o painel principal
async function atualizarStatus() {
    const res = await fetch(`${URL_API}/status`);
    const data = await res.json();
    
    document.getElementById('vagasLivres').textContent = data.vagasLivres;
    
    const lista = document.getElementById('listaEstacionados');
    lista.innerHTML = '';
    data.estacionados.forEach(v => {
        const li = document.createElement('li');
        li.textContent = `Vaga ${v.vaga} - ${v.placa} (${v.modelo}) - Entrada: ${new Date(v.hora_entrada).toLocaleTimeString()}`;
        lista.appendChild(li);
    });
}

// Mostrar mensagens na tela
function mostrarMensagem(texto, cor) {
    const msg = document.getElementById('mensagem');
    msg.textContent = texto;
    msg.style.color = cor;
    setTimeout(() => msg.textContent = '', 5000);
}

// Evento: Cadastrar Veículo
document.getElementById('formCadastro').addEventListener('submit', async (e) => {
    e.preventDefault();
    const placa = document.getElementById('cadPlaca').value;
    const modelo = document.getElementById('cadModelo').value;
    const tipo = document.getElementById('cadTipo').value;

    const res = await fetch(`${URL_API}/veiculos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placa, modelo, tipo })
    });
    const data = await res.json();
    
    if (res.ok) {
        alert('Veículo cadastrado com sucesso!');
        document.getElementById('formCadastro').reset();
    } else {
        alert(data.erro);
    }
});

// Evento: Registrar Entrada
document.getElementById('btnEntrada').addEventListener('click', async () => {
    const placa = document.getElementById('movPlaca').value;
    if(!placa) return alert('Digite a placa!');

    const res = await fetch(`${URL_API}/entrada`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placa })
    });
    const data = await res.json();

    if (res.ok) {
        mostrarMensagem(data.mensagem, 'green');
        atualizarStatus();
    } else {
        mostrarMensagem(data.erro, 'red');
    }
});

// Evento: Registrar Saída
document.getElementById('btnSaida').addEventListener('click', async () => {
    const placa = document.getElementById('movPlaca').value;
    if(!placa) return alert('Digite a placa!');

    const res = await fetch(`${URL_API}/saida`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placa })
    });
    const data = await res.json();

    if (res.ok) {
        mostrarMensagem(data.mensagem, 'blue');
        if (data.aviso) alert(data.aviso); // Exibe alerta se > 4 horas
        atualizarStatus();
    } else {
        mostrarMensagem(data.erro, 'red');
    }
});

// Evento: Relatório SQL
document.getElementById('btnRelatorio').addEventListener('click', async () => {
    const res = await fetch(`${URL_API}/relatorio`);
    const data = await res.json();
    alert(`Total de veículos que entraram hoje: ${data.total_veiculos_dia}`);
});

// Carrega o status ao abrir a página
atualizarStatus();