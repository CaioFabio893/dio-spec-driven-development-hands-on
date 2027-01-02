---
title: "Spring Yard Zone Ato 1"
type: "Referência"
verified:
  - by: openwiki/0.11.0
    at: 2027-01-02T00:00:51.208Z
sources:
  - id: openwiki-source-d7dcf90f41e4005a733b23f5
    resource: repo://knowledge/sources/sonic-wiki-zonas.md
generated: { by: "opencode", at: "2027-01-02T00:00:51.208Z" }
---

# Spring Yard Zone Ato 1

O ato 1 da **Spring Yard Zone**. No alto, à esquerda da primeira mola, uma ilha escondida guarda um **Power Sneakers** e uma vida.

## Saídas

- **Normal** → [Spring Yard Zone Ato 2](spring-yard-2.md)
- **Anel gigante** (50 anéis ou mais no fim do ato) → [Special Stage](../special-stages/special-stage.md)

## Conexões

- **Zona**: [Spring Yard Zone](../areas/spring-yard.md)
- **Antes**: [Marble Zone Ato 3](marble-3.md)
- **Item**: [power-sneakers](../power-ups/power-sneakers.md)

## Dados

```yaml
type: level
id: spring-yard-1
name: Spring Yard Zone Ato 1
area: spring-yard
kind: main
exits:
  - kind: normal
    goes-to: spring-yard-2
  - kind: giant-ring
    goes-to: special-stage
    requirement: 50-rings
prerequisites: [marble-3]
rewards: [power-sneakers]
boss: false
```
