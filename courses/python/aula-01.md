# Aula 1 · Como o computador funciona: hardware, bits e bytes

## Aula 1
### Como o computador funciona: hardware, bits e bytes

Antes de escrever a primeira linha de Python, você precisa saber **para quem** está escrevendo. O programa é uma ordem, e quem executa a ordem é uma máquina física, com peças, limites e uma linguagem própria.

Ao final desta aula, você deve conseguir:

- explicar o modelo **entrada → processamento → saída**;
- descrever a **arquitetura de von Neumann** e o papel da **CPU**, da **memória** e dos **barramentos**;
- entender a **hierarquia de memória** (registrador, cache, RAM, SSD);
- explicar **por que o computador usa binário**;
- converter números entre **decimal, binário e hexadecimal**;
- entender **bit, byte** e seus múltiplos;
- saber como **texto, imagem e instruções** viram números;
- rodar seus **primeiros comandos Python** para ver o binário por dentro.

:::dica Como estudar
Toque na lateral direita para avançar e na esquerda para voltar. Os termos em **negrito** vão para o glossário no fim da aula. Não decore: entenda a ideia e volte ao glossário quando precisar.
:::

===

## O que é um computador?

**Computador** é uma máquina que recebe **dados**, executa **instruções** sobre eles e devolve um **resultado**. Tudo o que ele faz, de uma planilha a um jogo, se encaixa num modelo simples:

```svg
<svg viewBox="0 0 420 330" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="18">
  <defs><marker id="a1" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#9B2C34"/></marker></defs>
  <rect x="10" y="10" width="190" height="80" rx="12" fill="#FBE8E6" stroke="#E5484D" stroke-width="2"/>
  <text x="105" y="44" text-anchor="middle" font-weight="bold" fill="#2B2526">ENTRADA</text>
  <text x="105" y="70" text-anchor="middle" font-size="14" fill="#2B2526">teclado, sensor, arquivo</text>
  <rect x="220" y="10" width="190" height="80" rx="12" fill="#FBE8E6" stroke="#E5484D" stroke-width="2"/>
  <text x="315" y="44" text-anchor="middle" font-weight="bold" fill="#2B2526">SAÍDA</text>
  <text x="315" y="70" text-anchor="middle" font-size="14" fill="#2B2526">tela, impressora, rede</text>
  <rect x="85" y="130" width="250" height="80" rx="12" fill="#E5484D"/>
  <text x="210" y="164" text-anchor="middle" font-weight="bold" fill="#fff">PROCESSAMENTO</text>
  <text x="210" y="190" text-anchor="middle" font-size="14" fill="#fff">a CPU executa instruções</text>
  <rect x="85" y="245" width="250" height="75" rx="12" fill="#fff" stroke="#9B2C34" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="210" y="277" text-anchor="middle" font-weight="bold" fill="#2B2526">ARMAZENAMENTO</text>
  <text x="210" y="302" text-anchor="middle" font-size="14" fill="#2B2526">memória e disco</text>
  <line x1="105" y1="90" x2="150" y2="125" stroke="#9B2C34" stroke-width="3" marker-end="url(#a1)"/>
  <line x1="270" y1="128" x2="310" y2="95" stroke="#9B2C34" stroke-width="3" marker-end="url(#a1)"/>
  <line x1="190" y1="210" x2="190" y2="240" stroke="#9B2C34" stroke-width="3" marker-end="url(#a1)"/>
  <line x1="230" y1="243" x2="230" y2="215" stroke="#9B2C34" stroke-width="3" marker-end="url(#a1)"/>
</svg>
```

Esse é o **modelo IPO** (*Input, Process, Output*). Todo programa que você vai escrever segue esse desenho: **ler** dados, **transformar** dados e **mostrar ou gravar** o resultado.

:::exemplo No seu dia a dia
Um painel de custo de manutenção: a **entrada** é a planilha de ordens de serviço; o **processamento** soma o custo por equipamento; a **saída** é o gráfico; o **armazenamento** guarda o arquivo para o próximo mês.
:::

===

## Hardware e software

- **Hardware** é a parte física: peças, circuitos, cabos. Você pode tocar.
- **Software** é a parte lógica: programas, ou seja, **sequências de instruções** que dizem ao hardware o que fazer. Você não pode tocar, só executar.
- **Firmware** fica no meio: software gravado dentro do próprio hardware, como a **BIOS/UEFI** da placa-mãe, que dá a partida no computador.

:::conceito Programa e processo
**Programa** é o arquivo parado no disco, com as instruções. **Processo** é o programa **em execução**, carregado na memória e usando a CPU. Abrir o Excel duas vezes = um programa, dois processos.
:::

> Programar é escrever software: uma lista de instruções precisas o bastante para que uma máquina, que não pensa, execute sem errar.

===

## A arquitetura de von Neumann

Quase todo computador atual segue um projeto descrito em **1945** por John von Neumann. A ideia central: **instruções e dados ficam na mesma memória**, e a CPU busca os dois por ali.

```svg
<svg viewBox="0 0 420 470" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="18">
  <rect x="10" y="10" width="400" height="190" rx="14" fill="#FBE8E6" stroke="#E5484D" stroke-width="2"/>
  <text x="210" y="38" text-anchor="middle" font-weight="bold" fill="#9B2C34">CPU (processador)</text>
  <rect x="25" y="52" width="180" height="70" rx="10" fill="#E5484D"/>
  <text x="115" y="82" text-anchor="middle" fill="#fff" font-weight="bold">UC</text>
  <text x="115" y="106" text-anchor="middle" fill="#fff" font-size="13">Unidade de Controle</text>
  <rect x="215" y="52" width="180" height="70" rx="10" fill="#E5484D"/>
  <text x="305" y="82" text-anchor="middle" fill="#fff" font-weight="bold">ULA</text>
  <text x="305" y="106" text-anchor="middle" fill="#fff" font-size="13">Lógica e Aritmética</text>
  <rect x="25" y="132" width="370" height="55" rx="10" fill="#fff" stroke="#9B2C34" stroke-width="2"/>
  <text x="210" y="156" text-anchor="middle" font-weight="bold" fill="#2B2526">Registradores</text>
  <text x="210" y="177" text-anchor="middle" font-size="13" fill="#2B2526">PC · IR · uso geral</text>
  <line x1="210" y1="200" x2="210" y2="225" stroke="#9B2C34" stroke-width="5"/>
  <rect x="10" y="225" width="400" height="40" rx="8" fill="#9B2C34"/>
  <text x="210" y="251" text-anchor="middle" fill="#fff" font-weight="bold" font-size="16">BARRAMENTOS: endereço · dados · controle</text>
  <line x1="120" y1="265" x2="120" y2="290" stroke="#9B2C34" stroke-width="5"/>
  <line x1="330" y1="265" x2="330" y2="290" stroke="#9B2C34" stroke-width="5"/>
  <rect x="10" y="290" width="240" height="170" rx="14" fill="#fff" stroke="#E5484D" stroke-width="2"/>
  <text x="130" y="316" text-anchor="middle" font-weight="bold" fill="#9B2C34">Memória (RAM)</text>
  <rect x="25" y="330" width="210" height="55" rx="8" fill="#FBE8E6"/>
  <text x="130" y="363" text-anchor="middle" fill="#2B2526" font-weight="bold">Instruções</text>
  <rect x="25" y="395" width="210" height="55" rx="8" fill="#FBE8E6"/>
  <text x="130" y="428" text-anchor="middle" fill="#2B2526" font-weight="bold">Dados</text>
  <rect x="265" y="290" width="145" height="170" rx="14" fill="#fff" stroke="#9B2C34" stroke-width="2"/>
  <text x="337" y="360" text-anchor="middle" font-weight="bold" fill="#2B2526">Entrada</text>
  <text x="337" y="384" text-anchor="middle" font-weight="bold" fill="#2B2526">e Saída</text>
  <text x="337" y="410" text-anchor="middle" font-size="13" fill="#2B2526">(E/S)</text>
</svg>
```

| Bloco | Função |
|---|---|
| **UC** (Unidade de Controle) | Busca a próxima instrução, decodifica e coordena as outras partes. É o "encarregado". |
| **ULA** (Unidade Lógica e Aritmética) | Faz as contas (soma, subtração) e as comparações (maior, igual, E, OU). |
| **Registradores** | Memórias minúsculas dentro da CPU, as mais rápidas que existem. O **PC** (*Program Counter*) guarda o endereço da próxima instrução. |
| **Memória principal (RAM)** | Guarda o programa em execução e seus dados. |
| **Barramentos** | As "vias" que ligam tudo: um leva o **endereço**, outro o **dado**, outro os sinais de **controle**. |
| **E/S** | Conversa com o mundo externo: teclado, tela, disco, rede. |

===

## As peças reais e uma analogia de oficina

| Peça | O que é | Na oficina |
|---|---|---|
| **CPU** | Processador. Executa instruções, bilhões por segundo. | O mecânico que executa a ordem de serviço. |
| **RAM** | Memória de trabalho, rápida e **volátil** (apaga ao desligar). | A bancada: só fica ali o que está em uso agora. |
| **SSD / HD** | Armazenamento **não volátil**, grande e mais lento. | O almoxarifado: guarda tudo, mas buscar demora. |
| **Placa-mãe** | A placa que conecta todas as peças e contém os barramentos. | O galpão com as vias internas. |
| **GPU** | Processador gráfico, faz milhares de contas simples em paralelo. | Uma equipe grande fazendo a mesma tarefa repetitiva. |
| **Fonte** | Converte a energia da tomada para as tensões das peças. | A subestação. |

:::conceito Clock e núcleos
O **clock** é o "pulso" que sincroniza a CPU, medido em **GHz** (bilhões de ciclos por segundo). Uma CPU de 3 GHz dá 3 bilhões de pulsos por segundo. **Núcleos** (*cores*) são CPUs completas dentro do mesmo chip: 8 núcleos = 8 mecânicos trabalhando ao mesmo tempo.
:::

Quando você roda um programa Python, ele sai do **almoxarifado** (disco), é colocado na **bancada** (RAM) e o **mecânico** (CPU) executa as instruções uma a uma.

===

## A hierarquia de memória

Existe uma regra física: **memória rápida é cara e pequena; memória grande é barata e lenta**. Por isso o computador usa várias camadas.

```svg
<svg viewBox="0 0 420 330" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="17">
  <polygon points="210,10 260,70 160,70" fill="#9B2C34"/>
  <text x="210" y="62" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">Registr.</text>
  <polygon points="160,74 260,74 305,134 115,134" fill="#C2453F"/>
  <text x="210" y="111" text-anchor="middle" fill="#fff" font-weight="bold">Cache</text>
  <polygon points="115,138 305,138 350,198 70,198" fill="#E5484D"/>
  <text x="210" y="175" text-anchor="middle" fill="#fff" font-weight="bold">RAM</text>
  <polygon points="70,202 350,202 395,262 25,262" fill="#F4A3A6"/>
  <text x="210" y="239" text-anchor="middle" fill="#2B2526" font-weight="bold">SSD / HD</text>
  <text x="210" y="292" text-anchor="middle" fill="#2B2526" font-size="15">↑ topo: mais rápida, menor, mais cara</text>
  <text x="210" y="318" text-anchor="middle" fill="#2B2526" font-size="15">↓ base: maior, mais barata, mais lenta</text>
</svg>
```

| Camada | Tamanho típico | Tempo de acesso aproximado |
|---|---|---|
| Registradores | bytes | menos de 1 nanossegundo |
| Cache L1 | dezenas de KB | ~1 ns |
| Cache L3 | dezenas de MB | ~10 ns |
| RAM | 8 a 64 GB | ~100 ns |
| SSD | centenas de GB a TB | ~100 000 ns (0,1 ms) |
| HD mecânico | TB | ~10 000 000 ns (10 ms) |

:::atencao Por que isso importa para o programador
Ler um dado do disco pode ser **100 mil vezes mais lento** do que ler da RAM. É por isso que, mais adiante, você vai aprender a carregar uma planilha **uma vez** para a memória e trabalhar nela, em vez de abrir o arquivo a cada linha.
:::

===

## Por que o computador usa binário?

A CPU é feita de **transistores**: chaves eletrônicas microscópicas, sem partes móveis. Um processador moderno tem **bilhões** delas. Cada chave só tem dois estados confiáveis:

- **conduzindo** (tensão alta) → representa **1**;
- **não conduzindo** (tensão baixa) → representa **0**.

Distinguir só dois níveis de tensão é muito mais seguro contra ruído do que tentar distinguir dez. Por isso a base do computador é a **base 2**: o **sistema binário**.

```svg
<svg viewBox="0 0 420 200" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif" font-size="17">
  <g transform="translate(10,10)">
    <text x="95" y="18" text-anchor="middle" font-weight="bold" fill="#2B2526">Aberta = 0</text>
    <line x1="0" y1="80" x2="60" y2="80" stroke="#2B2526" stroke-width="4"/>
    <line x1="60" y1="80" x2="120" y2="48" stroke="#2B2526" stroke-width="4"/>
    <line x1="130" y1="80" x2="190" y2="80" stroke="#2B2526" stroke-width="4"/>
    <circle cx="60" cy="80" r="6" fill="#2B2526"/><circle cx="130" cy="80" r="6" fill="#2B2526"/>
    <circle cx="95" cy="145" r="26" fill="#ddd" stroke="#2B2526" stroke-width="2"/>
    <text x="95" y="152" text-anchor="middle" font-weight="bold" font-size="22" fill="#2B2526">0</text>
  </g>
  <g transform="translate(220,10)">
    <text x="95" y="18" text-anchor="middle" font-weight="bold" fill="#2B2526">Fechada = 1</text>
    <line x1="0" y1="80" x2="190" y2="80" stroke="#E5484D" stroke-width="4"/>
    <circle cx="60" cy="80" r="6" fill="#E5484D"/><circle cx="130" cy="80" r="6" fill="#E5484D"/>
    <circle cx="95" cy="145" r="26" fill="#FFD166" stroke="#E5484D" stroke-width="3"/>
    <text x="95" y="152" text-anchor="middle" font-weight="bold" font-size="22" fill="#2B2526">1</text>
  </g>
</svg>
```

:::conceito Bit
**Bit** (*binary digit*) é a menor unidade de informação: um único 0 ou 1. Sozinho, diz pouco (sim/não, ligado/desligado). Juntando bits, representamos qualquer coisa.
:::

===

## O sistema binário

No **decimal** (base 10), cada posição vale 10 vezes a anterior: unidade, dezena, centena. No **binário** (base 2), cada posição vale **2 vezes** a anterior.

| Posição | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 0 |
|---|---|---|---|---|---|---|---|---|
| Peso (2ⁿ) | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| Bits de 13 | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 1 |

**Binário → decimal:** some os pesos onde há 1. Para 1101: 8 + 4 + 0 + 1 = **13**.

**Decimal → binário:** divida por 2 sucessivamente e leia os restos de baixo para cima.

:::exemplo Convertendo 13 para binário
- 13 ÷ 2 = 6, resto **1**
- 6 ÷ 2 = 3, resto **0**
- 3 ÷ 2 = 1, resto **1**
- 1 ÷ 2 = 0, resto **1**

Lendo os restos de baixo para cima: **1101**.
:::

:::dica Notação
Para não confundir, programadores marcam a base com um prefixo: `0b1101` é binário, `0x0D` é hexadecimal e `13` é decimal. O Python usa exatamente essa notação.
:::

===

## Bits, bytes e múltiplos

Um **byte** é um grupo de **8 bits**. Com 8 bits há 2⁸ = **256** combinações (de 0 a 255). O byte é a unidade básica de endereçamento da memória: cada byte da RAM tem um **endereço**.

| Unidade | Valor (padrão SI) | Valor binário (IEC) |
|---|---|---|
| 1 KB (quilobyte) | 1 000 bytes | 1 KiB = 1 024 bytes |
| 1 MB (megabyte) | 1 000 KB | 1 MiB = 1 024 KiB |
| 1 GB (gigabyte) | 1 000 MB | 1 GiB = 1 024 MiB |
| 1 TB (terabyte) | 1 000 GB | 1 TiB = 1 024 GiB |

:::atencao O "sumiço" do HD
O fabricante anuncia 1 TB = 1 000 000 000 000 bytes. O Windows divide por 1 024 três vezes e mostra cerca de **931 GB**. Nenhum espaço sumiu: são duas formas de contar.
:::

Outros termos que você vai ver:

- **Nibble**: 4 bits (meio byte), exatamente um dígito hexadecimal.
- **Word** (palavra): o tamanho que a CPU processa de uma vez. Nos PCs atuais, **64 bits**. É isso que significa "processador de 64 bits".

===

## Hexadecimal: o binário legível

Ler `11111111` é cansativo. O **hexadecimal** (base 16) usa os dígitos 0–9 e as letras A–F (A = 10 … F = 15). Cada dígito hexa representa **exatamente 4 bits**, então a conversão é direta:

| Binário | 0000 | 1001 | 1010 | 1111 |
|---|---|---|---|---|
| Hexa | 0 | 9 | A | F |
| Decimal | 0 | 9 | 10 | 15 |

Exemplo: `1111 1111` = `FF` = **255**.

Onde você já viu hexa sem saber:

- **cores** em telas e sites: `#E5484D` é o coral do Fólio (vermelho E5, verde 48, azul 4D);
- **endereços de memória** em mensagens de erro: `0x7ffd5e8a`;
- **endereço MAC** da placa de rede: `3C:52:82:1A:FF:09`.

===

## Tudo vira número

Se a máquina só entende 0 e 1, como ela guarda um texto, uma foto ou o próprio programa? A resposta: **codificação**, um acordo sobre qual número representa o quê.

| Informação | Como vira número |
|---|---|
| **Texto** | Cada caractere tem um código. No **ASCII**, `A` = 65, `a` = 97, `0` = 48. O **Unicode** amplia para todos os idiomas (`ç`, `ã`, emojis), e o **UTF-8** é a forma mais usada de gravá-lo em bytes. |
| **Imagem** | Uma grade de **pixels**. Cada pixel tem 3 números de 0 a 255: vermelho, verde, azul (**RGB**). |
| **Som** | A onda é medida milhares de vezes por segundo (**amostragem**), e cada medida vira um número. |
| **Instrução** | Cada operação da CPU tem um código numérico, o **opcode**. "Somar" é um número; "comparar" é outro. |

:::atencao Acentos errados em planilhas
Quando um CSV abre com `Manutenção` virando `ManutenÃ§Ã£o`, o arquivo foi gravado em UTF-8 e lido como outra codificação (Latin-1/ANSI). Você vai resolver isso em Python na aula de arquivos, informando `encoding="utf-8"`.
:::

> O mesmo byte `01000001` pode ser o número 65, a letra A ou parte de uma instrução. **Quem decide o significado é o programa que lê.** Essa ideia é a base de "tipos de dados", que você verá adiante.

===

## Seu primeiro contato com Python

Você ainda não instalou nada, e não precisa. Abra o **Google Colab** (colab.research.google.com) ou o **Pydroid 3** no celular, digite cada linha e execute. Cada comando abaixo é uma **função embutida** (*built-in*) do Python.

```python
# decimal -> binário
bin(13)          # '0b1101'

# binário -> decimal
int("1101", 2)   # 13

# decimal -> hexadecimal
hex(255)         # '0xff'

# hexadecimal -> decimal
int("FF", 16)    # 255

# caractere -> código
ord("A")         # 65

# código -> caractere
chr(65)          # 'A'

# texto -> bytes em UTF-8
"Ç".encode("utf-8")
# b'\xc3\x87'
```

Lendo a anatomia de um comando:

| Parte | Em `int("1101", 2)` |
|---|---|
| **Função** | `int`: o nome da ação |
| **Parênteses** | `( )`: chamam (executam) a função |
| **Argumentos** | `"1101"` e `2`: os dados entregues à função, separados por vírgula |
| **Retorno** | `13`: o resultado que a função devolve |
| **Comentário** | tudo após `#`: ignorado pela máquina, serve para humanos |

:::dica Experimente
Descubra o código da letra `a` minúscula e compare com o de `A`. A diferença é sempre 32. Depois rode `bin(65)` e `bin(97)` e veja qual bit muda.
:::

===

## Glossário da aula

| Termo | Definição |
|---|---|
| **Hardware** | Parte física do computador. |
| **Software** | Conjunto de instruções (programas) que o hardware executa. |
| **Firmware** | Software gravado no próprio hardware (ex.: BIOS/UEFI). |
| **Programa** | Arquivo com instruções, parado no disco. |
| **Processo** | Programa em execução na memória. |
| **Modelo IPO** | Entrada → processamento → saída (+ armazenamento). |
| **CPU** | Unidade central de processamento; executa as instruções. |
| **UC** | Unidade de controle; busca, decodifica e coordena. |
| **ULA** | Unidade lógica e aritmética; contas e comparações. |
| **Registrador** | Memória mínima e ultrarrápida dentro da CPU. |
| **PC (Program Counter)** | Registrador com o endereço da próxima instrução. |
| **Barramento** | Via de comunicação entre CPU, memória e E/S. |
| **Clock** | Pulso que sincroniza a CPU, medido em GHz. |
| **Núcleo (core)** | CPU completa dentro do chip; vários trabalham em paralelo. |
| **Cache** | Memória rápida entre a CPU e a RAM. |
| **RAM** | Memória principal de trabalho; volátil. |
| **Volátil** | Perde o conteúdo sem energia. |
| **Transistor** | Chave eletrônica que representa 0 ou 1. |
| **Bit** | Menor unidade de informação: 0 ou 1. |
| **Byte** | 8 bits; 256 valores possíveis. |
| **Word** | Quantidade de bits que a CPU processa de uma vez (64 nos PCs atuais). |
| **Binário / Hexadecimal** | Sistemas de base 2 e base 16. |
| **ASCII / Unicode / UTF-8** | Padrões que associam caracteres a números e bytes. |
| **Opcode** | Código numérico de uma instrução da CPU. |
| **Função** | Ação com nome que recebe argumentos e devolve um retorno. |
| **Argumento** | Dado entregue a uma função. |
| **Retorno** | Resultado devolvido por uma função. |

===

## Resumo da aula

:::resumo
- Todo programa segue o **modelo IPO**: entrada, processamento, saída e armazenamento.
- Na **arquitetura de von Neumann**, instruções e dados ficam na **mesma memória**; a CPU (**UC + ULA + registradores**) os busca pelos **barramentos**.
- Memória rápida é pequena e cara: **registrador → cache → RAM → SSD/HD**. Disco é ~100 mil vezes mais lento que RAM.
- O computador usa **binário** porque o **transistor** tem dois estados confiáveis.
- **Byte = 8 bits = 256 valores**. Um dígito **hexa** = 4 bits.
- Texto, imagem, som e instruções são **números codificados**; o significado depende de quem lê.
- Em Python, `bin`, `hex`, `int`, `ord` e `chr` convertem entre essas representações.
:::

Na próxima aula: **do binário ao Python**. Linguagem de máquina, Assembly, linguagens de alto nível, e a diferença entre **compilador** e **interpretador**.

```quiz
[
 {"p":"Na arquitetura de von Neumann, onde ficam as instruções do programa em execução?","op":["Só nos registradores da CPU","Na mesma memória que os dados (RAM)","No disco, lidas direto de lá a cada instrução","Na placa de vídeo"],"c":1,"exp":"A ideia central de von Neumann é que instruções e dados dividem a mesma memória principal. A CPU busca ambos pelos barramentos."},
 {"p":"Qual componente da CPU faz as contas e as comparações?","op":["Unidade de Controle (UC)","Program Counter (PC)","Unidade Lógica e Aritmética (ULA)","Barramento de endereço"],"c":2,"exp":"A ULA executa operações aritméticas (soma, subtração) e lógicas (comparações, E, OU). A UC coordena; o PC guarda o endereço da próxima instrução."},
 {"p":"Quanto vale o binário 101101 em decimal?","op":["45","41","37","53"],"c":0,"exp":"Pesos da direita para a esquerda: 1, 2, 4, 8, 16, 32. Onde há 1: 32 + 8 + 4 + 1 = 45. Em Python: int(\"101101\", 2)."},
 {"p":"Por que a RAM é chamada de memória volátil?","op":["Porque é muito rápida","Porque perde o conteúdo quando o computador desliga","Porque pode ser trocada sem desligar","Porque guarda só números"],"c":1,"exp":"Volátil significa que depende de energia para manter os dados. Por isso o que precisa ser guardado vai para o SSD/HD, que é não volátil."},
 {"p":"O comando ord(\"A\") devolve 65. O que isso mostra?","op":["Que o Python só entende letras maiúsculas","Que o caractere A é guardado como o número 65","Que 65 é o endereço de memória da letra A","Que a letra A ocupa 65 bytes"],"c":1,"exp":"Texto é número codificado. No ASCII/Unicode, o caractere A tem o código 65, que a máquina guarda em binário (01000001)."}
]
```
