---
title: "Labyrinth Zone Ato 1"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Labyrinth Zone Ato 1

O ato 1 da **Labyrinth Zone**. Um **Shield** fica no canto direito, logo depois de uma bola de ferro giratória. Uma plataforma antes do segundo trecho de água permite passar boa parte do ato por cima.

## Saídas

- **Normal** → [Labyrinth Zone Ato 2](labyrinth-2.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Labyrinth Zone](../areas/labyrinth.md)
- **Antes**: [Spring Yard Zone Ato 3](spring-yard-3.md)
- **Item**: [shield](../power-ups/shield.md)

## Dados

```yaml
type: level
id: labyrinth-1
name: Labyrinth Zone Ato 1
area: labyrinth
kind: main
exits:
  - kind: normal
    goes-to: labyrinth-2
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [spring-yard-3]
rewards: [shield]
boss: false
```
