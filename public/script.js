// Seleciona os elementos da pagina
const formProduto = document.getElementById('formProduto');
const listaProdutos = document.getElementById('listaProdutos');
const mensagem = document.getElementById('mensagem');

// Funcao para mostrar mensagens
function mostrarMensagem(texto) {
    mensagem.textContent = texto;

    setTimeout(() => {
        mensagem.textContent = '';
    }, 3000);
}

// Funcao para consultar os produtos
async function carregarProdutos() {

    try {
        const resposta = await fetch('/api/produtos');

        const produtos = await resposta.json();

        listaProdutos.innerHTML = '';

        produtos.forEach(produto => {

            const linha = document.createElement('tr');

            const id = document.createElement('td');
            const nome = document.createElement('td');
            const categoria = document.createElement('td');
            const quantidade = document.createElement('td');
            const acoes = document.createElement('td');

            id.textContent = produto.id;
            nome.textContent = produto.nome;
            categoria.textContent = produto.categoria;
            quantidade.textContent = produto.quantidade;

            // Botao de entrada
            const botaoEntrada = document.createElement('button');

            botaoEntrada.textContent = 'Entrada';
            botaoEntrada.className = 'entrada';

            botaoEntrada.addEventListener('click', () => {
                movimentarProduto(produto.id, 'entrada');
            });

            // Botao de saida
            const botaoSaida = document.createElement('button');

            botaoSaida.textContent = 'Saida';
            botaoSaida.className = 'saida';

            botaoSaida.addEventListener('click', () => {
                movimentarProduto(produto.id, 'saida');
            });

            acoes.appendChild(botaoEntrada);
            acoes.appendChild(botaoSaida);

            linha.appendChild(id);
            linha.appendChild(nome);
            linha.appendChild(categoria);
            linha.appendChild(quantidade);
            linha.appendChild(acoes);

            listaProdutos.appendChild(linha);
        });

    } catch (erro) {
        mostrarMensagem('Erro ao carregar os produtos.');
    }
}

// Funcao para cadastrar produto
formProduto.addEventListener('submit', async (evento) => {

    evento.preventDefault();

    const nome = document.getElementById('nome').value.trim();

    const categoria = document.getElementById('categoria').value.trim();

    const quantidade = Number(
        document.getElementById('quantidade').value
    );

    if (
        nome === '' ||
        categoria === '' ||
        !Number.isInteger(quantidade) ||
        quantidade < 0
    ) {
        mostrarMensagem('Preencha os campos corretamente.');
        return;
    }

    try {
        const resposta = await fetch('/api/produtos', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                nome,
                categoria,
                quantidade
            })
        });

        const resultado = await resposta.json();

        mostrarMensagem(resultado.mensagem);

        if (resposta.ok) {
            formProduto.reset();
            carregarProdutos();
        }

    } catch (erro) {
        mostrarMensagem('Erro ao cadastrar produto.');
    }

});

// Funcao para registrar entrada ou saida
async function movimentarProduto(id, tipo) {

    const quantidade = Number(
        prompt('Digite a quantidade da movimentacao:')
    );

    if (
        !Number.isInteger(quantidade) ||
        quantidade <= 0
    ) {
        mostrarMensagem('Digite uma quantidade valida.');
        return;
    }

    try {
        const resposta = await fetch(
            `/api/produtos/${id}/movimentacao`,
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    tipo,
                    quantidade
                })
            }
        );

        const resultado = await resposta.json();

        mostrarMensagem(resultado.mensagem);

        if (resposta.ok) {
            carregarProdutos();
        }

    } catch (erro) {
        mostrarMensagem('Erro ao realizar movimentacao.');
    }
}

// Carrega os produtos ao abrir o sistema
carregarProdutos();