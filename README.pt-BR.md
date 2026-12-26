# brnames

**Como os nomes viajaram pelo Brasil.** O mapa de qualquer nome por estado e década de nascimento, até 2022, o ano em que os nomes
explodiram e duas pesquisas: que lugares adotam os nomes primeiro, e se novelas e Copas fazem nomes.

[**Abrir o mapa**](https://brnames.leonardopizzoquero.dev) · [English](README.md)

[![Um barco da Amazônia com "seu nome" pintado no casco, em um rio ao amanhecer](web/public/card.png)](https://brnames.leonardopizzoquero.dev)

## Onde os nomes chegam primeiro

O Rio de Janeiro adota os nomes cerca de 2,6 anos antes do resto do país, e Rondônia, 4,6 anos depois. A regra foi
[escrita antes de os dados serem baixados](study/RULE.md), e os 216 nomes que decidiram foram abertos uma única vez.

| Hipótese | Resultado | |
|---|---|---|
| A ordem dos estados existe | **confirmada** | correlação de ordem de 0,91 com os nomes usados para criar a medida e de 0,89 com outros 4.749 |
| As capitais adotam os nomes antes do resto do estado | **confirmada** | 25 das 25 que deu para medir |
| Os estados mais ricos adotam antes | não confirmada | correlação de ordem de 0,32; o mínimo era 0,50 |
| Saber quem são os pioneiros melhora a previsão nos outros | não confirmada | erro 1,8% menor, com intervalo de 95% de −4,6% a 7,9% |

Anos à frente do resto do país (nomes fechados):

| Primeiros | | Últimos | |
|---|---|---|---|
| Rio de Janeiro | +2,6 | Rondônia | −4,6 |
| Distrito Federal | +2,0 | Mato Grosso | −3,5 |
| São Paulo | +0,8 | Tocantins | −3,2 |
| Minas Gerais | +0,5 | Acre | −3,1 |
| Espírito Santo | +0,5 | Piauí | −2,7 |

Todos os estados e 154 cidades estão em [`study/results.json`](study/results.json).

### Limites

- O Censo diz onde a pessoa **morava em 2010**, não onde nasceu. A migração embaralha a ordem.
- Só entra quem estava vivo em 2010, então as décadas mais antigas têm menos gente.
- O IBGE esconde contagens pequenas e publica décadas, não anos. O número de anos é uma estimativa feita a partir das décadas.
- A pesquisa descreve uma ordem. Não diz por que ela existe, nem que um estado copia o outro.

## O ano em que o nome explodiu

O IBGE publica décadas. A data de nascimento de 2,3 milhões de candidatos a eleições (TSE) dá os anos, e alguns nomes explodem em um só:
Amarildo em 1962, quando ele entrou no lugar de Pelé e o Brasil ganhou a Copa, e Édipo em 1987, com a novela *Mandala*.

Dos 100 maiores saltos, 21 coincidem com um personagem ou jogador de [uma lista feita antes](study/takeoff/RULE.md), contra 8 por acaso.
O personagem ou jogador médio mexe pouco com o nome: cerca de 11%, abaixo do limite escrito antes do teste. O site mostra a coincidência
e avisa que pode ser só isso.

## Os dados

Contagens por primeiro nome e década de nascimento, sem acentos, do serviço de nomes aberto do IBGE. O site mostra o Censo 2022. A
primeira pesquisa foi escrita e testada com o Censo 2010.

| Arquivo | Conteúdo |
|---|---|
| `data/names_2022.csv.gz` | 5.117 nomes por estado, Censo 2022: todo nome com pelo menos 2.000 pessoas |
| `data/country_2022.csv.gz`, `data/totals_2022.csv` | os mesmos nomes no país inteiro |
| `data/people_2022.csv` | todas as pessoas por estado e década de nascimento, Censo 2022 |
| `data/names.csv.gz`, `data/country.csv.gz` | 5.093 nomes, Censo 2010 |
| `data/years.csv.gz` | 3.522 nomes por ano de nascimento, entre candidatos a eleições de 2000 a 2024, como no estudo |
| `data/births.csv.gz` | o mesmo com as eleições de 2026 e nascidos até 2002, para o site |
| `data/takeoffs.csv` | os 365 saltos claros de 1945 a 2001, com o evento que coincide, se houver |
| `data/events.json` | personagens de 181 novelas e 12 seleções da Copa |
| `data/events_recent.json` | o mesmo de 1995 a 2001, para o site |
| `data/registry.json` | os dez nomes mais registrados de meninas e meninos, de 2017 a 2026, pela Arpen-Brasil, com a reportagem de cada ano |
| `data/spellings.csv` | os acentos mais usados em 805 nomes |
| `data/cities.csv.gz`, `data/cities.csv` | os 344 nomes da pesquisa em 154 cidades, e as cidades |
| `data/states.csv` | estados: capital, renda por pessoa em 1991, pessoas por década de nascimento |
| `data/study_names.csv` | os nomes da pesquisa, o grupo e o sexo |
| `data/states.geojson` | contorno dos estados |

Uma linha ausente quer dizer "ninguém, ou poucos para divulgar".

```python
from pathlib import Path
from brnames import NameTable

table = NameTable.load(Path("data/names_2022.csv.gz"))
rio = table.places.index("RJ")
print(dict(zip(table.decades, table.counts[table.names.index("ENZO"), rio])))
```

## Repetir as contas

```bash
pip install -e .
brnames study                     # onde os nomes chegam primeiro, em cerca de meio minuto
brnames takeoff                   # novelas e Copas, em poucos segundos
```

O site está em [`web/`](web): `npm install && npm run dev`. Ele lê 5.117 nomes dos próprios arquivos e pergunta os outros ao IBGE.

## Fontes e créditos

Contagens e população: IBGE, Censos 2010 e 2022; contornos: IBGE. Anos de nascimento: candidatos a eleições, dados abertos do TSE;
aqui só há contagens por nome e ano. Novelas e seleções: Wikipédia, CC BY-SA 4.0. Renda: Atlas do Desenvolvimento Humano, pelo Ipeadata, com peso pela população
de cada cidade em 1991. A lista de nomes a consultar veio do conjunto
[genero-nomes](https://brasil.io/dataset/genero-nomes/nomes/) do Brasil.IO.

Para os Estados Unidos, veja [a pesquisa de nomes de bebês entre estados](https://pmc.ncbi.nlm.nih.gov/articles/PMC4491744).

## Licença

MIT para o código. Os dados pertencem às suas fontes.
