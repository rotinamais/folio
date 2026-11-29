# Aula 2 · Proteção contra choques elétricos

## Aula 2
### Proteção contra choques elétricos

Esta é a aula mais importante do curso: é aqui que a norma protege **vidas**. Ao final, você deve conseguir:

- explicar **o que acontece no corpo** durante um choque e por que 30 mA é o número mágico;
- distinguir **proteção básica** de **proteção supletiva** e saber por que precisamos das duas;
- entender o **seccionamento automático** e as condições que ele precisa cumprir;
- conhecer **SELV, PELV, dupla isolação** e as classes de equipamentos;
- dominar o **DR**: como funciona, tipos, onde é obrigatório, o que ele não faz e como diagnosticar desarmes.

===

## O que é um choque elétrico

O choque acontece quando o corpo passa a fazer parte de um **circuito**: a corrente entra por um ponto (por exemplo, a mão que toca a carcaça energizada) e sai por outro (os pés no chão).

O que machuca é a **corrente**, não a tensão. Mas a tensão é o que **empurra** a corrente pelo corpo:

**I (corpo) = U (contato) ÷ R (corpo)**

A resistência do corpo varia muito: pele seca, molhada, área de contato, caminho da corrente. Em condições comuns fica na faixa de **1.000 a 2.000 Ω**, e cai bastante com a pele molhada.

:::exemplo Quanto vale um choque em 127 V?
Com R = 1.000 Ω: I = 127 ÷ 1.000 = **127 mA**

Esse valor está muito acima do que provoca fibrilação ventricular se durar uma fração de segundo. Com a pele molhada, a resistência menor torna tudo pior. **Não existe tensão de rede "fraca".**
:::

===

## Efeitos da corrente no corpo

Os efeitos dependem da **intensidade**, do **tempo** e do **caminho** da corrente. Ordens de grandeza para corrente alternada de 60 Hz, num adulto:

| Corrente | Efeito típico |
|---|---|
| ~0,5 mA | Limiar de percepção: um formigamento |
| ~10 mA | Limiar de "não largar": a contração muscular impede soltar o objeto |
| dezenas de mA por fração de segundo | Risco de **fibrilação ventricular** (o coração perde o ritmo) |
| correntes maiores | Parada cardíaca e respiratória, queimaduras internas e externas |

```mermaid
flowchart TD
  A["Corrente atravessa<br/>o corpo"] --> B{"Intensidade × tempo"}
  B --> C["Baixo: formigamento"]
  B --> D["Médio: contração,<br/>não consegue soltar"]
  B --> E["Alto: fibrilação<br/>ventricular"]
  D --> F["Tempo de exposição<br/>aumenta"]
  F --> E
```

:::conceito Por que 30 mA?
O DR de **30 mA** desliga o circuito em **milissegundos** quando a corrente de fuga atinge esse valor. A combinação de corrente limitada com tempo curtíssimo mantém a pessoa abaixo da zona de fibrilação na grande maioria dos casos. Por isso o DR de 30 mA é chamado de dispositivo de **alta sensibilidade**, para proteção de pessoas.
:::

===

## As camadas de proteção

A NBR 5410 trabalha com uma ideia simples e poderosa: **nenhuma proteção é perfeita, então use mais de uma**.

| Camada | Protege contra | Exemplos |
|---|---|---|
| **Proteção básica** | contato com partes **vivas** em uso normal | isolação dos condutores, tampas, invólucros, barreiras |
| **Proteção supletiva** | contato com **massas** que ficaram energizadas por falha | aterramento + equipotencialização + seccionamento automático |
| **Proteção adicional** | falha das outras duas ou descuido do usuário | DR de alta sensibilidade (≤ 30 mA), equipotencialização suplementar |

```mermaid
flowchart TD
  A["Uso normal"] --> B["Proteção básica<br/>impede tocar parte viva"]
  B --> C{"Falha de isolação?"}
  C -- Sim --> D["Proteção supletiva<br/>desliga a falta"]
  D --> E{"Ela também falhou<br/>ou houve descuido?"}
  E -- Sim --> F["Proteção adicional<br/>DR 30 mA"]
```

:::norma Terminologia
Edições antigas falavam em proteção contra **contatos diretos** (partes vivas) e **contatos indiretos** (massas). A edição 2004 passou a usar **proteção básica** e **proteção supletiva**. Você ainda vai ouvir os dois jeitos em campo.
:::

===

## Proteção básica: não deixar tocar

As formas de proteção básica previstas são:

1. **Isolação das partes vivas**: só pode ser removida destruindo-a. Exemplo: a isolação do cabo.
2. **Barreiras ou invólucros**: tampas, caixas e quadros fechados. Devem impedir a entrada de um dedo (grau **IP2X** ou IPXXB). Superfícies superiores acessíveis precisam de proteção maior (IP4X ou IPXXD). Só devem ser abertos com **ferramenta ou chave**, ou com a parte viva desligada.
3. **Obstáculos**: grades e corrimãos que evitam a aproximação acidental. São permitidos **só** em locais BA4 e BA5.
4. **Colocação fora de alcance**: partes vivas longe do alcance da mão. Também é limitada a BA4 e BA5.

:::atencao Achados clássicos em inspeção
- Quadro com **tampa faltando** ou porta sem trava, com os barramentos expostos.
- **Furos de disjuntor** sem tampa cega no espelho do quadro: entra um dedo e toca o barramento.
- Emendas com **fita isolante** fora de caixa de passagem.
- Tomada com o espelho quebrado.

Todos são falhas de **proteção básica**. A correção é simples, barata e salva vidas.
:::

===

## Proteção supletiva: quando a falha acontece

Se a isolação de um equipamento falhar, a fase encosta na **massa**. Para que isso não vire um choque, duas coisas trabalham juntas:

1. **Equipotencialização e aterramento:** todas as massas são ligadas ao condutor de proteção (PE). Uma falha cria um **caminho de baixa impedância** para a corrente de falta, em vez de esperar uma pessoa fechar o circuito.
2. **Seccionamento automático da alimentação:** a corrente de falta deve ser alta o bastante (ou detectada, no caso do DR) para que o dispositivo de proteção **desligue em tempo curto**.

```mermaid
flowchart TD
  A["Fase encosta<br/>na carcaça"] --> B["Corrente de falta<br/>pelo PE"]
  B --> C{"Corrente suficiente<br/>para atuar a proteção?"}
  C -- Sim --> D["Disjuntor ou DR desliga<br/>dentro do tempo máximo"]
  C -- Não --> E["Carcaça fica energizada<br/>tensão de contato perigosa"]
```

:::conceito Tensão de contato limite (UL)
É a maior tensão que uma pessoa pode suportar indefinidamente. A norma adota, em corrente alternada:
- **50 V** em situações normais (pele seca, situação 1);
- **25 V** em situações com pele molhada ou grande área de contato (situação 2).

Se uma falha pode deixar a massa acima de UL, a proteção **tem que desligar** dentro do tempo que a norma define.
:::

===

## Seccionamento automático: as condições

A condição depende do **esquema de aterramento**, que será detalhado na aula 3. As duas situações mais comuns:

### Esquema TN (massas ligadas ao neutro aterrado)

A corrente de falta circula pelos condutores, o que dá uma impedância baixa e uma corrente alta. A condição é:

**Zs × Ia ≤ U0**

- Zs = impedância do percurso da falta (fase + PE + fonte);
- Ia = corrente que faz o dispositivo atuar no tempo exigido;
- U0 = tensão fase-terra.

Para circuitos terminais, os tempos máximos de desligamento ficam na casa de **0,8 s para U0 = 127 V** e **0,4 s para U0 = 220 V** (situação 1). Confira a tabela da norma para o seu caso.

### Esquema TT (massas em eletrodo próprio)

A corrente de falta precisa voltar **pela terra**, e a resistência de aterramento limita muito a corrente. A condição é:

**RA × Ia ≤ UL**

:::exemplo Por que o TT praticamente exige DR
Com aterramento de RA = 20 Ω e UL = 50 V, Ia ≤ 50 ÷ 20 = **2,5 A**. Um disjuntor de 20 A **nunca** desligaria com 2,5 A no tempo exigido.

Com um DR de 30 mA, a condição vira RA × 0,03 ≤ 50, ou seja, **RA ≤ 1.666 Ω**: atendida com folga. Daí a regra prática de que **no TT a proteção supletiva é feita pelo DR**.
:::

===

## Medidas que dispensam o seccionamento

Algumas medidas garantem a proteção **por si mesmas**, sem depender de desligamento:

| Medida | Como protege | Onde aparece |
|---|---|---|
| **SELV** (extra-baixa tensão de segurança) | Tensão ≤ 50 V CA, fonte de segurança separada e **sem ligação à terra** | Iluminação dentro de piscinas, brinquedos, painéis de comando |
| **PELV** (extra-baixa tensão de proteção) | Igual à SELV, mas com um ponto **aterrado** | Circuitos de comando industriais |
| **Dupla isolação / isolação reforçada** (classe II) | Duas camadas de isolação: a falha de uma não energiza nada acessível | Furadeiras, secadores, carregadores |
| **Separação elétrica** | Um equipamento alimentado por transformador de separação, sem ligação à terra | Tomadas de barbeador, ferramentas em locais muito condutivos |

### Classes de equipamentos

| Classe | Característica | Ligação ao PE |
|---|---|---|
| 0 | Só isolação básica, sem terminal de terra | Não tem (evitar) |
| I | Isolação básica + **terminal de aterramento** | **Obrigatória** |
| II | Dupla isolação (símbolo: dois quadrados, um dentro do outro) | Não precisa |
| III | Funciona em SELV | Não precisa |

:::atencao Pino terra cortado
Cortar o pino terra de um equipamento **classe I** (geladeira, máquina de lavar, micro-ondas) elimina a proteção supletiva. A carcaça pode energizar sem que nada desligue. É uma das causas mais comuns de choque doméstico.
:::

===

## O DR em detalhe: como funciona

O **dispositivo diferencial-residual** compara a corrente que **vai** pelo(s) condutor(es) de fase com a que **volta** pelo neutro.

- Situação normal: tudo que vai, volta. A soma é **zero** e nada acontece.
- Com uma fuga para a terra (pela carcaça e pelo PE, ou por uma pessoa): parte da corrente **não volta**. Surge a **corrente diferencial-residual (IΔ)**.
- Se IΔ atinge a **sensibilidade (IΔn)**, um transformador toroidal interno aciona o disparo.

```mermaid
flowchart TD
  F["Fase: 10,00 A vai"] --> T["Toroide do DR<br/>soma as correntes"]
  N["Neutro: 9,97 A volta"] --> T
  T --> D{"Diferença = 30 mA<br/>≥ IΔn?"}
  D -- Sim --> X["Dispara e desliga<br/>em milissegundos"]
  D -- Não --> Y["Continua ligado"]
```

| Sensibilidade (IΔn) | Função principal |
|---|---|
| **≤ 30 mA** | Proteção de **pessoas** (proteção adicional) |
| 100 a 300 mA | Proteção supletiva em esquemas TT, seletividade |
| 300 a 500 mA | Proteção contra **incêndio** causado por correntes de fuga |

:::conceito DR × DDR
O **interruptor DR** só detecta fuga e **não** protege contra sobrecarga ou curto. Ele precisa de um disjuntor em série. O **disjuntor diferencial (DDR)** faz as duas coisas num só aparelho.
:::

===

## Tipos de DR

A forma de onda da corrente de fuga importa. Equipamentos eletrônicos geram fugas que um DR comum pode não "enxergar".

| Tipo | Detecta | Uso típico |
|---|---|---|
| **AC** | Fuga senoidal alternada | Cargas resistivas simples (cada vez menos indicado) |
| **A** | AC + contínua **pulsante** | Uso geral atual: eletrônicos, inversores monofásicos, eletrodomésticos modernos |
| **F** | A + frequências mistas | Máquinas com inversor monofásico (lavadoras, ar-condicionado inverter) |
| **B** | A + contínua **lisa** | Carregadores de veículo elétrico, inversores trifásicos, sistemas fotovoltaicos |

:::dica Na especificação
Para circuitos com muita eletrônica, prefira **DR tipo A** no mínimo. Em carregador de veículo elétrico ou inversor de frequência trifásico, verifique a exigência do fabricante: frequentemente pede **tipo B** ou um dispositivo de detecção de corrente contínua.
:::

===

## Onde o DR de 30 mA é obrigatório

A norma exige DR de alta sensibilidade (≤ 30 mA) como **proteção adicional** em:

1. circuitos que sirvam pontos situados em **locais com banheira ou chuveiro**;
2. circuitos que alimentem **tomadas em áreas externas** à edificação;
3. circuitos de **tomadas em áreas internas** que possam alimentar **equipamentos no exterior**;
4. circuitos de tomadas de **cozinhas, copas-cozinhas, lavanderias, áreas de serviço, garagens** e demais dependências internas **molhadas** em uso normal ou sujeitas a **lavagens**.

:::norma Exceção conhecida
No caso dos banheiros, a norma admite exceção para circuitos que alimentam **apenas** aparelhos de iluminação posicionados a pelo menos **2,5 m** de altura. Na prática, proteger tudo com DR é mais simples e mais seguro.
:::

:::exemplo Aplicação na unidade
- Tomadas do **lavador** de máquinas: obrigatório (área lavada).
- Tomadas **externas** do pátio, para esmerilhadeira ou lavadora de alta pressão: obrigatório.
- **Copa** e cozinha do refeitório: obrigatório.
- Tomadas do **escritório** interno e seco: não obrigatório pela lista, mas recomendável.
:::

===

## O que o DR NÃO faz

O DR é excelente, mas tem limites que todo mantenedor precisa conhecer:

- **Não protege** se a pessoa tocar **fase e neutro ao mesmo tempo** estando isolada da terra: toda a corrente que vai, volta, e o DR não vê diferença.
- **Não substitui** o condutor de proteção (PE). Sem PE, a carcaça só "descarrega" pela pessoa, ou seja, o DR só atua **depois** que alguém está levando o choque.
- **Não protege** contra sobrecarga e curto-circuito, a menos que seja um DDR.
- **Não funciona** no trecho com condutor **PEN** (esquema TN-C): a fuga volta pelo próprio PEN, dentro do DR.
- **Pode falhar** com o tempo, por mecanismo travado ou umidade. Por isso o **botão de teste** existe.

:::atencao Rotina de teste
Pressione o botão **"T"** do DR periodicamente: mensalmente é a recomendação usual dos fabricantes. Se não desarmar, **troque o DR**. Um DR que não desarma no teste dá falsa sensação de segurança.
:::

===

## Diagnóstico: o DR que desarma sozinho

"O DR fica caindo" é uma das chamadas mais comuns. **Nunca** resolva retirando o DR. Siga um roteiro:

```mermaid
flowchart TD
  A["DR desarma"] --> B{"Desarma ao ligar<br/>um equipamento?"}
  B -- Sim --> C["Testar a isolação do equipamento:<br/>resistência de chuveiro,<br/>motor úmido, cabo danificado"]
  B -- Não --> D{"Desarma com tudo<br/>desligado?"}
  D -- Sim --> E["Falha na fiação:<br/>umidade em caixas,<br/>isolação danificada,<br/>neutro aterrado após o DR"]
  D -- Não --> F{"Muitos equipamentos<br/>eletrônicos no circuito?"}
  F -- Sim --> G["Soma de fugas naturais:<br/>dividir circuitos<br/>entre mais DRs"]
  F -- Não --> H["Verificar neutro<br/>compartilhado entre<br/>circuitos de DRs diferentes"]
```

:::dica Os três vilões mais comuns
1. **Neutro misturado:** o neutro de um circuito protegido por um DR é usado como retorno de outro circuito. O DR "vê" corrente indo sem voltar.
2. **Neutro ligado ao terra depois do DR** (em tomada ou em equipamento): parte da corrente de retorno vai pelo PE.
3. **Resistência de chuveiro** com isolação degradada, comum após algum tempo de uso.

Use um **megômetro** (medidor de resistência de isolamento), com o circuito **desenergizado**, para localizar a falha.
:::

===

## Resumo da aula

:::resumo
- O que causa dano é a **corrente**. Em 127 V, um choque pode passar de 100 mA: não existe tensão de rede "fraca".
- **Três camadas:** básica (não tocar parte viva), supletiva (desligar a falta nas massas) e adicional (DR 30 mA).
- **Tensão de contato limite:** 50 V (situação normal) e 25 V (pele molhada).
- **TN:** Zs × Ia ≤ U0. **TT:** RA × Ia ≤ UL, o que na prática exige DR.
- **SELV, PELV, classe II e separação elétrica** protegem sem depender de desligamento.
- O **DR** compara ida e volta. **30 mA** protege pessoas; 300 a 500 mA protege contra incêndio. Prefira o **tipo A** para cargas eletrônicas.
- DR 30 mA é obrigatório em **banheiros, áreas externas, cozinhas, lavanderias, garagens e áreas lavadas**.
- O DR **não** substitui o PE, não protege contra contato fase-neutro e não funciona com PEN.
- DR desarmando: diagnostique com o **megômetro**, nunca retire o DR.
:::

Na próxima aula: **esquemas de aterramento** (TN, TT, IT), eletrodos e o BEP.

```quiz
[
 {"p":"Uma pessoa com resistência corporal de 1.000 Ω toca uma carcaça energizada em 220 V. A corrente pelo corpo é de aproximadamente:","op":["2,2 mA","22 mA","220 mA","2,2 A"],"c":2,"exp":"I = U ÷ R = 220 ÷ 1.000 = 0,22 A = 220 mA, valor muito acima do limiar de fibrilação."},
 {"p":"Tampas de quadro, invólucros e a isolação dos cabos fazem parte de qual camada de proteção?","op":["Proteção básica","Proteção supletiva","Proteção adicional","Proteção contra sobretensões"],"c":0,"exp":"A proteção básica impede o contato com partes vivas em uso normal: isolação, barreiras e invólucros."},
 {"p":"Num esquema TT com resistência de aterramento de 25 Ω e UL = 50 V, por que um disjuntor de 32 A não basta para a proteção supletiva?","op":["Porque o disjuntor não atua com corrente alternada","Porque a corrente de falta fica limitada a cerca de 2 A, insuficiente para o disjuntor atuar a tempo","Porque o TT não tem condutor de proteção","Porque disjuntores só protegem contra curto entre fases"],"c":1,"exp":"No TT, a falta retorna pela terra: Ia ≤ UL ÷ RA = 50 ÷ 25 = 2 A. O disjuntor de 32 A não desliga com 2 A no tempo exigido; um DR resolve."},
 {"p":"Em qual situação o DR de 30 mA NÃO protege a pessoa?","op":["Ao tocar uma carcaça energizada estando com os pés no chão","Ao tocar fase e neutro ao mesmo tempo, isolada da terra","Ao encostar num chuveiro com fuga para o terra","Ao usar uma furadeira com cabo danificado na área externa"],"c":1,"exp":"Tocando fase e neutro isolada da terra, toda a corrente que vai também volta. O DR não detecta diferença, por isso a proteção básica continua essencial."},
 {"p":"Um DR desarma toda vez que alguém liga um equipamento no circuito da copa, e o equipamento funciona normalmente em outra tomada sem DR. O primeiro passo correto é:","op":["Retirar o DR, que está com defeito","Trocar o DR por um de 300 mA","Medir a isolação do equipamento e da fiação com megômetro","Ligar o neutro no terra da tomada"],"c":2,"exp":"O equipamento provavelmente tem fuga, que a tomada sem DR simplesmente não detecta. Diagnostique com o megômetro. Retirar o DR ou ligar neutro ao terra é perigoso e fora da norma."}
]
```
