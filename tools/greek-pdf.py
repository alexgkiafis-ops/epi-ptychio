"""Correct Greek text from PDFs made with LaTeX and the CB Greek fonts, like the slides of K25.

pdftotext turns those into "JewrÐa" for "Θεωρία" and drops every ά and ή. This reads the character codes instead.

    python3 -m venv /tmp/greek && /tmp/greek/bin/pip install pdfminer.six
    /tmp/greek/bin/python -I tools/greek-pdf.py file.pdf > file.txt

Subscripts and superscripts come out as _{..} and ^{..}. A bar over a letter (complement, negation) and a line under it
(position of the head) stay on the letter: L̅, a̲. A bar over a longer expression is lost, and so are drawings: compare
those pages with the PDF.
"""
import re
import sys
import unicodedata

from pdfminer.pdfdevice import PDFTextDevice
from pdfminer.pdffont import PDFType3Font, PDFUnicodeNotDefined
from pdfminer.pdfinterp import PDFPageInterpreter, PDFResourceManager
from pdfminer.pdfpage import PDFPage
from pdfminer.utils import apply_matrix_pt

MACRON, OVER, UNDER, ACUTE, SLASH = "\u0304", "\u0305", "\u0332", "\u0301", "\u0338"

# --- CB Greek (LGR encoding)
LGR = dict(zip(range(0x80, 0x100), "ὰἁἀἃᾲᾁᾀᾃάἅἄἂᾴᾅᾄᾂᾶἇἆϝᾷᾇᾆ\0ὴἡἠ\0ῂᾑᾐ\0ήἥἤἣῄᾕᾔᾓῆἧἦἢῇᾗᾖᾒὼὡὠὣῲᾡᾠᾣώὥὤὢῴᾥᾤᾢῶὧὦϜῷᾧᾦ\0ὶἱἰἳὺὑὐὓίἵἴἲύὕὔὒῖἷἶΪῦὗὖΫὲἑἐἓὸὁὀὃέἕἔἒόὅὄὂϊῒΐῗϋῢΰῧᾳῃῳῥῤ"))
LGR.update({ord(a): b for a, b in zip("ABDEFGHIJKLMNOPQRSTUWXYZabcdefghijklmnopqrstuwxyz",
                                      "ΑΒΔΕΦΓΗΙΘΚΛΜΝΟΠΧΡΣΤΥΩΞΨΖαβςδεφγηιθκλμνοπχρστυωξψζ")})
LGR.update({ord(c): c for c in "!%()*+,-./0123456789:=[]"})
LGR.update({0x3B: "·", 0x3F: ";", 0x7B: "«", 0x7D: "»", 0x27: ACUTE, 0x22: "¨", 0x7F: "—",
            0x1C: "‘", 0x1D: "’", 0x7C: "ͺ", 0x60: "`", 0x7E: "~", 0x3C: "῾", 0x3E: "᾿", 0x76: ""})

# --- TeX math fonts
CAPS = dict(enumerate("ΓΔΘΛΞΠΣΥΦΨΩ"))
ASCII = {i: chr(i) for i in range(0x20, 0x7F)}
OT1 = {**ASCII, **CAPS, 0x0B: "ff", 0x0C: "fi", 0x0D: "fl", 0x0E: "ffi", 0x0F: "ffl", 0x10: "ı", 0x12: "`",
       0x13: "´", 0x16: MACRON, 0x22: "”", 0x27: "’", 0x3C: "¡", 0x3E: "¿", 0x5C: "“", 0x5E: "^", 0x5F: "˙",
       0x60: "‘", 0x7B: "–", 0x7C: "—", 0x7D: "˝", 0x7F: "¨"}
OML = {**ASCII, **CAPS, **dict(enumerate("αβγδεζηθικλμνξπρστυϕχψωεϑϖϱςφ↼↽⇀⇁`'▷◁", 0x0B)),
       0x3A: ".", 0x3B: ",", 0x3D: "/", 0x3F: "⋆", 0x40: "∂", 0x5B: "♭", 0x5C: "♮", 0x5D: "♯", 0x5E: "⌣",
       0x5F: "⌢", 0x60: "ℓ", 0x7B: "ı", 0x7C: "ȷ", 0x7D: "℘"}
OMS = {**dict(enumerate("−·×∗÷⋄±∓⊕⊖⊗⊘⊙◯◦•≍≡⊆⊇≤≥≼≽∼≈⊂⊃≪≫≺≻←→↑↓↔↗↘≃⇐⇒⇑⇓⇔↖↙∝′∞∈∋△▽" + SLASH + "↦∀∃¬∅ℜℑ⊤⊥ℵ")),
       **{i: chr(i) for i in range(0x41, 0x5B)},
       **dict(enumerate("∪∩⊎∧∨⊢⊣⌊⌋⌈⌉{}⟨⟩|∥↕⇕\\≀√⨿∇∫⊔⊓⊑⊒§†‡¶♣♦♥♠", 0x5B))}
MSA = {0x03: "□", 0x04: "■", 0x42: "▷", 0x43: "◁", 0x49: "▶", 0x4A: "◀"}


def encoding(name):
    n = name.split("+")[-1].upper()
    for prefix, table in (("CMMI", OML), ("CMSY", OMS), ("CMBSY", OMS), ("CMEX", {}), ("MSAM", MSA), ("CMTT", ASCII),
                          ("CM", OT1)):
        if n.startswith(prefix):
            return table
    return LGR if re.fullmatch(r"G[A-Z]{3}\d{3,4}", n) else None


class Device(PDFTextDevice):
    def __init__(self, rs):
        super().__init__(rs)
        self.pages = []

    def begin_page(self, page, ctm):
        self.chars, self.rules, self.right = [], [], page.mediabox[2]

    def end_page(self, page):
        self.pages.append((self.chars, self.rules, self.right))

    def begin_figure(self, *a): pass
    def end_figure(self, *a): pass
    def render_image(self, *a): pass

    def paint_path(self, gs, stroke, fill, evenodd, path):
        if any(q[0] in "cvy" for q in path):
            return
        pts = [apply_matrix_pt(self.ctm, (q[-2], q[-1])) for q in path if len(q) >= 3]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        if pts and max(ys) - min(ys) < 2 and 3 < max(xs) - min(xs) < 130:
            self.rules.append((min(xs), max(xs), sum(ys) / len(ys)))

    def render_char(self, matrix, font, fontsize, scaling, rise, cid, ncs, gs):
        adv = font.char_width(cid) * fontsize * scaling
        a, _, _, d, x, y = matrix
        t3 = isinstance(font, PDFType3Font)
        name = getattr(font, "basefont", None) or font.fontname or ""
        table = LGR if t3 else encoding(name)
        if table == {}:
            text = ""
        elif table and cid in table:
            text = table[cid]
        else:
            try:
                text = font.to_unichr(cid)
            except PDFUnicodeNotDefined:
                text = "⟦%02X⟧" % cid
        color = gs.ncolor if isinstance(gs.ncolor, (tuple, list)) else (gs.ncolor,)
        self.chars.append(dict(t=text, greek=table is LGR, math=table in (OML, OMS), x=x, y=y + rise, w=adv * a,
                               size=abs(d) * fontsize, title=len(color) == 3 and color[1] > .9 and color[0] < .3))
        return adv


def read_lines(path):
    rs = PDFResourceManager()
    dev = Device(rs)
    it = PDFPageInterpreter(rs, dev)
    with open(path, "rb") as fh:
        for page in PDFPage.get_pages(fh):
            it.process_page(page)
    sizes = sorted(c["size"] for cs, _, _ in dev.pages for c in cs if c["math"])
    big = sizes[int(len(sizes) * .7)] if sizes else 17
    return [(page_lines(cs, rules, big), right) for cs, rules, right in dev.pages]


def page_lines(chars, rules, big):
    def over(c, lo, hi, width=130):
        mid = c["x"] + c["w"] / 2
        return {r for r in rules if r[0] - 1 <= mid <= r[1] + 1 and lo < r[2] - c["y"] < hi and r[1] - r[0] < width}

    bars = set().union(*[over(c, 6, 19) for c in chars if not c["greek"]] or [set()])
    lines, cur, mode, base, prev = [], None, "", None, None

    def close():
        nonlocal mode
        if mode:
            cur["t"] += "}"
        mode = ""

    for c in chars:
        t = c["t"]
        if not t:
            continue
        dy = 0 if base is None else c["y"] - base
        if cur is None or abs(dy) > 14 or (prev and c["x"] < prev["x"] - 60):
            if cur:
                close()
            cur = dict(t="", x0=c["x"], y=c["y"], title=c["title"], size=c["size"])
            lines.append(cur)
            base, prev, dy = c["y"], None, 0
        small = not c["greek"] and c["size"] < big * .86
        script = t != MACRON and not c["greek"] and ((small and abs(dy) > .8) or 2 < abs(dy) < 11.5)
        new = ("^" if dy > 0 else "_") if script else ""
        if not script and not small and t != MACRON:
            base = c["y"]
        gap = prev and c["x"] - (prev["x"] + prev["w"]) > .16 * big
        if new != mode:
            close()
            if new:
                cur["t"] += new + "{"
            elif gap:
                cur["t"] += " "
            mode = new
        elif gap:
            cur["t"] += " "
        if not mode and not c["greek"]:
            if t.isalpha() and over(c, 6, 19):
                t += OVER
            if over(c, -9, -.5, 45) - bars:
                t += UNDER
        cur["t"] += t
        cur["x1"] = c["x"] + c["w"]
        prev = c
    if cur:
        close()
    for l in lines:
        l["t"] = clean(l["t"])
    return [l for l in lines if l["t"]]


def clean(s):
    s = re.sub(ACUTE + r"\s?([ΑΕΗΙΟΥΩ])", lambda m: unicodedata.normalize("NFC", m[1] + ACUTE), s).replace(ACUTE, "'")
    s = re.sub(SLASH + r"\s?(.)", lambda m: {"∈": "∉", "=": "≠", "⊆": "⊈"}.get(m[1], m[1] + SLASH), s)
    s = re.sub(MACRON + r"\s?(.)", lambda m: m[1] + OVER, s)
    s = re.sub(r"¨([oO])", lambda m: {"o": "ö", "O": "Ö"}[m[1]], s)
    s = s.replace("^{∗}", "*").replace("^{′′}", "″").replace("^{′}", "′").replace("^{′′′}", "‴")
    s = re.sub(r"([_^])\{(.)\}", r"\1\2", s)
    s = re.sub(r"≪ ?(.*?) ?≫", r"≪\1≫", s)
    s = s.replace(". . .", "...").replace("· · ·", "⋯")
    s = s.replace("... ,", "...,")
    s = re.sub(r"^ά ", "• ", s)  # the bullet of an unnamed symbol font has the code of ά
    return re.sub(r"[ \t]+", " ", s).strip()


ITEM = re.compile(r"(•|\d+\.|[αβγ]\)|[αβγ]\.)\s?")


def split_title(lines):
    """The green lines at the top are the title. Green lines further down are headings and stay where they are."""
    n = next((i for i, l in enumerate(lines) if not l["title"]), len(lines))
    return lines[:n], lines[n:]


def unhyphenate(a, b):
    return re.sub("ς$", "σ", a[:-1]) + b


def paragraphs(lines, right):
    """Joins the lines of a paragraph. A line that reaches the right margin continues on the next one."""
    out, prev = [], None
    for l in lines:
        t = l["t"]
        full = prev and not prev["title"] and prev["x1"] > right * .955
        if out and full and 0 < prev["y"] - l["y"] < 34 and not ITEM.match(t):
            a = out[-1]
            if re.search(r"[α-ωά-ώΐΰϊϋ]-$", a) and re.match(r"[α-ωά-ώΐΰϊϋ]", t) and not re.search(r"(^|\s)μη-$", a):
                out[-1] = unhyphenate(a, t)
            else:
                out[-1] = a + ("" if a.endswith("-") else " ") + t
        elif out and prev["title"] and l["title"]:
            a = out[-1]
            out[-1] = unhyphenate(a, t) if a.endswith("-") else a + " " + t
        else:
            if out and (prev["title"] or l["title"] or prev["y"] - l["y"] > 34):
                out.append("")
            out.append(t)
        prev = l
    return out


if __name__ == "__main__":
    for n, (lines, right) in enumerate(read_lines(sys.argv[1]), 1):
        head, rest = split_title(lines)
        title, body = " ".join(paragraphs(head, right)), paragraphs(rest, right)
        print(f"## σ. {n}" + (f": {title}" if title else ""), "", *body, "", sep="\n")
