#!/usr/bin/env python3
"""TaiCalc 專欄封面產生器（程式疊字，不用模型畫中文）。

每篇文章一張 1200x630 PNG：分類色＋關鍵金額大數字＋標題。
用法：
  python3 scripts/generate-blog-covers.py --style a            # 產生全部到 public/covers/
  python3 scripts/generate-blog-covers.py --preview <outdir>   # 產生 A/B/C 三版預覽
新文章上線前跑一次即可；已存在且文章未改的封面會覆寫重產（便宜、確定性）。
"""
import argparse, re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BLOG = ROOT / 'src/content/blog'
OUT = ROOT / 'public/covers'
W, H = 1200, 630
PAPER = (246, 240, 228); SHEET = (255, 253, 247); INK = (28, 27, 26)
GREEN = (29, 75, 52); GOLD = (242, 194, 48); MUTED = (107, 103, 96)

CAT_COLOR = {
    '薪資與稅務': (29, 75, 52), '稅務與傳承': (29, 75, 52),
    '房產居家': (180, 83, 9), '居住與房產': (180, 83, 9),
    '退休與保障': (30, 90, 120), '退休理財': (30, 90, 120),
    '投資理財': (30, 90, 120), '財經趨勢': (30, 90, 120),
    '家庭與育兒': (4, 120, 87),
    '生活計算': (109, 40, 180), '工作與收入': (190, 60, 60),
    '貸款與債務': (190, 60, 60),
}
SERIF = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
SANS_B = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'

def font(path, size):
    return ImageFont.truetype(path, size, index=3)  # index 3 = TC

def parse_post(path):
    text = path.read_text(encoding='utf-8')
    fm = text.split('---', 2)[1] if text.startswith('---') else ''
    def get(key):
        m = re.search(rf'^{key}:\s*"?([^"\n]+)"?\s*$', fm, re.M)
        return m.group(1).strip() if m else ''
    return {'slug': path.stem, 'title': get('title'), 'category': get('category'),
            'date': get('date'), 'unlisted': 'unlisted: true' in fm}

def key_number(title):
    """從標題抓最有記憶點的數字：金額 > 百分比 > 週/個月 > 年份。"""
    t = title
    m = re.search(r'(\d{1,3}(?:,\d{3})+)\s*(元|萬)?', t)
    if m: return m.group(1) + (m.group(2) or '')
    m = re.search(r'(\d+(?:\.\d+)?)\s*%', t)
    if m: return m.group(1) + '%'
    m = re.search(r'(\d+)\s*(週|個月|日|年|倍|級)', t)
    if m: return m.group(1) + m.group(2)
    m = re.search(r'(20\d{2})', t)
    return m.group(1) if m else 'TaiCalc'

def wrap(draw, text, fnt, max_w, max_lines=3):
    lines, cur = [], ''
    tokens = re.findall(r'[0-9][0-9,\.]*%?|.', text)
    for ch in tokens:
        if draw.textlength(cur + ch, font=fnt) > max_w and cur:
            lines.append(cur); cur = ch
            if len(lines) == max_lines: break
        else:
            cur += ch
    else:
        if cur: lines.append(cur)
    if len(lines) == max_lines and draw.textlength(''.join(lines), font=fnt) < draw.textlength(text, font=fnt):
        lines[-1] = lines[-1][:-1] + '…'
    return lines[:max_lines]

def grid(draw, color=(23, 23, 20), alpha_step=26):
    for x in range(0, W, alpha_step):
        draw.line([(x, 0), (x, H)], fill=color + (14,) if len(color) == 3 else color, width=1)
    for y in range(0, H, alpha_step):
        draw.line([(0, y), (W, y)], fill=color + (14,) if len(color) == 3 else color, width=1)

def logo_mark(draw, x, y, s=54, dark=True):
    """四格運算符號標誌（程式畫，不用圖片檔）。"""
    cell = s // 2
    fills = [SHEET, SHEET, SHEET, GOLD]
    glyphs = ['+', '−', '×', '=']
    draw.rounded_rectangle([x, y, x + s, y + s], radius=10, fill=GREEN)
    f = font(SANS_B, int(cell * 0.72))
    for i, (fill, g) in enumerate(zip(fills, glyphs)):
        cx, cy = x + (i % 2) * cell + 3, y + (i // 2) * cell + 3
        draw.rounded_rectangle([cx, cy, cx + cell - 6, cy + cell - 6], radius=5, fill=fill)
        draw.text((cx + (cell - 6) / 2, cy + (cell - 6) / 2), g, font=f,
                  fill=(255, 255, 255) if i == 3 else GREEN, anchor='mm')

def cover_a(post):
    """A 帳本大數字：紙底格紋、左上分類、關鍵金額特大、標題襯線。"""
    img = Image.new('RGB', (W, H), PAPER); d = ImageDraw.Draw(img, 'RGBA')
    grid(d)
    cat = post['category'] or '專欄'; color = CAT_COLOR.get(cat, GREEN)
    d.rectangle([0, 0, 18, H], fill=color)
    logo_mark(d, 64, 52)
    d.text((136, 66), 'TaiCalc 專欄', font=font(SANS_B, 34), fill=INK)
    chip_f = font(SANS_B, 30)
    cw = d.textlength(cat, font=chip_f) + 44
    d.rounded_rectangle([64, 148, 64 + cw, 202], radius=27, fill=color)
    d.text((64 + cw / 2, 175), cat, font=chip_f, fill=SHEET, anchor='mm')
    num = key_number(post['title'])
    size = 168 if len(num) <= 6 else 138 if len(num) <= 8 else 110
    d.text((60, 218), num, font=font(SANS_B, size), fill=color)
    lines = wrap(d, post['title'], font(SERIF, 46), W - 128, 2)
    for i, ln in enumerate(lines):
        d.text((64, 456 + i * 62), ln, font=font(SERIF, 46), fill=INK)
    d.rectangle([0, H - 14, W, H], fill=GOLD)
    return img

def cover_b(post):
    """B 深綠夜版：深綠底、金色大數字、紙色標題。"""
    img = Image.new('RGB', (W, H), GREEN); d = ImageDraw.Draw(img, 'RGBA')
    for x in range(0, W, 26): d.line([(x, 0), (x, H)], fill=(255, 255, 255, 12))
    for y in range(0, H, 26): d.line([(0, y), (W, y)], fill=(255, 255, 255, 12))
    cat = post['category'] or '專欄'
    logo_mark(d, 64, 52)
    d.text((136, 66), 'TaiCalc 專欄', font=font(SANS_B, 34), fill=PAPER)
    d.text((W - 64, 66), cat, font=font(SANS_B, 32), fill=GOLD, anchor='ra')
    num = key_number(post['title'])
    size = 185 if len(num) <= 6 else 150 if len(num) <= 8 else 118
    d.text((60, 196), num, font=font(SANS_B, size), fill=GOLD)
    d.line([(64, 446), (220, 446)], fill=GOLD, width=6)
    lines = wrap(d, post['title'], font(SERIF, 46), W - 128, 2)
    for i, ln in enumerate(lines):
        d.text((64, 478 + i * 62), ln, font=font(SERIF, 46), fill=PAPER)
    return img

def cover_c(post):
    """C 編輯雜誌：左標題大襯線、右分類色塊＋直式大數字。"""
    img = Image.new('RGB', (W, H), SHEET); d = ImageDraw.Draw(img, 'RGBA')
    cat = post['category'] or '專欄'; color = CAT_COLOR.get(cat, GREEN)
    d.rectangle([W - 360, 0, W, H], fill=color)
    logo_mark(d, 64, 52)
    d.text((136, 66), 'TaiCalc 專欄', font=font(SANS_B, 32), fill=INK)
    d.text((64, 158), cat, font=font(SANS_B, 34), fill=color)
    lines = wrap(d, post['title'], font(SERIF, 58), W - 360 - 128, 4)
    for i, ln in enumerate(lines):
        d.text((64, 224 + i * 80), ln, font=font(SERIF, 58), fill=INK)
    num = key_number(post['title'])
    size = 120
    while size > 40 and d.textlength(num, font=font(SANS_B, size)) > 316:
        size -= 6
    d.text((W - 180, H // 2 - 40), num, font=font(SANS_B, size), fill=SHEET, anchor='mm')
    d.text((W - 180, H // 2 + 70), '關鍵數字', font=font(SANS_B, 30), fill=GOLD, anchor='mm')
    d.rectangle([0, H - 14, W - 360, H], fill=GOLD)
    return img

STYLES = {'a': cover_a, 'b': cover_b, 'c': cover_c}
PREVIEW_SLUGS = ['2027-nhi-insured-amount-grading-table-draft-guide',
                 '2027-child-growth-allowance-5000-guide',
                 '2026-year-end-bonus-tax-withholding-guide']

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--style', default='a', choices=list(STYLES))
    ap.add_argument('--preview', metavar='DIR')
    args = ap.parse_args()
    posts = [parse_post(p) for p in sorted(BLOG.glob('*.md'))]
    posts = [p for p in posts if p['title'] and not p['unlisted']]
    if args.preview:
        out = Path(args.preview); out.mkdir(parents=True, exist_ok=True)
        by_slug = {p['slug']: p for p in posts}
        samples = [by_slug[s] for s in PREVIEW_SLUGS if s in by_slug]
        for name, fn in STYLES.items():
            sheet = Image.new('RGB', (W, H * len(samples) + 40 * (len(samples) + 1)), (60, 58, 54))
            for i, post in enumerate(samples):
                sheet.paste(fn(post), (0, 40 + i * (H + 40)))
            sheet.save(out / f'cover-style-{name.upper()}-preview.png', optimize=True)
            print('preview', name, out / f'cover-style-{name.upper()}-preview.png')
        return
    OUT.mkdir(parents=True, exist_ok=True)
    fn = STYLES[args.style]
    for post in posts:
        fn(post).save(OUT / f"{post['slug']}.png", optimize=True)
    print(f'generated {len(posts)} covers style={args.style} -> {OUT}')

if __name__ == '__main__':
    main()
