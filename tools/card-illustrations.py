"""Draws the card illustrations for paraspur.com as small SVG files.
Usage: python3 tools/card-illustrations.py public/images/cards   (writes <key>.svg, 300x200)
To use a real photo instead, put e.g. public/images/cards/schools.webp in place and change the
card's <img src> on the home page."""
import os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

CREAM, LINE, ROOF, ROOF2 = '#f6e7cf', '#cfae82', '#c2410c', '#ea580c'
GLASS, WOOD, LEAF, LEAF2, LEAF3 = '#bfdbfe', '#92400e', '#3f8a43', '#5ea95a', '#6bb265'


def svg(body, sky=('#fff4e0', '#ffe0b2')):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">'
            f'<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{sky[0]}"/>'
            f'<stop offset="1" stop-color="{sky[1]}"/></linearGradient></defs>'
            f'<rect width="300" height="200" fill="url(#sky)"/>{body}</svg>')


def sun(x, y, r=20):
    return f'<circle cx="{x}" cy="{y}" r="{r * 1.7}" fill="#ffd89a" opacity=".5"/><circle cx="{x}" cy="{y}" r="{r}" fill="#ffb14a"/>'


def ground(y=150, c='#8cc66b', c2='#6aae4f'):
    return (f'<path d="M0 {y - 6}Q75 {y - 16} 150 {y - 6}T300 {y - 8}V200H0z" fill="#b9d9a4"/>'
            f'<rect y="{y}" width="300" height="{200 - y}" fill="{c}"/><rect y="{y + 26}" width="300" height="{174 - y}" fill="{c2}"/>')


def tree(x, y, s=1.0, c=LEAF):
    return (f'<rect x="{x - 2.5 * s}" y="{y - 4 * s}" width="{5 * s}" height="{22 * s}" fill="#7a5a3a"/>'
            f'<circle cx="{x}" cy="{y - 14 * s}" r="{15 * s}" fill="{c}"/><circle cx="{x - 11 * s}" cy="{y - 6 * s}" r="{10 * s}" fill="{c}"/>'
            f'<circle cx="{x + 11 * s}" cy="{y - 6 * s}" r="{10 * s}" fill="{c}"/>')


def cloud(x, y, s=1.0):
    return (f'<g fill="#fff" opacity=".85"><ellipse cx="{x}" cy="{y}" rx="{18 * s}" ry="{8 * s}"/>'
            f'<ellipse cx="{x + 12 * s}" cy="{y - 5 * s}" rx="{12 * s}" ry="{8 * s}"/><ellipse cx="{x - 10 * s}" cy="{y - 3 * s}" rx="{9 * s}" ry="{6 * s}"/></g>')


def tiranga(x, y, s=1.0):
    w, h = 26 * s, 5 * s
    return (f'<line x1="{x}" y1="{y}" x2="{x}" y2="{y + 60 * s}" stroke="#6b7280" stroke-width="{2 * s}"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#ff9933"/><rect x="{x}" y="{y + h}" width="{w}" height="{h}" fill="#fff"/>'
            f'<rect x="{x}" y="{y + 2 * h}" width="{w}" height="{h}" fill="#138808"/><circle cx="{x + w / 2}" cy="{y + 1.5 * h}" r="{1.8 * s}" fill="none" stroke="#1e3a8a" stroke-width=".8"/>')


def windows(xs, y, w=14, h=16):
    return ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1.5" fill="{GLASS}" stroke="{LINE}" stroke-width="1.5"/>'
                   f'<line x1="{x + w / 2}" y1="{y}" x2="{x + w / 2}" y2="{y + h}" stroke="{LINE}"/>' for x in xs)


def columns(x0, x1, y, h, n, w=9, c='#fffaf0'):
    step = (x1 - x0 - w) / (n - 1)
    return ''.join(f'<rect x="{x0 + i * step:.1f}" y="{y}" width="{w}" height="{h}" fill="{c}" stroke="{LINE}"/>' for i in range(n))


def temple(cx, base, s=1.0, flag=True):
    w = 70 * s
    out = (f'<rect x="{cx - w / 2}" y="{base - 60 * s}" width="{w}" height="{60 * s}" fill="#f3e2c7" stroke="{LINE}" stroke-width="2"/>'
           f'<path d="M{cx - 26 * s} {base - 60 * s}Q{cx} {base - 150 * s} {cx + 26 * s} {base - 60 * s}z" fill="#f6e7cf" stroke="{LINE}" stroke-width="2"/>'
           f'<path d="M{cx - 13 * s} {base - 60 * s}Q{cx} {base - 112 * s} {cx + 13 * s} {base - 60 * s}" fill="none" stroke="{LINE}" stroke-width="1.5"/>'
           f'<path d="M{cx - w / 2 - 10 * s} {base - 60 * s}h{w + 20 * s}l-9 -9h{-(w + 2 * s)}z" fill="#ead2ad" stroke="{LINE}" stroke-width="2"/>'
           f'<rect x="{cx - 9 * s}" y="{base - 36 * s}" width="{18 * s}" height="{36 * s}" rx="{9 * s}" fill="{LINE}"/>'
           f'<rect x="{cx - w / 2 - 8 * s}" y="{base - 4 * s}" width="{w + 16 * s}" height="{6 * s}" fill="#e5d3b3"/>')
    if flag:
        out += (f'<line x1="{cx}" y1="{base - 104 * s}" x2="{cx}" y2="{base - 160 * s}" stroke="#8a5a2b" stroke-width="2"/>'
                f'<path d="M{cx} {base - 160 * s}l17 6 -17 6z" fill="#f97e07"/>')
    return out


S = {}

S['schools'] = svg(sun(255, 42) + cloud(60, 40) + ground() + tree(30, 150, .9) + tree(282, 152, .8, LEAF2)
    + f'<rect x="72" y="86" width="156" height="64" fill="{CREAM}" stroke="{LINE}" stroke-width="2"/>'
    + f'<path d="M62 86h176l-10 -16H72z" fill="{ROOF}"/><path d="M122 70h56l-28 -24z" fill="{ROOF2}"/>'
    + '<circle cx="150" cy="61" r="6" fill="#fff" stroke="#9a3412" stroke-width="1.5"/><path d="M150 57v4l3 2" stroke="#9a3412" stroke-width="1.2" fill="none"/>'
    + windows([84, 106, 180, 202], 98) + f'<rect x="139" y="106" width="22" height="44" fill="{WOOD}"/>'
    + '<rect x="118" y="90" width="64" height="11" rx="2" fill="#166534"/><path d="M126 95.5h48" stroke="#bbf7d0" stroke-width="2" stroke-dasharray="5 3"/>'
    + tiranga(246, 92, .9) + '<rect x="40" y="160" width="220" height="5" rx="2.5" fill="#e9d9bd"/>')

S['hospitals'] = svg(cloud(240, 34) + cloud(70, 48, .8) + ground(152, '#a7d38f', '#8cc66b') + tree(36, 150, .8, LEAF2)
    + '<rect x="70" y="72" width="140" height="80" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/><rect x="64" y="66" width="152" height="8" fill="#e2e8f0"/>'
    + ''.join(f'<rect x="{x}" y="{y}" width="16" height="14" rx="1.5" fill="{GLASS}" stroke="#94a3b8"/>' for x in (82, 106, 158, 182) for y in (84, 110))
    + '<rect x="128" y="112" width="24" height="40" fill="#93c5fd" stroke="#64748b" stroke-width="1.5"/><line x1="140" y1="112" x2="140" y2="152" stroke="#64748b"/>'
    + '<circle cx="140" cy="62" r="16" fill="#fff" stroke="#ef4444" stroke-width="2.5"/><rect x="135.5" y="51" width="9" height="22" fill="#ef4444"/><rect x="129" y="57.5" width="22" height="9" fill="#ef4444"/>'
    + '<rect x="208" y="128" width="60" height="28" rx="5" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/><path d="M268 134h12l8 10v12h-20z" fill="#fff" stroke="#94a3b8" stroke-width="1.5"/>'
    + '<path d="M271 137h8l5 7h-13z" fill="#bfdbfe"/><rect x="208" y="144" width="80" height="4" fill="#ef4444"/>'
    + '<rect x="230" y="131" width="5" height="12" fill="#ef4444"/><rect x="226.5" y="134.5" width="12" height="5" fill="#ef4444"/>'
    + '<rect x="216" y="124" width="10" height="4" rx="1" fill="#3b82f6"/>'
    + '<circle cx="222" cy="158" r="7" fill="#334155"/><circle cx="222" cy="158" r="3" fill="#cbd5e1"/><circle cx="274" cy="158" r="7" fill="#334155"/><circle cx="274" cy="158" r="3" fill="#cbd5e1"/>')

S['colleges'] = svg(sun(50, 40, 16) + ground() + tree(272, 150, 1.0) + tree(26, 152, .8, LEAF2)
    + f'<rect x="62" y="118" width="176" height="32" fill="{CREAM}" stroke="{LINE}" stroke-width="2"/>'
    + columns(70, 230, 88, 30, 7) + f'<rect x="58" y="80" width="184" height="9" fill="#ead2ad" stroke="{LINE}" stroke-width="1.5"/>'
    + f'<path d="M54 80h192L150 48z" fill="#f3e2c7" stroke="{LINE}" stroke-width="2"/><circle cx="150" cy="67" r="7" fill="#fde68a" stroke="{LINE}"/>'
    + f'<rect x="139" y="124" width="22" height="26" fill="{WOOD}"/><rect x="52" y="150" width="196" height="5" fill="#e5d3b3"/><rect x="46" y="155" width="208" height="5" fill="#dcc7a2"/>'
    + '<g transform="translate(232 24) rotate(-12)"><path d="M0 12l24 -10 24 10 -24 10z" fill="#1e293b"/><path d="M10 16v9c8 5 20 5 28 0v-9l-14 6z" fill="#334155"/>'
    + '<path d="M44 13v14" stroke="#f59e0b" stroke-width="2"/><circle cx="44" cy="28" r="2.5" fill="#f59e0b"/></g>')

S['temples'] = svg(sun(70, 60, 22) + ground(158) + temple(160, 160, .82) + tree(46, 158, 1.1, LEAF) + tree(266, 160, .9, LEAF2)
    + '<path d="M130 172h80" stroke="#f97e07" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>')

S['heritage'] = svg(sun(232, 52, 20) + cloud(70, 36) + ground(140) + temple(118, 142, .78) + tree(244, 140, 1.2, LEAF) + tree(30, 142, .8, LEAF3)
    + '<ellipse cx="160" cy="174" rx="110" ry="17" fill="#7dd3fc"/><ellipse cx="160" cy="174" rx="110" ry="17" fill="none" stroke="#e5d3b3" stroke-width="5"/>'
    + '<path d="M90 172h40M150 178h50M210 170h24" stroke="#e0f2fe" stroke-width="2" stroke-linecap="round"/>')

S['banks'] = svg(cloud(250, 36) + ground(152, '#a7d38f', '#8cc66b')
    + f'<rect x="52" y="116" width="160" height="36" fill="{CREAM}" stroke="{LINE}" stroke-width="2"/>' + columns(60, 204, 86, 30, 5, 11)
    + f'<rect x="48" y="78" width="168" height="9" fill="#ead2ad" stroke="{LINE}" stroke-width="1.5"/><path d="M44 78h176L132 46z" fill="#f3e2c7" stroke="{LINE}" stroke-width="2"/>'
    + '<circle cx="132" cy="64" r="9" fill="#fde68a" stroke="#b45309" stroke-width="1.5"/><text x="132" y="68.5" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="middle" fill="#b45309">₹</text>'
    + f'<rect x="121" y="122" width="22" height="30" fill="{WOOD}"/><rect x="42" y="152" width="180" height="5" fill="#e5d3b3"/>'
    + '<rect x="232" y="98" width="40" height="58" rx="4" fill="#1d4ed8"/><rect x="238" y="106" width="28" height="18" rx="2" fill="#bfdbfe"/>'
    + '<rect x="241" y="130" width="22" height="3" fill="#93c5fd"/><rect x="241" y="137" width="22" height="9" rx="1" fill="#60a5fa"/>'
    + '<text x="252" y="119" font-family="sans-serif" font-size="8" font-weight="700" text-anchor="middle" fill="#1e3a8a">ATM</text>'
    + ''.join(f'<ellipse cx="28" cy="{170 - i * 6}" rx="13" ry="4.5" fill="#fbbf24" stroke="#b45309"/>' for i in range(4)))

books = ''
import random
random.seed(7)
COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#0ea5e9', '#6366f1', '#a855f7', '#ec4899', '#14b8a6', '#84cc16']
for shelf_y in (70, 112, 154):
    x = 48
    while x < 244:
        w = random.choice([8, 10, 12, 14])
        h = random.choice([28, 32, 34, 36])
        if x + w > 252: break
        books += f'<rect x="{x}" y="{shelf_y - h}" width="{w}" height="{h}" fill="{random.choice(COLORS)}"/><rect x="{x + 2}" y="{shelf_y - h + 5}" width="{w - 4}" height="2" fill="#fff" opacity=".6"/>'
        x += w + 1
S['libraries'] = svg(f'<rect x="38" y="24" width="224" height="140" rx="4" fill="#7c2d12"/><rect x="44" y="30" width="212" height="128" fill="#fde7c7"/>{books}'
    + ''.join(f'<rect x="44" y="{y}" width="212" height="6" fill="#9a3412"/>' for y in (70, 112, 154))
    + '<path d="M96 186q27 -14 54 0v-26q-27 -14 -54 0z" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/><path d="M150 186q27 -14 54 0v-26q-27 -14 -54 0z" fill="#fff" stroke="#cbd5e1" stroke-width="1.5"/>'
    + '<path d="M106 168q18 -7 36 0M106 175q18 -7 36 0M158 168q18 -7 36 0M158 175q18 -7 36 0" stroke="#94a3b8" fill="none"/>',
    sky=('#fef3c7', '#fde68a'))


def shop(x, wall, awn1, awn2, goods):
    stripes = ''.join(f'<path d="M{x + i * 10} 74h10l-2 18h-10z" fill="{awn1 if i % 2 == 0 else awn2}"/>' for i in range(9))
    return (f'<rect x="{x}" y="60" width="86" height="94" fill="{wall}" stroke="{LINE}" stroke-width="1.5"/>'
            f'<rect x="{x + 6}" y="63" width="74" height="10" rx="2" fill="#1e3a8a"/><path d="M{x + 14} 68h58" stroke="#bfdbfe" stroke-width="2" stroke-dasharray="6 3"/>'
            f'{stripes}<rect x="{x + 8}" y="96" width="70" height="58" fill="#7c2d12" opacity=".85"/>{goods(x)}')


def goods_shelf(x):
    out = ''
    for row, y in enumerate((104, 120)):
        for i in range(6):
            out += f'<rect x="{x + 12 + i * 11}" y="{y}" width="8" height="12" rx="1" fill="{COLORS[(i + row * 3) % 10]}"/>'
    return out + f'<rect x="{x + 6}" y="138" width="74" height="16" fill="#a16207"/>'


def goods_veg(x):
    out = f'<rect x="{x + 6}" y="132" width="74" height="22" fill="#a16207"/>'
    for i, c in enumerate(['#ef4444', '#22c55e', '#f97316', '#a855f7']):
        for j in range(4):
            out += f'<circle cx="{x + 14 + i * 18 + (j % 2) * 6}" cy="{128 - (j // 2) * 6}" r="4" fill="{c}"/>'
    return out


def goods_cloth(x):
    return ''.join(f'<rect x="{x + 12 + i * 12}" y="102" width="9" height="34" rx="2" fill="{c}"/>' for i, c in enumerate(['#ec4899', '#f59e0b', '#0ea5e9', '#22c55e', '#e11d48'])) + f'<rect x="{x + 6}" y="140" width="74" height="14" fill="#a16207"/>'


S['business'] = svg(ground(154, '#d6c7a8', '#c8b690') + shop(18, '#fde68a', '#16a34a', '#fff', goods_shelf) + shop(107, '#fecaca', '#dc2626', '#fff', goods_cloth) + shop(196, '#bae6fd', '#ea580c', '#fff', goods_veg))

S['market'] = svg(sun(250, 34, 14) + ground(150, '#d6c7a8', '#c8b690')
    + ''.join(f'<path d="M{x - 40} 90a40 30 0 0 1 80 0z" fill="{c}"/><path d="M{x - 40} 90a40 30 0 0 1 80 0" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 10"/>'
              f'<line x1="{x}" y1="90" x2="{x}" y2="150" stroke="#78350f" stroke-width="3"/><rect x="{x - 38}" y="122" width="76" height="28" fill="#a16207" stroke="#78350f"/>' for x, c in ((60, '#dc2626'), (150, '#16a34a'), (240, '#2563eb')))
    + ''.join(f'<circle cx="{x + dx}" cy="{118 - dy}" r="5" fill="{c}"/>' for x, c in ((60, '#ef4444'), (150, '#f97316'), (240, '#84cc16')) for dx, dy in ((-24, 0), (-14, 0), (-19, 7), (14, 0), (24, 0), (19, 7), (-4, 0), (4, 0), (0, 7))))


def house(x, y, w, wall='#e7c9a0', roof='#b45309'):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{150 - y}" fill="{wall}" stroke="#c9a77c" stroke-width="1.5"/>'
            f'<path d="M{x - 8} {y}h{w + 16}l-{w / 2 + 8} -{w * .45}z" fill="{roof}"/>'
            f'<path d="M{x - 8} {y}h{w + 16}" stroke="#7c2d12" stroke-width="2"/>'
            f'<rect x="{x + w / 2 - 7}" y="{150 - 26}" width="14" height="26" fill="#78350f"/>')


S['villages'] = svg(sun(232, 44, 18) + cloud(80, 34, .9) + ground(150)
    + house(36, 102, 56) + house(118, 112, 44, '#f0d9b5', '#9a3412') + tree(196, 148, 1.1, LEAF) + tree(278, 150, .8, LEAF2)
    + '<path d="M214 150a26 20 0 0 1 52 0z" fill="#eab308"/><path d="M222 138q18 -8 36 0" stroke="#ca8a04" fill="none" stroke-width="2"/>'
    + '<rect x="104" y="128" width="5" height="22" fill="#475569"/><path d="M106 130l14 -6" stroke="#475569" stroke-width="3"/><rect x="100" y="126" width="12" height="4" fill="#64748b"/>'
    + ''.join(f'<path d="M{x} 168q8 -8 16 0" stroke="#4d8f3a" stroke-width="2" fill="none"/>' for x in range(10, 300, 26)))

S['jobs'] = svg('<rect y="150" width="300" height="50" fill="#d6c7a8"/>'
    + '<rect x="30" y="30" width="96" height="64" rx="4" fill="#fff" stroke="#cbd5e1" stroke-width="2"/>'
    + ''.join(f'<rect x="{44 + i * 18}" y="{84 - h}" width="11" height="{h}" fill="{c}"/>' for i, (h, c) in enumerate([(14, '#93c5fd'), (24, '#60a5fa'), (34, '#3b82f6'), (46, '#16a34a')]))
    + '<path d="M44 66l18 -10 18 -6 18 -14 12 -6" stroke="#f97316" stroke-width="2.5" fill="none"/>'
    + '<rect x="20" y="132" width="200" height="10" fill="#92400e"/><rect x="32" y="142" width="8" height="40" fill="#78350f"/><rect x="200" y="142" width="8" height="40" fill="#78350f"/>'
    + '<rect x="100" y="94" width="70" height="38" rx="3" fill="#1e293b"/><rect x="104" y="98" width="62" height="30" fill="#bfdbfe"/><path d="M92 132h86l-6 5h-74z" fill="#475569"/>'
    + '<rect x="214" y="110" width="68" height="50" rx="6" fill="#92400e"/><path d="M234 110v-10h28v10" stroke="#78350f" stroke-width="5" fill="none"/><rect x="214" y="126" width="68" height="6" fill="#78350f"/><rect x="243" y="123" width="10" height="12" rx="2" fill="#fbbf24"/>'
    + tiranga(272, 20, .0001)[:0], sky=('#eff6ff', '#dbeafe'))

S['politicians'] = svg(sun(56, 40, 16) + ground(156, '#a7d38f', '#8cc66b')
    + f'<rect x="40" y="104" width="190" height="52" fill="{CREAM}" stroke="{LINE}" stroke-width="2"/>' + columns(48, 222, 112, 44, 9, 8)
    + f'<rect x="96" y="86" width="78" height="20" fill="#f3e2c7" stroke="{LINE}" stroke-width="1.5"/>'
    + f'<path d="M106 86a29 26 0 0 1 58 0z" fill="#ead2ad" stroke="{LINE}" stroke-width="2"/>'
    + f'<path d="M48 104a10 10 0 0 1 20 0zM202 104a10 10 0 0 1 20 0z" fill="#ead2ad" stroke="{LINE}" stroke-width="1.5"/>'
    + tiranga(135, 30, .8)
    + '<rect x="234" y="120" width="46" height="40" rx="3" fill="#1e40af"/><rect x="246" y="118" width="22" height="4" fill="#0f172a"/>'
    + '<rect x="248" y="96" width="18" height="24" fill="#fff" stroke="#94a3b8" transform="rotate(-8 257 108)"/><path d="M251 108l4 5 8 -10" stroke="#16a34a" stroke-width="2.5" fill="none" transform="rotate(-8 257 108)"/>'
    + '<text x="257" y="146" font-family="sans-serif" font-size="9" font-weight="700" text-anchor="middle" fill="#bfdbfe">VOTE</text>')

S['food'] = svg('<rect width="300" height="200" fill="#fde68a"/>' + ''.join(f'<path d="M{x} 0v200" stroke="#fbbf24" stroke-width="8" opacity=".5"/>' for x in range(10, 300, 34))
    + '<circle cx="150" cy="100" r="84" fill="#e5e7eb" stroke="#9ca3af" stroke-width="3"/><circle cx="150" cy="100" r="74" fill="#f8fafc"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="17" fill="#cbd5e1"/><circle cx="{x}" cy="{y}" r="14" fill="{c}"/>' for x, y, c in ((110, 64, '#f59e0b'), (150, 50, '#ea580c'), (190, 64, '#fef3c7'), (202, 104, '#65a30d')))
    + '<ellipse cx="150" cy="122" rx="30" ry="18" fill="#fff" stroke="#e5e7eb"/>' + ''.join(f'<circle cx="{140 + dx}" cy="{118 + dy}" r="1.6" fill="#e2e8f0"/>' for dx, dy in ((0, 0), (8, 4), (16, -2), (-6, 6), (22, 6), (4, 10)))
    + '<circle cx="100" cy="116" r="22" fill="#d6a35c" stroke="#b07a35"/><circle cx="96" cy="112" r="22" fill="#e0b36f" stroke="#b07a35"/>'
    + '<circle cx="90" cy="108" r="2" fill="#a16207"/><circle cx="102" cy="118" r="2.5" fill="#a16207"/><circle cx="96" cy="100" r="1.6" fill="#a16207"/>'
    + '<path d="M184 140q14 -6 24 6" stroke="#16a34a" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="196" cy="128" r="7" fill="#fde047" stroke="#ca8a04"/>')

S['studios'] = svg(''.join(f'<circle cx="{x}" cy="{22 + 14 * __import__("math").sin(x / 300 * 3.14159)}" r="7" fill="{"#f97316" if i % 2 else "#facc15"}"/>' for i, x in enumerate(range(8, 300, 14)))
    + '<rect x="70" y="72" width="160" height="100" rx="14" fill="#1f2937"/><rect x="96" y="58" width="50" height="20" rx="5" fill="#374151"/>'
    + '<rect x="186" y="62" width="30" height="14" rx="3" fill="#e5e7eb"/><circle cx="150" cy="122" r="38" fill="#111827" stroke="#4b5563" stroke-width="5"/>'
    + '<circle cx="150" cy="122" r="26" fill="#1e3a8a"/><circle cx="150" cy="122" r="15" fill="#312e81"/><circle cx="141" cy="113" r="6" fill="#bfdbfe" opacity=".8"/>'
    + '<circle cx="210" cy="92" r="5" fill="#ef4444"/><rect x="82" y="88" width="26" height="8" rx="2" fill="#4b5563"/>', sky=('#fff1f2', '#fecdd3'))

S['startups'] = svg('<rect y="160" width="300" height="40" fill="#c7d2fe"/>'
    + '<rect x="58" y="70" width="140" height="88" rx="6" fill="#1e293b"/><rect x="64" y="76" width="128" height="76" fill="#e0e7ff"/><path d="M44 158h168l-10 10H54z" fill="#475569"/>'
    + ''.join(f'<rect x="{76 + i * 18}" y="{140 - h}" width="11" height="{h}" fill="{c}"/>' for i, (h, c) in enumerate([(12, '#a5b4fc'), (22, '#818cf8'), (30, '#6366f1'), (44, '#4f46e5')]))
    + '<path d="M76 120l18 -8 18 -6 18 -16 18 -10" stroke="#f97316" stroke-width="2.5" fill="none"/>'
    + '<g transform="translate(232 98) rotate(35)"><path d="M0 -44c12 10 14 30 10 46h-20c-4 -16 -2 -36 10 -46z" fill="#f8fafc" stroke="#94a3b8"/><circle cx="0" cy="-20" r="5" fill="#60a5fa"/>'
    + '<path d="M-10 -6l-10 14 10 -4zM10 -6l10 14 -10 -4z" fill="#ef4444"/><path d="M-6 4q6 22 12 0" fill="#f97316"/><path d="M-3 4q3 12 6 0" fill="#fde047"/></g>'
    + '<circle cx="250" cy="40" r="13" fill="#fde047"/><rect x="245" y="52" width="10" height="9" rx="2" fill="#94a3b8"/><path d="M250 18v-6M266 26l5 -4M234 26l-5 -4M272 40h6M222 40h6" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>',
    sky=('#eef2ff', '#e0e7ff'))

S['beauty'] = svg('<rect y="158" width="300" height="42" fill="#fbcfe8"/>'
    + '<ellipse cx="120" cy="86" rx="54" ry="64" fill="#f9a8d4"/><ellipse cx="120" cy="86" rx="44" ry="54" fill="#e0f2fe"/><path d="M96 58q10 -16 26 -14" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>'
    + '<rect x="112" y="148" width="16" height="12" fill="#f472b6"/><rect x="88" y="158" width="64" height="8" rx="4" fill="#ec4899"/>'
    + '<rect x="196" y="120" width="20" height="40" rx="3" fill="#831843"/><rect x="198" y="104" width="16" height="18" rx="2" fill="#fbbf24"/><path d="M200 104v-12l12 6v6z" fill="#e11d48"/>'
    + '<rect x="232" y="132" width="22" height="28" rx="5" fill="#be185d"/><rect x="238" y="118" width="10" height="16" rx="2" fill="#1f2937"/>'
    + '<rect x="262" y="92" width="7" height="68" rx="3" fill="#a16207" transform="rotate(14 265 126)"/><ellipse cx="258" cy="88" rx="9" ry="14" fill="#f5d0fe" transform="rotate(14 258 88)"/>',
    sky=('#fdf2f8', '#fce7f3'))

hand = ('<g transform="translate(150 118) scale(1.2)">'
        '<rect x="-38" y="-20" width="76" height="80" rx="30" fill="#e8b27d"/>'
        + ''.join(f'<rect x="{x}" y="{y}" width="17" height="{h}" rx="8.5" fill="#e8b27d"/>' for x, y, h in ((-37, -74, 62), (-18, -88, 76), (1, -84, 72), (20, -68, 58)))
        + '<rect x="-62" y="-6" width="17" height="54" rx="8.5" fill="#e8b27d" transform="rotate(-38 -54 20)"/>'
        '<g fill="none" stroke="#8b3a1a" stroke-width="1.6">'
        '<circle cx="0" cy="18" r="16"/><circle cx="0" cy="18" r="9"/><circle cx="0" cy="18" r="3" fill="#8b3a1a"/>'
        + ''.join(f'<path d="M0 0q5 -6 0 -10q-5 4 0 10z" transform="rotate({a} 0 18)"/>' for a in range(0, 360, 45))
        + '<path d="M-26 46q26 10 52 0M-24 54q24 8 48 0"/>'
        + ''.join(f'<path d="M{x + 8.5} {y + 14}h0M{x + 3} {y + 24}q5.5 4 11 0M{x + 3} {y + 32}q5.5 4 11 0"/>' for x, y, h in ((-37, -74, 62), (-18, -88, 76), (1, -84, 72), (20, -68, 58)))
        + '</g>'
        + ''.join(f'<rect x="{x}" y="{y}" width="17" height="11" rx="5.5" fill="#8b3a1a"/>' for x, y in ((-37, -74), (-18, -88), (1, -84), (20, -68)))
        + '</g>')
S['mehndi'] = svg(''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#f59e0b" opacity=".5"/>' for x, y in ((30, 30), (270, 40), (40, 170), (262, 160), (60, 100), (240, 100))) + hand,
    sky=('#fff1e6', '#fed7aa'))

S['aiprompt'] = svg('<defs><linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#db2777"/></linearGradient></defs>'
    + '<rect x="104" y="20" width="92" height="166" rx="16" fill="#111827"/><rect x="110" y="34" width="80" height="120" rx="6" fill="url(#scr)"/>'
    + '<circle cx="168" cy="62" r="11" fill="#fde68a"/><path d="M110 132l26 -32 20 22 12 -12 22 22v22h-80z" fill="#4c1d95" opacity=".85"/>'
    + '<circle cx="150" cy="80" r="0"/><rect x="132" y="25" width="36" height="5" rx="2.5" fill="#374151"/><circle cx="150" cy="170" r="7" fill="#374151"/>'
    + '<rect x="196" y="44" width="80" height="34" rx="10" fill="#fff" stroke="#c4b5fd" stroke-width="2"/><path d="M206 56h50M206 66h34" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/><path d="M204 78l-10 8 2 -10z" fill="#fff"/>'
    + ''.join(f'<path d="M{x} {y - s}q2 {s - 2} {s} {s}q-{s - 2} 2 -{s} {s}q-2 -{s - 2} -{s} -{s}q{s - 2} -2 {s} -{s}z" fill="{c}"/>' for x, y, s, c in ((60, 60, 12, '#a855f7'), (78, 120, 8, '#f472b6'), (238, 130, 10, '#8b5cf6'), (44, 150, 6, '#ec4899'), (262, 168, 6, '#c084fc'))),
    sky=('#f5f3ff', '#ede9fe'))

S['agriculture'] = svg(sun(70, 50, 20) + cloud(220, 36)
    + '<path d="M0 108Q150 92 300 108V200H0z" fill="#facc15"/>' + ''.join(f'<path d="M150 104L{x} 200" stroke="#eab308" stroke-width="3"/>' for x in range(-160, 470, 36))
    + ''.join(f'<g transform="translate({x} {y})"><path d="M0 0v-30" stroke="#a16207" stroke-width="1.6"/>' + ''.join(f'<ellipse cx="{-3 if k % 2 else 3}" cy="{-30 + k * 5}" rx="2.5" ry="4.5" fill="#ca8a04" transform="rotate({-25 if k % 2 else 25} {-3 if k % 2 else 3} {-30 + k * 5})"/>' for k in range(5)) + '</g>'
              for x, y in ((18, 196), (34, 190), (270, 194), (286, 188), (250, 198)))
    + '<g transform="translate(150 150)"><rect x="-30" y="-24" width="52" height="24" rx="3" fill="#dc2626"/><rect x="-6" y="-46" width="26" height="24" rx="2" fill="#dc2626"/><rect x="-2" y="-42" width="18" height="14" fill="#bfdbfe"/>'
    + '<rect x="-26" y="-36" width="4" height="14" fill="#374151"/><circle cx="8" cy="4" r="18" fill="#1f2937"/><circle cx="8" cy="4" r="8" fill="#9ca3af"/><circle cx="-26" cy="10" r="11" fill="#1f2937"/><circle cx="-26" cy="10" r="5" fill="#9ca3af"/></g>')

S['gonda'] = svg(sun(236, 48, 18) + ground(146) + tree(40, 146, 1.0) + tree(268, 148, .8, LEAF2)
    + '<path d="M120 146h60l70 54H50z" fill="#d6c7a8"/><path d="M150 150v50" stroke="#fff" stroke-width="4" stroke-dasharray="10 10"/>'
    + '<g transform="translate(86 140)"><path d="M-26 0v-56a26 26 0 0 1 52 0v56z" fill="#fff" stroke="#cbd5e1" stroke-width="2"/><path d="M-26 -50a26 26 0 0 1 52 0v-6a26 26 0 0 0 -52 0z" fill="#facc15"/>'
    + '<path d="M-26 -52v-4a26 26 0 0 1 52 0v4z" fill="#facc15"/><text x="0" y="-30" font-family="sans-serif" font-size="11" font-weight="800" text-anchor="middle" fill="#111827">GONDA</text>'
    + '<text x="0" y="-12" font-family="sans-serif" font-size="13" font-weight="800" text-anchor="middle" fill="#111827">0</text><rect x="-30" y="0" width="60" height="6" fill="#9ca3af"/></g>'
    + '<g transform="translate(206 88)"><path d="M0 34c-14 -16 -22 -26 -22 -38a22 22 0 0 1 44 0c0 12 -8 22 -22 38z" fill="#dc2626"/><circle cx="0" cy="-4" r="8" fill="#fff"/></g>')

S['lucknow'] = svg(sun(150, 70, 30) + '<rect y="166" width="300" height="34" fill="#d6c7a8"/>'
    + '<path d="M60 166V92l10 -8 10 8v-14l12 -10 12 10v-10l46 -26 46 26v10l12 -10 12 10v14l10 -8 10 8v74z" fill="#e7c9a0" stroke="#b08454" stroke-width="2"/>'
    + '<path d="M118 166v-58a32 46 0 0 1 64 0v58z" fill="#fde7c7" stroke="#b08454" stroke-width="2"/><path d="M126 166v-56a24 36 0 0 1 48 0v56z" fill="#f7d6a8"/>'
    + ''.join(f'<rect x="{x}" y="{y}" width="8" height="12" rx="4" fill="#b08454"/>' for x, y in ((76, 110), (76, 132), (216, 110), (216, 132), (96, 100), (196, 100)))
    + '<path d="M150 42v-14" stroke="#b08454" stroke-width="2"/><circle cx="150" cy="26" r="3" fill="#b08454"/>'
    + ''.join(f'<path d="M{x} {y}v-12" stroke="#b08454" stroke-width="2"/><circle cx="{x}" cy="{y - 13}" r="2.5" fill="#b08454"/>' for x, y in ((70, 84), (230, 84), (92, 68), (208, 68))),
    sky=('#fed7aa', '#fdba74'))

S['clinic'] = svg('<rect y="150" width="300" height="50" fill="#bbf7d0"/>'
    + ''.join(f'<rect x="{x}" y="{150 - h}" width="{w}" height="{h}" rx="6" fill="{c}" opacity=".9"/><rect x="{x + w * .2}" y="{150 - h - 12}" width="{w * .6}" height="12" rx="2" fill="#78350f"/>'
              f'<rect x="{x + 4}" y="{150 - h * .6}" width="{w - 8}" height="{h * .3}" fill="#fff"/>' for x, w, h, c in ((70, 36, 70, '#a3e635'), (116, 30, 54, '#4ade80'), (156, 40, 82, '#22c55e')))
    + '<path d="M210 150q-6 -40 30 -70q10 38 -30 70z" fill="#16a34a"/><path d="M210 150q14 -36 30 -70" stroke="#14532d" stroke-width="2" fill="none"/>'
    + '<path d="M232 150q20 -30 52 -36q-8 30 -52 36z" fill="#4ade80"/>'
    + '<path d="M30 130h44l-6 20h-32z" fill="#a8a29e"/><rect x="48" y="104" width="6" height="34" rx="3" fill="#78716c" transform="rotate(25 51 121)"/>', sky=('#f0fdf4', '#dcfce7'))

for key, body in S.items():
    open(os.path.join(OUT, f'{key}.svg'), 'w', encoding='utf-8').write(body)
print(len(S), 'scenes:', ', '.join(S))
