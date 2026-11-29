# Aula 1 · Fundamentos, estrutura e conceitos

## Aula 1
### Fundamentos, estrutura e conceitos

Nesta aula você vai construir a base para todo o curso. Ao final, deve conseguir:

- explicar **para que serve** a NBR 5410 e por que ela é obrigatória na prática;
- dizer **onde ela se aplica** e onde não se aplica;
- usar corretamente as **grandezas elétricas** (tensão, corrente, potência);
- dominar o **vocabulário** da norma: parte viva, massa, PE, PEN, circuito terminal;
- entender os **princípios fundamentais** e as **influências externas**.

:::dica Como estudar
Toque na lateral direita para avançar e na esquerda para voltar. Toque no centro para ajustar fonte, tamanho e tema. Leve o tempo que precisar: o app registra seu progresso.
:::

===

## Por que existe uma norma de instalações?

Eletricidade é invisível. Um fio aparentemente perfeito pode estar sobrecarregado, um chuveiro pode estar energizando a carcaça, e ninguém percebe até acontecer um **choque** ou um **incêndio**.

A NBR 5410 reúne, num só documento, as regras que a experiência mostrou serem necessárias para que uma instalação de baixa tensão seja:

1. **Segura** para pessoas e animais (choque elétrico);
2. **Segura** para o patrimônio (incêndio, aquecimento, explosões);
3. **Funcional**: entrega energia com qualidade e continuidade;
4. **Mantível**: pode ser inspecionada, ampliada e consertada com segurança.

> Uma instalação "que funciona" não é necessariamente uma instalação segura. A norma existe exatamente para o que não se vê.

:::conceito Origem
A NBR 5410 é a versão brasileira, adaptada à nossa realidade, da série internacional IEC 60364. Sua história começa com a antiga NB-3, dos anos 1940. A edição vigente é a de **2004**, com versão corrigida em **2008**, e uma revisão está em andamento.
:::

===

## A norma é obrigatória?

Norma técnica da ABNT, em si, é de adoção voluntária. Mas, na prática, **seguir a NBR 5410 é obrigatório**, por três caminhos:

| Caminho | O que diz, em resumo |
|---|---|
| Código de Defesa do Consumidor | Proíbe fornecer produto ou serviço em desacordo com as normas técnicas oficiais (ABNT). |
| NR-10 (Ministério do Trabalho) | Exige que as instalações elétricas nos locais de trabalho sigam as normas técnicas oficiais. |
| Concessionárias e prefeituras | Exigem conformidade para ligar a energia e aprovar projetos. |

Além disso, em caso de acidente, a perícia compara a instalação com a norma. **Quem projetou, executou ou fez a manutenção responde** pelas não conformidades.

:::atencao No ambiente de trabalho
Para a manutenção industrial, a NBR 5410 (como fazer a instalação) e a NR-10 (como trabalhar com segurança em eletricidade) andam juntas. Uma não substitui a outra.
:::

===

## Onde a NBR 5410 se aplica

O critério principal é a **tensão**. A norma trata de instalações de **baixa tensão**:

| Faixa | Corrente alternada | Corrente contínua |
|---|---|---|
| Extra-baixa tensão (EBT) | até 50 V | até 120 V |
| Baixa tensão (BT) | acima de 50 V até 1000 V | acima de 120 V até 1500 V |
| Média/alta tensão | acima de 1000 V | acima de 1500 V |

Ela vale para edificações **residenciais, comerciais, públicas, industriais, de serviços, agropecuárias e hortigranjeiras**, e também para áreas como **canteiros de obra, feiras, exposições, campings, marinas** e instalações temporárias.

Vale ainda para **instalações novas, reformas e ampliações**. A parte reformada precisa atender à norma, e a reforma não pode comprometer a segurança da parte existente.

```mermaid
flowchart TD
  A["Instalação elétrica"] --> B{"Até 1000 V CA<br/>ou 1500 V CC?"}
  B -- Não --> C["Média tensão:<br/>NBR 14039"]
  B -- Sim --> D{"É um dos casos<br/>excluídos?"}
  D -- Sim --> E["Norma específica"]
  D -- Não --> F["Aplica a NBR 5410"]
```

===

## Onde ela NÃO se aplica

Alguns sistemas têm normas próprias e ficam fora do escopo da NBR 5410. Os principais:

- **redes públicas de distribuição** de energia e **iluminação pública** (normas e padrões das concessionárias);
- **tração elétrica** (trens, metrôs) e equipamentos elétricos de **veículos**, navios e aeronaves;
- **proteção contra descargas atmosféricas** de estruturas, o SPDA ou "para-raios" (NBR 5419);
- instalações em **minas** e em **atmosferas explosivas** (série de normas específicas);
- **cercas eletrificadas** e instalações de **média tensão** (NBR 14039).

:::exemplo Aplicando no seu dia a dia
- Quadro de tomadas da oficina, iluminação do galpão, tomadas do escritório, alimentação de um compressor 380 V: **NBR 5410**.
- Cabine primária de 13,8 kV que alimenta o transformador da unidade: **NBR 14039**.
- Instalação elétrica embarcada de uma escavadeira ou caminhão: **fora** da NBR 5410 (é do veículo).
- Para-raios do galpão: **NBR 5419**. O DPS no quadro, que conversa com o SPDA, volta a ser **NBR 5410**.
:::

===

## Como a norma está organizada

Conhecer a estrutura ajuda muito a consultar a norma quando surge uma dúvida em campo.

| Seção | Assunto |
|---|---|
| 1 | Objetivo (escopo) |
| 2 | Referências normativas |
| 3 | Definições |
| 4 | Princípios fundamentais e características gerais |
| 5 | Proteção para garantir segurança (choques, efeitos térmicos, sobrecorrentes, sobretensões) |
| 6 | Seleção e instalação dos componentes (linhas, condutores, dispositivos, aterramento) |
| 7 | Verificação final |
| 8 | Manutenção |
| 9 | Locais e instalações específicos (banheiros, piscinas, residências etc.) |

```mermaid
flowchart TD
  P["Seção 4<br/>Princípios"] --> S["Seção 5<br/>Proteções<br/>(o que garantir)"]
  S --> C["Seção 6<br/>Componentes<br/>(como executar)"]
  C --> V["Seção 7<br/>Verificação<br/>(provar que está certo)"]
  V --> M["Seção 8<br/>Manutenção<br/>(manter assim)"]
  E["Seção 9<br/>Locais específicos"] -.-> S
  E -.-> C
```

:::dica Leitura da norma
A seção 5 diz **o que** precisa ser protegido e a seção 6 diz **como** escolher e instalar os componentes. A seção 9 complementa ou modifica essas regras em locais especiais. Quando consultar algo sobre banheiro, por exemplo, leia a regra geral **e** a parte específica da seção 9.
:::

===

## Grandezas elétricas: o essencial

Antes de dimensionar qualquer coisa, é preciso falar a mesma língua.

| Grandeza | Símbolo | Unidade | Ideia prática |
|---|---|---|---|
| Tensão | U | volt (V) | a "pressão" que empurra a corrente |
| Corrente | I | ampère (A) | a "vazão" de elétrons no condutor |
| Resistência | R | ohm (Ω) | a dificuldade à passagem da corrente |
| Potência ativa | P | watt (W) | a energia útil convertida (calor, trabalho) |
| Potência aparente | S | volt-ampère (VA) | o que a rede realmente precisa fornecer |
| Fator de potência | FP | adimensional (0 a 1) | P ÷ S |

Relações que você vai usar o curso inteiro:

- **Lei de Ohm:** U = R × I
- **Monofásico:** P = U × I × FP, ou seja, **I = P ÷ (U × FP)**
- **Trifásico:** P = √3 × U × I × FP, em que U é a tensão entre fases

:::conceito Por que a norma fala em VA e não em W?
Os condutores e os disjuntores "sentem" a **corrente**, e a corrente depende da potência aparente (VA). Um motor de 1000 W com FP 0,8 exige 1250 VA da rede. Por isso a previsão de cargas da NBR 5410 é feita em **VA**.
:::

===

## Exemplos de cálculo de corrente

:::exemplo Chuveiro de 5500 W em 220 V (resistivo, FP = 1)
I = 5500 ÷ 220 = **25 A**

Em 127 V seria 5500 ÷ 127 = **43,3 A**: a corrente é quase o dobro. Por isso chuveiros potentes são ligados em 220 V. A mesma potência com menos corrente permite um condutor mais fino e menos aquecimento.
:::

:::exemplo Motor trifásico de 7,5 kW em 380 V, FP 0,85, rendimento 90%
Potência absorvida da rede: 7500 ÷ 0,90 = 8333 W

I = 8333 ÷ (1,732 × 380 × 0,85) = **14,9 A**
:::

### Tensões típicas no Brasil

| Sistema | Fase–neutro | Fase–fase |
|---|---|---|
| 127/220 V | 127 V | 220 V |
| 220/380 V | 220 V | 380 V |

:::atencao Erro comum
"Bifásico 220 V" em região 127/220 significa **duas fases** (220 V entre elas). Em região 220/380, um equipamento de 220 V liga entre **fase e neutro**. Confirme sempre o sistema da sua unidade antes de ligar ou especificar um equipamento.
:::

===

## Vocabulário da norma (1/2)

Muitos erros de interpretação vêm de usar as palavras com sentido diferente do da norma.

**Parte viva:** condutor ou parte condutora destinada a ficar sob tensão em uso normal, incluindo o **neutro**. Sim, o neutro é parte viva.

**Massa:** parte condutora **acessível** de um equipamento que normalmente **não** está sob tensão, mas pode ficar energizada em caso de falha. Exemplos: carcaça de motor, gabinete metálico de quadro, corpo de máquina de lavar.

**Elemento condutivo estranho à instalação:** parte metálica que **não** pertence à instalação elétrica, mas pode introduzir um potencial (normalmente o da terra). Exemplos: tubulação metálica de água ou gás, estrutura metálica do galpão, armadura do concreto.

```mermaid
flowchart TD
  A["Falha de isolamento<br/>no motor"] --> B["Massa (carcaça)<br/>fica energizada"]
  B --> C{"Massa ligada ao PE<br/>e proteção correta?"}
  C -- Sim --> D["Corrente de falta vai<br/>para a terra e a<br/>proteção desliga"]
  C -- Não --> E["Pessoa toca a carcaça<br/>e leva choque"]
```

===

## Vocabulário da norma (2/2)

| Termo | Significado |
|---|---|
| Condutor de proteção (PE) | Liga as massas ao aterramento. É o "fio terra". |
| Condutor PEN | Um só condutor fazendo papel de neutro **e** de proteção. |
| Circuito de distribuição | Alimenta um ou mais quadros. |
| Circuito terminal | Sai do quadro e alimenta diretamente tomadas, luminárias e equipamentos. |
| Quadro de distribuição | Onde ficam os dispositivos de proteção e manobra dos circuitos. |
| Ponto de entrega | Fronteira entre a rede da concessionária e a instalação do consumidor. |
| Origem da instalação | Ponto a partir do qual a NBR 5410 passa a valer (logo após o ponto de entrega ou nos terminais de saída do transformador próprio). |
| Corrente de fuga | Corrente que escapa para a terra **sem defeito**, por umidade, filtros e isolação. |
| Corrente de falta | Corrente provocada por um **defeito** de isolação. |

:::dica Na manutenção
Quando alguém disser "o DR está desarmando por fuga", pergunte: é **fuga** (normal, somada de vários equipamentos) ou **falta** (defeito real)? O diagnóstico e a solução são diferentes. Isso será aprofundado na aula 2.
:::

===

## Princípios fundamentais (seção 4)

A seção 4 define **o que** toda instalação precisa garantir, antes de entrar nos detalhes de **como**:

- **proteção contra choques elétricos**;
- **proteção contra efeitos térmicos**: incêndio, queimaduras e aquecimento excessivo;
- **proteção contra sobrecorrentes**: sobrecarga e curto-circuito;
- **proteção contra correntes de falta**;
- **proteção contra sobretensões** e perturbações eletromagnéticas;
- **seccionamento e comando**: poder desligar com segurança para manutenção e em emergência;
- **independência** da instalação: ela não pode causar danos a outras instalações nem às redes;
- **acessibilidade** dos componentes para operação, inspeção e manutenção.

### Divisão em circuitos

A instalação deve ser **dividida em circuitos** para:

1. **limitar as consequências de uma falha**: um defeito desliga só um circuito, não a casa toda;
2. **facilitar inspeções, ensaios e manutenção**;
3. **evitar perigos**, por exemplo ter a iluminação de uma escada no mesmo circuito de um equipamento que desarma com frequência.

:::norma Na prática
Iluminação e tomadas em circuitos separados, e circuitos independentes para equipamentos de maior potência. Os números exatos aparecem na aula 6 (projeto residencial).
:::

===

## Influências externas (1/2)

A instalação precisa ser adequada ao **ambiente** e ao **uso** do local. A norma classifica isso por um código de **duas letras e um número**:

- **1ª letra:** A = meio ambiente · B = utilização · C = construção da edificação
- **2ª letra:** a natureza da influência (água, temperatura, pessoas…)
- **Número:** a intensidade (classe)

### Exemplo: AD, a presença de água

| Código | Situação |
|---|---|
| AD1 | Desprezível (local seco) |
| AD2 | Gotas de água caindo |
| AD3 | Aspersão (chuva fina, respingos) |
| AD4 | Projeções de água em todas as direções |
| AD5 | Jatos de água (lavagem com mangueira) |
| AD6 | Ondas |
| AD7 | Imersão temporária |
| AD8 | Submersão permanente |

:::exemplo Lavador de máquinas e caminhões
Uma área de lavagem com jato é no mínimo **AD5**. Tomadas, luminárias e quadros ali precisam de **grau de proteção (IP) compatível com jatos** e, para as tomadas, **DR de 30 mA**. Uma tomada comum de escritório nesse local é uma não conformidade grave.
:::

===

## Influências externas (2/2)

### BA, a competência das pessoas

| Código | Quem utiliza o local |
|---|---|
| BA1 | Pessoas comuns (sem conhecimento elétrico) |
| BA2 | Crianças |
| BA3 | Pessoas incapacitadas |
| BA4 | Pessoas advertidas (orientadas sobre os riscos) |
| BA5 | Pessoas qualificadas (eletricistas habilitados) |

Algumas medidas de proteção, como deixar partes vivas apenas **fora de alcance** ou protegidas só por **obstáculos**, são permitidas **somente** em locais BA4 e BA5. Num escritório (BA1) elas não bastam.

### O grau de proteção IP

O código **IP** de um equipamento (por exemplo, IP65) indica a proteção do invólucro:

- **1º algarismo (0 a 6):** contra entrada de sólidos e contato com partes perigosas;
- **2º algarismo (0 a 8):** contra entrada de água.

```mermaid
flowchart TD
  A["Classificar o local<br/>(AD, BA, AA...)"] --> B["Escolher componentes<br/>com IP e características<br/>compatíveis"]
  B --> C["Escolher as medidas<br/>de proteção adequadas<br/>(DR, isolação...)"]
```

===

## Resumo da aula

:::resumo
- A NBR 5410 cobre instalações de **baixa tensão**: até 1000 V CA ou 1500 V CC.
- É obrigatória na prática por meio do **CDC**, da **NR-10** e das exigências das concessionárias.
- Ela **não** cobre redes públicas, veículos, SPDA (NBR 5419) nem média tensão (NBR 14039).
- **Seção 5** = o que proteger; **seção 6** = como executar; **seção 9** = locais especiais.
- I = P ÷ (U × FP) no monofásico; no trifásico, divida também por √3.
- **Massa** é a parte metálica do equipamento que pode energizar em falha. **Elemento condutivo estranho** é o metal que não pertence à instalação.
- Divida a instalação em **circuitos** para limitar falhas e facilitar a manutenção.
- **Influências externas** (AD, BA…) definem o IP e as medidas de proteção do local.
:::

Na próxima aula: **como a corrente age no corpo humano** e todas as camadas de proteção contra choque, incluindo o DR em detalhe.

```quiz
[
 {"p":"Uma instalação alimentada em 380 V entre fases está em qual faixa de tensão?","op":["Extra-baixa tensão","Baixa tensão","Média tensão","Alta tensão"],"c":1,"exp":"Baixa tensão vai de acima de 50 V até 1000 V em corrente alternada. 380 V está nessa faixa, então se aplica a NBR 5410."},
 {"p":"Qual das instalações abaixo NÃO é coberta pela NBR 5410?","op":["Tomadas de uma oficina de manutenção","Iluminação de um galpão logístico","O SPDA (para-raios) do galpão","Alimentação de um compressor 380 V"],"c":2,"exp":"O sistema de proteção contra descargas atmosféricas tem norma própria, a NBR 5419. O DPS dentro do quadro, porém, é tratado pela NBR 5410."},
 {"p":"Um motor trifásico absorve 10 kW da rede de 380 V com FP 0,8. A corrente é aproximadamente:","op":["10,5 A","19,0 A","26,3 A","32,9 A"],"c":1,"exp":"I = P ÷ (√3 × U × FP) = 10000 ÷ (1,732 × 380 × 0,8) ≈ 19,0 A."},
 {"p":"A carcaça metálica de uma máquina de lavar é, na linguagem da norma:","op":["Parte viva","Massa","Elemento condutivo estranho à instalação","Condutor PEN"],"c":1,"exp":"Massa é a parte condutora acessível do equipamento que normalmente não tem tensão, mas pode ficar energizada numa falha de isolamento."},
 {"p":"Uma área de lavagem de caminhões com jato de água deve ser classificada no mínimo como:","op":["AD1","AD2","AD3","AD5"],"c":3,"exp":"AD5 corresponde a jatos de água. Os componentes precisam de IP compatível, e as tomadas exigem DR de 30 mA."}
]
```
