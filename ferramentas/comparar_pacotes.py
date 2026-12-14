"""Compara dois pacotes do Solcast (solcast_pacote_*.json) e lista as divergências para o resumo da rotina.
Uso: python3 -I comparar_pacotes.py <pacote_anterior.json> <pacote_novo.json>
Mostra: vendedor que entrou/saiu, troca de loja, meta (R$, CNPJ e Eucatex) que mudou, troca do sufixo de nível no nome
e meta de loja (POR EMPRESA) que mudou. Vendedor é casado pelo código (antes do primeiro " - ").
"""
import csv, io, json, sys


def num(s):
    s = (s or '').strip().replace('.', '').replace(',', '.').replace('%', '')
    try:
        return float(s)
    except ValueError:
        return 0.0


def linhas(txt):
    return list(csv.DictReader(io.StringIO(txt or '')))


def cod(v):
    return v.split(' - ')[0].strip()


def vendedores(p):
    out = {}
    for r in linhas(p.get('INDICADORES')):
        v, f = r.get('Vendedor') or '', r.get('Filial') or ''
        if not v or v == 'Total' or num(r.get('$ Meta')) < 100:  # meta 0/1/2 = sem meta de verdade (apoio, atendimento)
            continue
        c = cod(v)
        if c in out and out[c]['meta'] >= num(r.get('$ Meta')):  # mesmo vendedor em 2 lojas: vale a de meta maior
            continue
        out[c] = {'nome': v, 'loja': f[:3], 'meta': num(r.get('$ Meta')), 'cnpj': num(r.get('$ Meta CNPJ'))}
    return out


def lojas(p):
    return {(r.get('Filial') or '')[:3]: num(r.get('$ Meta')) for r in linhas(p.get('META')) if r.get('Filial') and r['Filial'] != 'Total'}


def euc(p):
    return {r['Vendedor'].strip(): num(r.get('Meta litros')) for r in linhas(p.get('EUC'))
            if r.get('Vendedor') and 'EUCATEX' in (r.get('Fornecedor') or '').upper()}


def brl(x):
    return 'R$ ' + f'{x:,.0f}'.replace(',', '.')


def comparar(a, b):
    out = []
    va, vb = vendedores(a), vendedores(b)
    for c in sorted(vb.keys() - va.keys()):
        out.append(f"ENTROU: {vb[c]['nome']} (loja {vb[c]['loja']}, meta {brl(vb[c]['meta'])})")
    for c in sorted(va.keys() - vb.keys()):
        out.append(f"SAIU (sem meta hoje): {va[c]['nome']} (loja {va[c]['loja']}, meta era {brl(va[c]['meta'])})")
    for c in sorted(va.keys() & vb.keys()):
        x, y = va[c], vb[c]
        if x['loja'] != y['loja']:
            out.append(f"TROCOU DE LOJA: {y['nome']} {x['loja']} -> {y['loja']}")
        if abs(x['meta'] - y['meta']) >= 1:
            out.append(f"META MUDOU: {y['nome']} ({y['loja']}) {brl(x['meta'])} -> {brl(y['meta'])}")
        if abs(x['cnpj'] - y['cnpj']) >= 1:
            out.append(f"META CNPJ MUDOU: {y['nome']} ({y['loja']}) {brl(x['cnpj'])} -> {brl(y['cnpj'])}")
        if x['nome'] != y['nome']:
            out.append(f"NOME/NIVEL MUDOU: {x['nome']} -> {y['nome']}")
    la, lb = lojas(a), lojas(b)
    for l in sorted(la.keys() | lb.keys()):
        if l not in la or l not in lb:
            out.append(f"LOJA {'ENTROU' if l in lb else 'SAIU'} no META: {l}")
        elif abs(la[l] - lb[l]) >= 1:
            out.append(f"META DA LOJA MUDOU: {l} {brl(la[l])} -> {brl(lb[l])}")
    ea, eb = euc(a), euc(b)
    if ea and eb:  # um dos pacotes sem Eucatex = nada a comparar
        for c in sorted(ea.keys() | eb.keys()):
            x, y = ea.get(c), eb.get(c)
            if x is None:
                out.append(f"EUCATEX ENTROU: {c} ({y:.0f} L)")
            elif y is None:
                out.append(f"EUCATEX SAIU: {c} (era {x:.0f} L)")
            elif abs(x - y) >= 1:
                out.append(f"EUCATEX META MUDOU: {c} {x:.0f} L -> {y:.0f} L")
    return out, len(va), len(vb)


if __name__ == '__main__':
    a, b = (json.load(open(f, encoding='utf-8')) for f in sys.argv[1:3])
    ult = lambda p: (p.get('ULT') or '').strip().split('\n')[-1]
    out, na, nb = comparar(a, b)
    print(f"COMPARACAO {ult(a)} -> {ult(b)} · vendedores com meta: {na} -> {nb}")
    if ult(a)[:7] != ult(b)[:7] or a.get('mes_filtro') != b.get('mes_filtro'):
        print('VIRADA DE MES: pacotes de meses diferentes, comparacao nao feita')
    elif na == 0:
        print('PACOTE ANTERIOR SEM METAS POR VENDEDOR: comparacao nao feita')
    else:
        print('\n'.join(out) if out else 'SEM DIVERGENCIAS')
