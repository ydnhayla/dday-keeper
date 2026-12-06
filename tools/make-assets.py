"""만료일 지킴이 아이콘·공유 이미지 생성 스크립트 (직접 작성)"""
from PIL import Image, ImageDraw, ImageFont

PAPER = (247, 242, 231)
CARD = (255, 253, 247)
INK = (28, 32, 38)
INK2 = (75, 82, 92)
TEAL = (14, 95, 85)
TEAL2 = (20, 117, 105)
CORAL = (207, 69, 32)
LINE = (228, 219, 201)
AMBER = (162, 101, 15)
FONT_SANS = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"


def font(path, size):
    return ImageFont.truetype(path, size)


def draw_icon(size, out):
    scale = size / 512
    img = Image.new("RGB", (size, size), PAPER)
    d = ImageDraw.Draw(img)

    def s(v):
        return int(round(v * scale))

    # 둥근 사각형 배경 + 티켓
    d.rounded_rectangle([s(56), s(56), s(456), s(456)], radius=s(96), fill=(255, 253, 247), outline=LINE, width=max(1, s(3)))
    d.rounded_rectangle([s(104), s(142), s(408), s(370)], radius=s(34), fill=TEAL)
    # 왼쪽 절취선
    y = s(166)
    while y < s(348):
        d.rounded_rectangle([s(186), y, s(192), y + s(14)], radius=s(3), fill=(255, 253, 247))
        y += s(26)
    # 시계
    d.ellipse([s(236), s(190), s(356), s(310)], fill=(255, 253, 247))
    d.line([s(296), s(250), s(296), s(220)], fill=TEAL, width=s(14))
    d.line([s(296), s(250), s(326), s(266)], fill=TEAL, width=s(14))
    d.ellipse([s(288), s(242), s(304), s(258)], fill=TEAL)
    img.save(out, optimize=True)


def board_card(w, h):
    """공유 이미지에 올릴 영수증 카드 (직접 그림)"""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=28, fill=CARD, outline=LINE, width=3)
    # 위아래 절취 패턴
    x = 30
    while x < w - 30:
        d.ellipse([x, -9, x + 18, 9], fill=PAPER)
        d.ellipse([x, h - 9, x + 18, h + 9], fill=PAPER)
        x += 34
    d.text((44, 38), "만료 영수증", font=font(FONT_SANS, 24), fill=(122, 129, 140))
    # 도장
    stamp_font = font(FONT_SANS, 22)
    d.rounded_rectangle([w - 168, 30, w - 44, 78], radius=8, outline=CORAL, width=3)
    d.text((w - 154, 41), "D-DAY", font=stamp_font, fill=CORAL)

    d.line([44, 100, w - 44, 100], fill=LINE, width=2)
    d.text((44, 118), "지금 쓸 수 있는 돈", font=font(FONT_SANS, 24), fill=INK2)
    d.text((44, 152), "47,500", font=font(FONT_SANS, 68), fill=TEAL)
    d.text((44 + 232, 192), "원", font=font(FONT_SANS, 28), fill=INK2)
    d.line([44, 248, w - 44, 248], fill=LINE, width=2)

    rows = [("3일 안에 사라짐", "4,500원", CORAL), ("지금까지 챙긴 돈", "12,000원", TEAL2)]
    yy = 264
    for k, v, color in rows:
        d.text((44, yy), k, font=font(FONT_SANS, 24), fill=INK2)
        tw = d.textlength(v, font=font(FONT_SANS, 26))
        d.text((w - 44 - tw, yy - 2), v, font=font(FONT_SANS, 26), fill=color)
        yy += 46
    d.text((44, h - 46), "3일 전 · 1일 전 알림 포함", font=font(FONT_SANS, 20), fill=(122, 129, 140))
    return img


def draw_og(out):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    # 배경 장식
    d.ellipse([880, -260, 1500, 360], fill=(227, 239, 233))
    d.ellipse([-200, 420, 360, 980], fill=(244, 233, 219))

    # 브랜드
    mark = Image.new("RGBA", (72, 72), (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)
    md.rounded_rectangle([0, 0, 71, 71], radius=17, fill=TEAL)
    md.ellipse([30, 18, 60, 48], fill=CARD)
    md.line([45, 33, 45, 23], fill=TEAL, width=5)
    md.line([45, 33, 53, 38], fill=TEAL, width=5)
    img.paste(mark, (72, 64), mark)
    d.text((158, 68), "만료일 지킴이", font=font(FONT_SANS, 34), fill=INK)
    d.text((158, 110), "D-DAY KEEPER", font=font(FONT_SANS, 17), fill=(122, 129, 140))

    # 헤드라인
    d.text((72, 186), "사라지기 전에,", font=font(FONT_SERIF, 82), fill=INK)
    d.text((72, 282), "챙기세요", font=font(FONT_SERIF, 82), fill=TEAL, stroke_width=0)
    d.rectangle([76, 390, 396, 402], fill=(196, 224, 215))
    d.text((72, 418), "기프티콘 · 구독 무료체험 · 쿠폰의 만료일을", font=font(FONT_SANS, 30), fill=INK2)
    d.text((72, 462), "D-Day로 세어 주는 무료 웹 도구", font=font(FONT_SANS, 30), fill=INK2)

    # 하단 배지
    badges = ["회원가입 없음", "서버 전송 없음", "캘린더 알림"]
    bx = 72
    for label in badges:
        tw = d.textlength(label, font=font(FONT_SANS, 21))
        d.rounded_rectangle([bx, 534, bx + tw + 40, 580], radius=23, fill=(255, 253, 247), outline=LINE, width=2)
        d.text((bx + 20, 545), label, font=font(FONT_SANS, 21), fill=TEAL)
        bx += tw + 58

    # 카드
    card = board_card(430, 438).rotate(-3, expand=True, resample=Image.BICUBIC)
    img.paste(card, (712, 146), card)
    img.save(out, optimize=True)


if __name__ == "__main__":
    import os
    base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    img_dir = os.path.join(base, "assets", "img")
    os.makedirs(img_dir, exist_ok=True)
    draw_icon(512, os.path.join(img_dir, "icon-512.png"))
    draw_icon(192, os.path.join(img_dir, "icon-192.png"))
    draw_icon(180, os.path.join(img_dir, "touch-icon.png"))
    draw_og(os.path.join(img_dir, "og.png"))
    print("done")
