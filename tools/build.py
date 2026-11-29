#!/usr/bin/env python3
"""Arma chessBattle.

  index.html  → un solo archivo autocontenido (vendor + src inline), abre desde file://
  dev.html    → carga src/*.js por separado, para desarrollar sin rebuild

Uso: python3 tools/build.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
VENDOR = ['three.min.js', 'chess.js']


def js_files():
    return sorted(p for p in SRC.glob('*.js') if p.name[:2].isdigit())


def inline_script(code: str) -> str:
    return '<script>\n' + code.replace('</script', '<\\/script') + '\n</script>'


def main():
    shell = (SRC / 'shell.html').read_text(encoding='utf-8')
    css = (SRC / 'style.css').read_text(encoding='utf-8')
    files = js_files()

    vendor = '\n'.join(inline_script((ROOT / 'vendor' / v).read_text(encoding='utf-8')) for v in VENDOR)
    game = '\n'.join(f'// ===== {p.name} =====\n' + p.read_text(encoding='utf-8') for p in files)
    out = shell.replace('<!--@STYLE-->', '<style>\n' + css + '\n</style>') \
               .replace('<!--@SCRIPTS-->', vendor + '\n' + inline_script(game))
    (ROOT / 'index.html').write_text(out, encoding='utf-8')

    dev_scripts = '\n'.join(f'<script src="vendor/{v}"></script>' for v in VENDOR) + '\n' + \
        '\n'.join(f'<script src="src/{p.name}"></script>' for p in files)
    dev = shell.replace('<!--@STYLE-->', '<link rel="stylesheet" href="src/style.css">') \
               .replace('<!--@SCRIPTS-->', dev_scripts)
    (ROOT / 'dev.html').write_text(dev, encoding='utf-8')

    kb = (ROOT / 'index.html').stat().st_size / 1024
    print(f'index.html  {kb:.0f} KB  ({len(files)} módulos)')
    print('dev.html    ok')


if __name__ == '__main__':
    main()
